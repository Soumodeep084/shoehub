import { prisma } from "@/lib/prisma";

// ─────────────────────────────────────────────────────────────
// Configurable Limits (Configurable via Environment Variables)
// ─────────────────────────────────────────────────────────────
export const CHATBOT_CONFIG = {
  maxRpm: Number(process.env.CHATBOT_MAX_RPM) || 20,
  maxDailyMessages: Number(process.env.CHATBOT_MAX_DAILY_MESSAGES) || 100,
  maxConcurrent: Number(process.env.CHATBOT_MAX_CONCURRENT) || 2,
  maxTokensPerResponse: Number(process.env.CHATBOT_MAX_TOKENS_PER_RESPONSE) || 500,
  historyMessageCount: Number(process.env.CHATBOT_HISTORY_MESSAGES_COUNT) || 10,
  resetTimezone: process.env.CHATBOT_RESET_TIMEZONE || "Asia/Kolkata",
  concurrencyTimeoutMs: 45_000, // 45 seconds to self-heal stale concurrency locks
};

/**
 * Returns the current date in YYYY-MM-DD according to the configured timezone.
 * Resets daily usage cleanly at 00:00:00 in that specific timezone.
 */
export function getTodayDateString(timeZone: string = CHATBOT_CONFIG.resetTimezone): string {
  try {
    const formatter = new Intl.DateTimeFormat("en-CA", {
      timeZone,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    });
    return formatter.format(new Date()); // Outputs "YYYY-MM-DD"
  } catch {
    // Fallback to UTC if timezone string is invalid
    return new Date().toISOString().slice(0, 10);
  }
}

/**
 * Returns current minute identifier (e.g. "2026-10-16T13:50").
 */
export function getCurrentMinuteWindow(): string {
  return new Date().toISOString().slice(0, 16);
}

export interface LimitCheckResult {
  allowed: boolean;
  status?: 429;
  message?: string;
  reason?: "DAILY_LIMIT_EXCEEDED" | "MINUTE_LIMIT_EXCEEDED" | "CONCURRENT_LIMIT_EXCEEDED";
  details?: {
    dailyRequestsUsed?: number;
    dailyRequestsLimit?: number;
    activeRequests?: number;
    maxConcurrent?: number;
    minuteRequests?: number;
    maxRpm?: number;
  };
}

/**
 * Multi-instance safe rate limiter and concurrency acquisition using PostgreSQL.
 * Atomically checks:
 * 1. Daily message quota (max 100 messages/day in configured timezone)
 * 2. Per-minute burst limit (max 20 requests/minute)
 * 3. Concurrency limit (max 2 active simultaneous requests per user)
 *
 * If allowed, increments activeRequests and minuteCount atomically.
 */
export async function acquireChatConcurrencyAndLimits(userId: string): Promise<LimitCheckResult> {
  const today = getTodayDateString();
  const currentMinute = getCurrentMinuteWindow();
  const now = new Date();

  return await prisma.$transaction(async (tx) => {
    // 1. Check Persistent Daily Message Quota
    const dailyUsage = await tx.chatUsage.findUnique({
      where: {
        userId_date: {
          userId,
          date: today,
        },
      },
    });

    if (dailyUsage && dailyUsage.requestCount >= CHATBOT_CONFIG.maxDailyMessages) {
      return {
        allowed: false,
        status: 429,
        message: `You have reached your daily limit of ${CHATBOT_CONFIG.maxDailyMessages} messages. Your limit will reset at midnight (${CHATBOT_CONFIG.resetTimezone}).`,
        reason: "DAILY_LIMIT_EXCEEDED",
        details: {
          dailyRequestsUsed: dailyUsage.requestCount,
          dailyRequestsLimit: CHATBOT_CONFIG.maxDailyMessages,
        },
      };
    }

    // 2. Fetch or initialize Rate Limit & Concurrency record
    const rateLimit = await tx.chatRateLimit.upsert({
      where: { userId },
      create: {
        userId,
        activeRequests: 0,
        lastActiveAt: now,
        tokens: CHATBOT_CONFIG.maxRpm,
        lastTokenAt: now,
        minuteWindow: currentMinute,
        minuteCount: 0,
      },
      update: {},
    });

    // Determine active requests, self-healing if prior request timed out / server crashed
    const isStale =
      now.getTime() - rateLimit.lastActiveAt.getTime() > CHATBOT_CONFIG.concurrencyTimeoutMs;
    const currentActive = isStale ? 0 : rateLimit.activeRequests;

    // Check Concurrency Limit (Max 2 concurrent requests)
    if (currentActive >= CHATBOT_CONFIG.maxConcurrent) {
      return {
        allowed: false,
        status: 429,
        message: `You already have ${currentActive} active requests running. Maximum ${CHATBOT_CONFIG.maxConcurrent} concurrent requests allowed. Please wait a moment.`,
        reason: "CONCURRENT_LIMIT_EXCEEDED",
        details: {
          activeRequests: currentActive,
          maxConcurrent: CHATBOT_CONFIG.maxConcurrent,
        },
      };
    }

    // Token Bucket calculation for Per-Minute Rate Limit (Max 20 RPM)
    // Refill rate: CHATBOT_CONFIG.maxRpm tokens per 60,000 milliseconds
    const elapsedMs = Math.max(0, now.getTime() - rateLimit.lastTokenAt.getTime());
    const refillTokens = elapsedMs * (CHATBOT_CONFIG.maxRpm / 60000);
    const availableTokens = Math.min(CHATBOT_CONFIG.maxRpm, rateLimit.tokens + refillTokens);

    if (availableTokens < 1.0) {
      return {
        allowed: false,
        status: 429,
        message: `You have exceeded the maximum of ${CHATBOT_CONFIG.maxRpm} requests per minute. Please slow down and try again shortly.`,
        reason: "MINUTE_LIMIT_EXCEEDED",
        details: {
          maxRpm: CHATBOT_CONFIG.maxRpm,
        },
      };
    }

    // Atomically acquire concurrency slot and deduct 1 rate limit token
    await tx.chatRateLimit.update({
      where: { userId },
      data: {
        activeRequests: currentActive + 1,
        lastActiveAt: now,
        tokens: availableTokens - 1.0,
        lastTokenAt: now,
        minuteWindow: currentMinute,
        minuteCount: rateLimit.minuteCount + 1,
      },
    });

    return { allowed: true };
  }, {
    timeout: 15000,
    maxWait: 10000,
  });
}

