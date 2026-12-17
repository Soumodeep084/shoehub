import { NextRequest, NextResponse } from "next/server";
import { authenticateChatCustomer } from "@/lib/chatbot/auth";
import { prisma } from "@/lib/prisma";

interface RouteParams {
  params: Promise<{ id: string }>;
}

/**
 * GET /api/chat/conversations/[id]
 * Retrieves the message history for a specific conversation belonging to the authenticated customer.
 */
export async function GET(request: NextRequest, { params }: RouteParams) {
  try {
    const authResult = await authenticateChatCustomer(request);
    if (!authResult.success) {
      return NextResponse.json(
        { success: false, error: authResult.message },
        { status: authResult.status }
      );
    }

    const { id } = await params;

    const conversation = await prisma.chatConversation.findFirst({
      where: {
        id,
        userId: authResult.user.id, // Enforce strict ownership check
      },
      include: {
        messages: {
          orderBy: { createdAt: "asc" },
        },
      },
    });

    if (!conversation) {
      return NextResponse.json(
        { success: false, error: "Conversation not found" },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      data: {
        id: conversation.id,
        title: conversation.title,
        createdAt: conversation.createdAt.toISOString(),
        updatedAt: conversation.updatedAt.toISOString(),
        messages: conversation.messages.map((m) => ({
          id: m.id,
          role: m.role.toLowerCase(),
          content: m.content,
          metadata: m.metadata,
          createdAt: m.createdAt.toISOString(),
        })),
      },
    });
  } catch (error) {
    console.error("[GET /api/chat/conversations/[id]] Error:", error);
    return NextResponse.json(
      { success: false, error: "Failed to fetch conversation history" },
      { status: 500 }
    );
  }
}

/**
 * DELETE /api/chat/conversations/[id]
 * Deletes a conversation thread belonging to the authenticated customer.
 */
export async function DELETE(request: NextRequest, { params }: RouteParams) {
  try {
    const authResult = await authenticateChatCustomer(request);
    if (!authResult.success) {
      return NextResponse.json(
        { success: false, error: authResult.message },
        { status: authResult.status }
      );
    }

    const { id } = await params;

    const conversation = await prisma.chatConversation.findFirst({
      where: {
        id,
        userId: authResult.user.id, // Enforce strict ownership check
      },
    });

    if (!conversation) {
      return NextResponse.json(
        { success: false, error: "Conversation not found" },
        { status: 404 }
      );
    }

    await prisma.chatConversation.delete({
      where: { id: conversation.id },
    });

    return NextResponse.json({
      success: true,
      message: "Conversation deleted successfully",
    });
  } catch (error) {
    console.error("[DELETE /api/chat/conversations/[id]] Error:", error);
    return NextResponse.json(
      { success: false, error: "Failed to delete conversation" },
      { status: 500 }
    );
  }
}
