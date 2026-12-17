import { create } from "zustand";
import { ENV } from "@/config/env";

const BACKEND_URL = ENV.API_URL;

export interface ChatProductCard {
  id: string;
  name: string;
  slug: string;
  brand: string;
  salePrice: number;
  basePrice: number;
  discountPercent: number;
  imageUrl?: string;
  inStock: boolean;
  rating: number;
  availableSizes?: string[];
  availableColors?: string[];
}

export interface ChatMessageItem {
  id: string;
  role: "user" | "assistant";
  content: string;
  createdAt: string;
  productCards?: ChatProductCard[];
  suggestedPrompts?: string[];
}

export interface ChatConversationSummary {
  id: string;
  title: string;
  updatedAt: string;
  lastMessage: string;
}

export interface ChatUsageStats {
  date: string;
  timezone: string;
  requestsUsed: number;
  requestsLimit: number;
  promptTokens: number;
  completionTokens: number;
  totalTokens: number;
}

interface ChatState {
  messages: ChatMessageItem[];
  conversationId: string | null;
  isLoading: boolean;
  error: string | null;

  // Conversations history
  conversations: ChatConversationSummary[];
  isConversationsLoading: boolean;

  // Usage quota
  usage: ChatUsageStats | null;
  isUsageLoading: boolean;

  // Actions
  sendMessage: (token: string, messageText: string) => Promise<void>;
  startNewChat: () => void;
  clearError: () => void;
  fetchConversations: (token: string) => Promise<void>;
  loadConversation: (token: string, conversationId: string) => Promise<void>;
  deleteConversation: (token: string, conversationId: string) => Promise<void>;
  fetchUsage: (token: string) => Promise<void>;
}

export const useChatStore = create<ChatState>((set, get) => ({
  messages: [],
  conversationId: null,
  isLoading: false,
  error: null,

  conversations: [],
  isConversationsLoading: false,

  usage: null,
  isUsageLoading: false,

  clearError: () => set({ error: null }),

  startNewChat: () => {
    set({
      messages: [],
      conversationId: null,
      error: null,
      isLoading: false,
    });
  },

  sendMessage: async (token: string, messageText: string) => {
    const trimmed = messageText.trim();
    if (!trimmed) return;

    const userMessageId = `user_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
    const userMessage: ChatMessageItem = {
      id: userMessageId,
      role: "user",
      content: trimmed,
      createdAt: new Date().toISOString(),
    };

    // Optimistically add user message to list
    set((state) => ({
      messages: [...state.messages, userMessage],
      isLoading: true,
      error: null,
    }));

    try {
      const activeConversationId = get().conversationId;
      const response = await fetch(`${BACKEND_URL}/api/chat`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          message: trimmed,
          ...(activeConversationId ? { conversationId: activeConversationId } : {}),
        }),
      });

      const data = await response.json().catch(() => null);

      if (!response.ok || !data?.success) {
        const errorMsg =
          data?.error ||
          (response.status === 429
            ? "You have reached the chat limit. Please wait a moment before sending another message."
            : "Failed to get AI assistant response. Please try again.");

        set({
          isLoading: false,
          error: errorMsg,
        });
        return;
      }

      const chatData = data.data;
      const assistantMessage: ChatMessageItem = {
        id: chatData.message.id || `asst_${Date.now()}`,
        role: "assistant",
        content: chatData.message.content,
        createdAt: chatData.message.createdAt || new Date().toISOString(),
        productCards: chatData.productCards || [],
        suggestedPrompts: chatData.suggestedPrompts || [],
      };

      set((state) => ({
        messages: [...state.messages, assistantMessage],
        conversationId: chatData.conversationId || state.conversationId,
        isLoading: false,
        error: null,
      }));

      // Silently refresh usage stats in background after message exchange
      get().fetchUsage(token).catch(() => {});
    } catch (err: any) {
      console.error("[useChatStore] sendMessage error:", err);
      set({
        isLoading: false,
        error:
          err?.message?.includes("Network request failed") || err?.message?.includes("ConnectException")
            ? "Cannot reach backend server. Please verify your connection."
            : "An unexpected error occurred. Please try again.",
      });
    }
  },

  fetchConversations: async (token: string) => {
    set({ isConversationsLoading: true });
    try {
      const response = await fetch(`${BACKEND_URL}/api/chat/conversations`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      const data = await response.json().catch(() => null);
      if (response.ok && data?.success) {
        set({
          conversations: data.data || [],
          isConversationsLoading: false,
        });
      } else {
        set({ isConversationsLoading: false });
      }
    } catch (err) {
      console.warn("[useChatStore] fetchConversations error:", err);
      set({ isConversationsLoading: false });
    }
  },

  loadConversation: async (token: string, conversationId: string) => {
    set({ isLoading: true, error: null });
    try {
      const response = await fetch(`${BACKEND_URL}/api/chat/conversations/${conversationId}`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      const data = await response.json().catch(() => null);
      if (response.ok && data?.success) {
        const loadedMessages: ChatMessageItem[] = (data.data.messages || []).map((m: any) => ({
          id: m.id,
          role: m.role as "user" | "assistant",
          content: m.content,
          createdAt: m.createdAt,
          productCards: m.metadata?.productCards || [],
          suggestedPrompts: m.metadata?.suggestedPrompts || [],
        }));

        set({
          messages: loadedMessages,
          conversationId: data.data.id,
          isLoading: false,
          error: null,
        });
      } else {
        set({
          isLoading: false,
          error: data?.error || "Failed to load conversation history.",
        });
      }
    } catch (err) {
      console.error("[useChatStore] loadConversation error:", err);
      set({
        isLoading: false,
        error: "Failed to load conversation. Please check your connection.",
      });
    }
  },

  deleteConversation: async (token: string, conversationId: string) => {
    try {
      const response = await fetch(`${BACKEND_URL}/api/chat/conversations/${conversationId}`, {
        method: "DELETE",
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (response.ok) {
        set((state) => ({
          conversations: state.conversations.filter((c) => c.id !== conversationId),
          // If active chat is the one deleted, start new chat
          ...(state.conversationId === conversationId
            ? { conversationId: null, messages: [] }
            : {}),
        }));
      }
    } catch (err) {
      console.warn("[useChatStore] deleteConversation error:", err);
    }
  },

  fetchUsage: async (token: string) => {
    set({ isUsageLoading: true });
    try {
      const response = await fetch(`${BACKEND_URL}/api/chat/usage`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      const data = await response.json().catch(() => null);
      if (response.ok && data?.success) {
        set({
          usage: data.data,
          isUsageLoading: false,
        });
      } else {
        set({ isUsageLoading: false });
      }
    } catch (err) {
      console.warn("[useChatStore] fetchUsage error:", err);
      set({ isUsageLoading: false });
    }
  },
}));