/**
 * Releases a concurrency slot for the user in PostgreSQL.
 * Uses atomic SQL GREATEST(0, activeRequests - 1) to prevent negative counts.
 */
export async function releaseChatConcurrency(userId: string): Promise<void> {
  try {
    await prisma.$executeRaw`
      UPDATE "chat_rate_limits"
      SET "activeRequests" = GREATEST(0, "activeRequests" - 1),
          "updatedAt" = NOW()
      WHERE "userId" = ${userId}
    `;
  } catch (err) {
    console.error("[RateLimiter] Error releasing concurrency slot for user:", userId, err);
  }
}

/**
 * Atomically records token consumption and increments successful message count in PostgreSQL.
 * Only called when a request successfully completes or consumes Groq tokens.
 */
export async function recordSuccessfulChatUsage(
  userId: string,
  tokens: { promptTokens: number; completionTokens: number; totalTokens: number }
): Promise<void> {
  const today = getTodayDateString();
  try {
    await prisma.chatUsage.upsert({
      where: {
        userId_date: {
          userId,
          date: today,
        },
      },
      update: {
        requestCount: { increment: 1 },
        promptTokens: { increment: tokens.promptTokens },
        completionTokens: { increment: tokens.completionTokens },
        totalTokens: { increment: tokens.totalTokens },
        tokenCount: { increment: tokens.totalTokens },
      },
      create: {
        userId,
        date: today,
        requestCount: 1,
        promptTokens: tokens.promptTokens,
        completionTokens: tokens.completionTokens,
        totalTokens: tokens.totalTokens,
        tokenCount: tokens.totalTokens,
      },
    });
  } catch (err) {
    console.error("[RateLimiter] Error recording chat usage:", err);
  }
}

/**
 * Retrieves current daily usage statistics for an authenticated user.
 */
export async function getUserDailyUsage(userId: string) {
  const today = getTodayDateString();
  const usage = await prisma.chatUsage.findUnique({
    where: {
      userId_date: {
        userId,
        date: today,
      },
    },
  });

  return {
    date: today,
    timezone: CHATBOT_CONFIG.resetTimezone,
    requestsUsed: usage?.requestCount || 0,
    requestsLimit: CHATBOT_CONFIG.maxDailyMessages,
    promptTokens: usage?.promptTokens || 0,
    completionTokens: usage?.completionTokens || 0,
    totalTokens: usage?.totalTokens || 0,
  };
}

/**
 * Resets rate limit records for testing purposes.
 */
export async function resetTestRateLimits(userId?: string): Promise<void> {
  try {
    if (userId) {
      await prisma.chatRateLimit.deleteMany({ where: { userId } });
      await prisma.chatUsage.deleteMany({ where: { userId } });
    } else {
      await prisma.chatRateLimit.deleteMany();
    }
  } catch {
    // Ignore cleanup errors during test teardown
  }
}
