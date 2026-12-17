import { getGroqClient, GROQ_MODEL } from "./client";
import { CHATBOT_SYSTEM_PROMPT } from "./prompt";
import { checkInputGuardrails, sanitizeAssistantOutput } from "./guardrails";
import { matchFaqPolicy } from "./faqPolicies";
import {
  CHATBOT_CONFIG,
  recordSuccessfulChatUsage,
} from "./rateLimiter";
import {
  CHATBOT_TOOLS,
  executeToolCall,
  type ProductCard,
} from "./tools";
import { prisma } from "@/lib/prisma";
import type { User, ChatRole } from "@prisma/client";

export interface ChatServiceOptions {
  user: User;
  message: string;
  conversationId?: string;
}

export interface ChatServiceResponse {
  conversationId: string;
  message: {
    id: string;
    role: "assistant";
    content: string;
    createdAt: string;
  };
  productCards: ProductCard[];
  suggestedPrompts: string[];
  usage?: {
    promptTokens: number;
    completionTokens: number;
    totalTokens: number;
  };
}

/**
 * Main orchestration entrypoint for ShoeHub AI Shopping Assistant.
 */
export async function processCustomerChat({
  user,
  message,
  conversationId: incomingConvId,
}: ChatServiceOptions): Promise<ChatServiceResponse> {
  // ── 1. Deterministic Pre-LLM Guardrail Check ───────────────
  const guardrail = checkInputGuardrails(message);
  if (!guardrail.passed) {
    // Rejected before provider invocation. 0 tokens consumed.
    let activeConvId = incomingConvId;
    if (activeConvId) {
      const existing = await prisma.chatConversation.findFirst({
        where: { id: activeConvId, userId: user.id },
      });
      if (!existing) activeConvId = undefined;
    }

    if (!activeConvId) {
      const newConv = await prisma.chatConversation.create({
        data: {
          userId: user.id,
          title: "Shopping Assistant",
        },
      });
      activeConvId = newConv.id;
    }

    // Persist user query and guardrail rejection
    await prisma.chatMessage.create({
      data: {
        conversationId: activeConvId,
        role: "USER" as ChatRole,
        content: message,
      },
    });

    const assistantMsg = await prisma.chatMessage.create({
      data: {
        conversationId: activeConvId,
        role: "ASSISTANT" as ChatRole,
        content: guardrail.customerMessage || "I am unable to process this request.",
        metadata: {
          guardrailRejected: true,
          category: guardrail.category,
        },
      },
    });

    return {
      conversationId: activeConvId,
      message: {
        id: assistantMsg.id,
        role: "assistant",
        content: assistantMsg.content,
        createdAt: assistantMsg.createdAt.toISOString(),
      },
      productCards: [],
      suggestedPrompts: [
        "Show trending running shoes",
        "Browse Nike sneakers",
        "Check my order status",
      ],
      usage: {
        promptTokens: 0,
        completionTokens: 0,
        totalTokens: 0,
      },
    };
  }

  // ── 1.1 Deterministic FAQ & Store Policy Check ───────────────
  // Bypasses Groq completely: 0 tokens, <20ms instant response, 100% accurate policy info
  const faqMatch = matchFaqPolicy(message);
  if (faqMatch.matched && faqMatch.answer) {
    let activeConvId = incomingConvId;
    if (activeConvId) {
      const existing = await prisma.chatConversation.findFirst({
        where: { id: activeConvId, userId: user.id },
      });
      if (!existing) activeConvId = undefined;
    }

    if (!activeConvId) {
      const titleSnippet = faqMatch.title || "Store Policy";
      const newConv = await prisma.chatConversation.create({
        data: {
          userId: user.id,
          title: titleSnippet,
        },
      });
      activeConvId = newConv.id;
    }

    // Persist user query
    await prisma.chatMessage.create({
      data: {
        conversationId: activeConvId,
        role: "USER" as ChatRole,
        content: message,
      },
    });

    // Persist prepared authoritative policy answer
    const assistantMsg = await prisma.chatMessage.create({
      data: {
        conversationId: activeConvId,
        role: "ASSISTANT" as ChatRole,
        content: faqMatch.answer,
        metadata: {
          isFaqPolicy: true,
          category: faqMatch.category,
        },
      },
    });

    return {
      conversationId: activeConvId,
      message: {
        id: assistantMsg.id,
        role: "assistant",
        content: assistantMsg.content,
        createdAt: assistantMsg.createdAt.toISOString(),
      },
      productCards: [],
      suggestedPrompts: faqMatch.suggestedPrompts || [
        "Show trending running shoes",
        "Browse Nike sneakers",
        "Check my order status",
      ],
      usage: {
        promptTokens: 0,
        completionTokens: 0,
        totalTokens: 0,
      },
    };
  }

  // ── 2. Conversation & Server-Side History ──────────────────
  // Send only the latest 10-15 relevant conversation messages to Groq
  let conversationId = incomingConvId;
  let conversation = null;

  if (conversationId) {
    conversation = await prisma.chatConversation.findFirst({
      where: { id: conversationId, userId: user.id },
      include: {
        messages: {
          take: CHATBOT_CONFIG.historyMessageCount, // Latest 10-15 messages
          orderBy: { createdAt: "desc" },
        },
      },
    });
  }

  if (!conversation) {
    const titleSnippet = message.slice(0, 35) + (message.length > 35 ? "..." : "");
    conversation = await prisma.chatConversation.create({
      data: {
        userId: user.id,
        title: titleSnippet,
      },
      include: {
        messages: true,
      },
    });
    conversationId = conversation.id;
  }

  // Persist incoming user message into PostgreSQL
  await prisma.chatMessage.create({
    data: {
      conversationId: conversation.id,
      role: "USER" as ChatRole,
      content: message,
    },
  });

  // Prepare prior message history in chronological order
  const priorMessages = (conversation.messages || [])
    .slice()
    .reverse()
    .map((m) => ({
      role: (m.role.toLowerCase() === "user" ? "user" : "assistant") as "user" | "assistant",
      content: m.content,
    }));

  // ── 3. Groq Integration & Bounded Tool Calling Loop ─────────
  const groq = getGroqClient();

  const systemPromptWithContext = `${CHATBOT_SYSTEM_PROMPT}

CURRENT AUTHENTICATED CUSTOMER:
- Name: ${user.firstName} ${user.lastName}
- Email: ${user.email}
- User ID: ${user.id}
`;

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const conversationMessages: any[] = [
    { role: "system", content: systemPromptWithContext },
    ...priorMessages,
    { role: "user", content: message },
  ];

  const accumulatedProductCards: ProductCard[] = [];
  let accumulatedSuggestedPrompts: string[] = [];
  let finalResponseContent = "";
  let totalPromptTokens = 0;
  let totalCompletionTokens = 0;

  // Maximum 5 tool calls per request and 5 total AI/tool iterations
  const MAX_TOOL_ITERATIONS = 5;
  const MAX_TOTAL_TOOL_CALLS = 5;
  let iteration = 0;
  let totalToolCallsExecuted = 0;

  while (iteration < MAX_TOOL_ITERATIONS) {
    iteration++;

    const completion = await groq.chat.completions.create({
      model: GROQ_MODEL,
      messages: conversationMessages,
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      tools: CHATBOT_TOOLS as any,
      tool_choice: "auto",
      temperature: 0.2,
      max_tokens: CHATBOT_CONFIG.maxTokensPerResponse, // Max 500 tokens
    });

    if (completion.usage) {
      totalPromptTokens += completion.usage.prompt_tokens || 0;
      totalCompletionTokens += completion.usage.completion_tokens || 0;
    }

    const choice = completion.choices[0];
    const assistantMessage = choice?.message;

    if (!assistantMessage) {
      throw new Error("Empty response received from AI model");
    }

    conversationMessages.push(assistantMessage);

    // If model wants to invoke tools
    if (assistantMessage.tool_calls && assistantMessage.tool_calls.length > 0) {
      for (const toolCall of assistantMessage.tool_calls) {
        // Enforce maximum 5 total tool calls per request
        if (totalToolCallsExecuted >= MAX_TOTAL_TOOL_CALLS) {
          conversationMessages.push({
            role: "tool",
            tool_call_id: toolCall.id,
            content: JSON.stringify({
              warning: "Maximum tool call limit of 5 reached for this request.",
            }),
          });
          continue;
        }

        totalToolCallsExecuted++;
        const toolName = toolCall.function.name;
        let toolArgs: Record<string, unknown> = {};

        try {
          toolArgs = JSON.parse(toolCall.function.arguments || "{}");
        } catch {
          toolArgs = {};
        }

        let toolResultData: Record<string, unknown> = {};

        try {
          const toolResult = await executeToolCall(toolName, toolArgs, {
            userId: user.id,
            userName: user.firstName,
          });

          toolResultData = toolResult.data;

          if (toolResult.productCards && toolResult.productCards.length > 0) {
            for (const card of toolResult.productCards) {
              if (!accumulatedProductCards.some((c) => c.id === card.id)) {
                accumulatedProductCards.push(card);
              }
            }
          }

          if (toolResult.suggestedPrompts && toolResult.suggestedPrompts.length > 0) {
            accumulatedSuggestedPrompts = toolResult.suggestedPrompts;
          }
        } catch (toolError) {
          console.error(`[Chatbot] Error executing tool ${toolName}:`, toolError);
          toolResultData = {
            error: "Tool execution failed",
            message: toolError instanceof Error ? toolError.message : "Unknown error",
          };
        }

        conversationMessages.push({
          role: "tool",
          tool_call_id: toolCall.id,
          content: JSON.stringify(toolResultData),
        });
      }
    } else {
      // Model returned natural language answer
      finalResponseContent = assistantMessage.content || "";
      break;
    }
  }

  // Fallback if loop ended on tool calls without text
  if (!finalResponseContent) {
    if (accumulatedProductCards.length > 0) {
      finalResponseContent = `Here are the matching sneakers found for you. Let me know if you would like more details or need help choosing a size!`;
    } else {
      finalResponseContent = "I found the requested information for you. How else may I assist your shopping today?";
    }
  }

  // ── 4. Post-LLM Output Sanitization ────────────────────────
  const sanitizedContent = sanitizeAssistantOutput(finalResponseContent);

  // ── 5. Persist Assistant Message & Record Usage ────────────
  const totalTokens = totalPromptTokens + totalCompletionTokens;
  if (totalTokens > 0) {
    await recordSuccessfulChatUsage(user.id, {
      promptTokens: totalPromptTokens,
      completionTokens: totalCompletionTokens,
      totalTokens,
    });
  }

  if (accumulatedSuggestedPrompts.length === 0) {
    accumulatedSuggestedPrompts = [
      "Show trending sneakers",
      "Do you have running shoes on sale?",
      "View my shopping cart",
    ];
  }

  const savedAssistantMsg = await prisma.chatMessage.create({
    data: {
      conversationId: conversation.id,
      role: "ASSISTANT" as ChatRole,
      content: sanitizedContent,
      metadata: {
        productCards: accumulatedProductCards,
        suggestedPrompts: accumulatedSuggestedPrompts,
        tokens: {
          promptTokens: totalPromptTokens,
          completionTokens: totalCompletionTokens,
          totalTokens,
        },
      },
    },
  });

  // Update conversation timestamp
  await prisma.chatConversation.update({
    where: { id: conversation.id },
    data: { updatedAt: new Date() },
  });

  return {
    conversationId: conversation.id,
    message: {
      id: savedAssistantMsg.id,
      role: "assistant",
      content: sanitizedContent,
      createdAt: savedAssistantMsg.createdAt.toISOString(),
    },
    productCards: accumulatedProductCards,
    suggestedPrompts: accumulatedSuggestedPrompts,
    usage: {
      promptTokens: totalPromptTokens,
      completionTokens: totalCompletionTokens,
      totalTokens,
    },
  };
}