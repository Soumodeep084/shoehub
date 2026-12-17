import React from "react";
import { StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import type { ChatMessageItem } from "@/store/chatStore";
import { ChatProductCarousel } from "./ChatProductCarousel";
import { ChatSuggestedPrompts } from "./ChatSuggestedPrompts";
import { MarkdownText } from "./MarkdownText";

/* ─── Theme tokens ──────────────────────────────────────────────── */
const ACCENT = "#6366f1";
const TEXT_PRIMARY = "#18181b";
const TEXT_SECONDARY = "#71717a";
const TEXT_TERTIARY = "#a1a1aa";
const SURFACE = "#ffffff";
const USER_BG = "#18181b";

interface ChatMessageBubbleProps {
  message: ChatMessageItem;
  isLatestAssistant: boolean;
  onSelectPrompt: (prompt: string) => void;
  disabled?: boolean;
}

export const ChatMessageBubble = ({
  message,
  isLatestAssistant,
  onSelectPrompt,
  disabled,
}: ChatMessageBubbleProps) => {
  const isUser = message.role === "user";

  const formattedTime = new Date(message.createdAt).toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
  });

  /* ── User message ───────────────────────────────────────────────── */
  if (isUser) {
    return (
      <View style={s.userRow}>
        <View style={s.userBubble}>
          <MarkdownText content={message.content} isUser />
          <Text style={s.userTime}>{formattedTime}</Text>
        </View>
      </View>
    );
  }

  /* ── Assistant message ──────────────────────────────────── */
  const hasProducts = message.productCards && message.productCards.length > 0;
  const hasPrompts =
    isLatestAssistant &&
    message.suggestedPrompts &&
    message.suggestedPrompts.length > 0;

  return (
    <View style={s.assistantWrap}>
      {/* Text bubble */}
      <View style={s.assistantBubble}>
        <MarkdownText content={message.content} isUser={false} />
        <Text style={s.assistantTime}>{formattedTime}</Text>
      </View>

      {/* Product carousel (full-width, no avatar constraint) */}
      {hasProducts && (
        <View style={s.carouselWrap}>
          <ChatProductCarousel products={message.productCards!} />
        </View>
      )}

      {/* Follow-up prompts */}
      {hasPrompts && (
        <View style={s.promptsWrap}>
          <ChatSuggestedPrompts
            prompts={message.suggestedPrompts!}
            onSelectPrompt={onSelectPrompt}
            disabled={disabled}
          />
        </View>
      )}
    </View>
  );
};

/* ─── Styles ────────────────────────────────────────────────────── */
const s = StyleSheet.create({
  /* User */
  userRow: {
    flexDirection: "row",
    justifyContent: "flex-end",
    paddingHorizontal: 18,
    marginBottom: 10,
  },
  userBubble: {
    maxWidth: "80%",
    backgroundColor: USER_BG,
    borderRadius: 20,
    borderBottomRightRadius: 6,
    paddingHorizontal: 16,
    paddingVertical: 12,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 3,
    elevation: 1,
  },
  userText: {
    fontSize: 15,
    lineHeight: 22,
    color: "#ffffff",
    fontWeight: "400",
  },
  userTime: {
    fontSize: 10,
    color: "rgba(255,255,255,0.45)",
    fontWeight: "500",
    marginTop: 6,
    textAlign: "right",
  },

  /* Assistant */
  assistantWrap: {
    marginBottom: 14,
  },
  assistantBubble: {
    marginHorizontal: 18,
    backgroundColor: SURFACE,
    borderRadius: 20,
    borderTopLeftRadius: 6,
    paddingHorizontal: 16,
    paddingVertical: 12,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 4,
    elevation: 1,
    maxWidth: "85%",
  },
  assistantText: {
    fontSize: 15,
    lineHeight: 22,
    color: TEXT_PRIMARY,
    fontWeight: "400",
  },
  assistantTime: {
    fontSize: 10,
    color: TEXT_TERTIARY,
    fontWeight: "500",
    marginTop: 6,
  },

  /* Carousel & prompts */
  carouselWrap: {
    marginTop: 6,
    marginLeft: 18,
  },
  promptsWrap: {
    marginTop: 4,
    marginLeft: 18,
  },
});
