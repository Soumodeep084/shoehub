import { NextRequest, NextResponse } from "next/server";
import { authenticateChatCustomer } from "@/lib/chatbot/auth";
import { chatRequestSchema } from "@/lib/validators/chat";
import { processCustomerChat } from "@/lib/chatbot/service";
import {
  acquireChatConcurrencyAndLimits,
  releaseChatConcurrency,
} from "@/lib/chatbot/rateLimiter";
import { checkInputGuardrails } from "@/lib/chatbot/guardrails";
import { matchFaqPolicy } from "@/lib/chatbot/faqPolicies";

/**
 * POST /api/chat
 * Native-App Chatbot API endpoint for authenticated mobile customers.
 */
export async function POST(request: NextRequest) {
  // 1. Authenticate customer via Clerk Bearer Token
  const authResult = await authenticateChatCustomer(request);
  if (!authResult.success) {
    return NextResponse.json(
      {
        success: false,
        error: authResult.message,
      },
      { status: authResult.status }
    );
  }

  const user = authResult.user;

  // 2. Parse request body
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      {
        success: false,
        error: "Invalid JSON request body",
      },
      { status: 400 }
    );
  }

  // 3. Validate body with Zod (enforcing <= 1000 characters)
  const validation = chatRequestSchema.safeParse(body);
  if (!validation.success) {
    return NextResponse.json(
      {
        success: false,
        error: "Validation failed",
        details: validation.error.flatten(),
      },
      { status: 400 }
    );
  }

  const { message, conversationId } = validation.data;

  // 4. Pre-LLM Guardrail Check (bypasses Groq completely, consuming 0 tokens)
  const guardrail = checkInputGuardrails(message);
  if (!guardrail.passed) {
    // Process guardrail response (saves to conversation thread without calling Groq or acquiring concurrency)
    const result = await processCustomerChat({
      user,
      message,
      conversationId,
    });
    return NextResponse.json({
      success: true,
      data: result,
    });
  }

  // 4.1. Deterministic FAQ & Store Policy Check (bypasses Groq & rate limits completely)
  const faqCheck = matchFaqPolicy(message);
  if (faqCheck.matched) {
    const result = await processCustomerChat({
      user,
      message,
      conversationId,
    });
    return NextResponse.json({
      success: true,
      data: result,
    });
  }

  // 5. Multi-instance Concurrency & Rate Limit Check (PostgreSQL backed)
  // Enforces: Max 20 RPM, Max 100 daily messages, Max 2 concurrent requests
  const limitCheck = await acquireChatConcurrencyAndLimits(user.id);
  if (!limitCheck.allowed) {
    return NextResponse.json(
      {
        success: false,
        error: limitCheck.message,
        reason: limitCheck.reason,
        details: limitCheck.details,
      },
      { status: limitCheck.status || 429 }
    );
  }

  try {
    // 6. Process message through Groq orchestration & Prisma tools
    const result = await processCustomerChat({
      user,
      message,
      conversationId,
    });

    return NextResponse.json({
      success: true,
      data: result,
    });
  } catch (error: unknown) {
    console.error("[POST /api/chat] Error processing AI chat:", error);

    // Handle provider or upstream rate limit
    if (
      typeof error === "object" &&
      error !== null &&
      "status" in error &&
      (error as { status?: number }).status === 429
    ) {
      return NextResponse.json(
        {
          success: false,
          error: error instanceof Error
            ? error.message
            : "AI service is currently busy. Please try again later.",
        },
        { status: 429 }
      );
    }

    // Safe customer-facing error message without internal exposure
    return NextResponse.json(
      {
        success: false,
        error: "Our shopping assistant is temporarily unavailable. Please try again shortly.",
      },
      { status: 500 }
    );
  } finally {
    // 7. Always release concurrency lock in PostgreSQL regardless of success or failure
    await releaseChatConcurrency(user.id);
  }
}