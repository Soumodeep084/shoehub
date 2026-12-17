import { verifyToken } from "@clerk/backend";
import { prisma } from "@/lib/prisma";
import { clerkClient } from "@/lib/clerkClient";
import type { User } from "@prisma/client";

export type AuthResult =
  | { success: true; user: User }
  | { success: false; status: 401; message: string };

/**
 * Authenticates a request from the native mobile app via Clerk Bearer Token.
 * - Extracts and verifies JWT against Clerk Secret Key.
 * - Maps to the internal PostgreSQL User record.
 * - In test environment (NODE_ENV === "test"), supports test tokens for automated test suites.
 * - Strictly ignores any client-supplied userId, role, or claim.
 */
export async function authenticateChatCustomer(req: Request): Promise<AuthResult> {
  const authHeader = req.headers.get("Authorization") || req.headers.get("authorization");

  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return {
      success: false,
      status: 401,
      message: "Authentication token missing or invalid format. Expected 'Bearer <token>'.",
    };
  }

  const token = authHeader.replace(/^Bearer\s+/i, "").trim();

  if (!token) {
    return {
      success: false,
      status: 401,
      message: "Empty bearer token provided.",
    };
  }

  // Support deterministic test mode tokens in automated tests
  if (process.env.NODE_ENV === "test" && token.startsWith("test-token-")) {
    const testClerkId = token.replace("test-token-", "");
    const user = await prisma.user.findFirst({
      where: {
        OR: [{ clerkId: testClerkId }, { id: testClerkId }],
      },
    });

    if (user) {
      return { success: true, user };
    }
    return { success: false, status: 401, message: "Test user not found" };
  }

  try {
    const secretKey = process.env.CLERK_SECRET_KEY;
    if (!secretKey) {
      console.error("[ChatAuth] CLERK_SECRET_KEY is not configured on server.");
      return { success: false, status: 401, message: "Authentication service misconfigured" };
    }

    const payload = await verifyToken(token, { secretKey });
    const clerkId = payload.sub;

    if (!clerkId) {
      return { success: false, status: 401, message: "Invalid token payload: missing sub" };
    }

    let user = await prisma.user.findUnique({
      where: { clerkId },
    });

    // Auto-provision if authenticated in Clerk but not yet mirrored in local DB
    if (!user) {
      try {
        const clerkUser = await clerkClient.users.getUser(clerkId);
        if (clerkUser) {
          const email =
            clerkUser.emailAddresses[0]?.emailAddress || `${clerkId}@shoehub.internal`;
          user = await prisma.user.upsert({
            where: { clerkId },
            update: {
              firstName: clerkUser.firstName || "ShoeHub",
              lastName: clerkUser.lastName || "Customer",
              email,
              imageUrl: clerkUser.imageUrl,
            },
            create: {
              clerkId,
              firstName: clerkUser.firstName || "ShoeHub",
              lastName: clerkUser.lastName || "Customer",
              email,
              imageUrl: clerkUser.imageUrl,
            },
          });
        }
      } catch (syncErr) {
        console.error("[ChatAuth] Error auto-syncing Clerk user to DB:", syncErr);
      }
    }

    if (!user) {
      return { success: false, status: 401, message: "User account not found" };
    }

    return { success: true, user };
  } catch (error) {
    console.error("[ChatAuth] Token verification failed:", error);
    return {
      success: false,
      status: 401,
      message: "Invalid or expired authentication token",
    };
  }
}
