import { NextRequest, NextResponse } from "next/server";
import { authenticateChatCustomer } from "@/lib/chatbot/auth";
import { getUserDailyUsage } from "@/lib/chatbot/rateLimiter";

/**
 * GET /api/chat/usage
 * Retrieves the authenticated customer's daily message count and token usage statistics.
 */
export async function GET(request: NextRequest) {
  try {
    const authResult = await authenticateChatCustomer(request);
    if (!authResult.success) {
      return NextResponse.json(
        { success: false, error: authResult.message },
        { status: authResult.status }
      );
    }

    const stats = await getUserDailyUsage(authResult.user.id);

    return NextResponse.json({
      success: true,
      data: stats,
    });
  } catch (error) {
    console.error("[GET /api/chat/usage] Error:", error);
    return NextResponse.json(
      { success: false, error: "Failed to fetch usage statistics" },
      { status: 500 }
    );
  }
}
