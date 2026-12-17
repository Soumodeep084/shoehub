import { NextRequest, NextResponse } from "next/server";
import { authenticateChatCustomer } from "@/lib/chatbot/auth";
import { prisma } from "@/lib/prisma";

/**
 * GET /api/chat/conversations
 * Returns recent conversation threads belonging to the authenticated customer.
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

    const conversations = await prisma.chatConversation.findMany({
      where: { userId: authResult.user.id },
      orderBy: { updatedAt: "desc" },
      take: 20,
      include: {
        messages: {
          take: 1,
          orderBy: { createdAt: "desc" },
          select: {
            content: true,
            createdAt: true,
            role: true,
          },
        },
      },
    });

    const list = conversations.map((c) => ({
      id: c.id,
      title: c.title || "Shopping Chat",
      updatedAt: c.updatedAt.toISOString(),
      lastMessage: c.messages[0]?.content || "",
    }));

    return NextResponse.json({
      success: true,
      data: list,
    });
  } catch (error) {
    console.error("[GET /api/chat/conversations] Error:", error);
    return NextResponse.json(
      { success: false, error: "Failed to fetch conversations" },
      { status: 500 }
    );
  }
}
