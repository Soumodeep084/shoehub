import React from "react";
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";

/* ─── Theme tokens ──────────────────────────────────────────────── */
const ACCENT = "#6366f1";
const ACCENT_LIGHT = "#eef2ff";
const TEXT_SECONDARY = "#71717a";

interface ChatSuggestedPromptsProps {
  prompts: string[];
  onSelectPrompt: (prompt: string) => void;
  disabled?: boolean;
}

export const ChatSuggestedPrompts = ({
  prompts,
  onSelectPrompt,
  disabled,
}: ChatSuggestedPromptsProps) => {
  if (!prompts || prompts.length === 0) return null;

  return (
    <View style={s.root}>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={s.scroll}
      >
        {prompts.map((prompt, index) => (
          <TouchableOpacity
            key={`prompt_${index}`}
            activeOpacity={0.8}
            disabled={disabled}
            onPress={() => onSelectPrompt(prompt)}
            style={s.chip}
          >
            <Text style={s.chipText} numberOfLines={1}>
              {prompt}
            </Text>
            <Ionicons name="arrow-forward" size={11} color={ACCENT} />
          </TouchableOpacity>
        ))}
      </ScrollView>
    </View>
  );
};

const s = StyleSheet.create({
  root: { marginTop: 8 },
  scroll: { gap: 8, paddingRight: 12 },
  chip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: ACCENT_LIGHT,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 12,
  },
  chipText: {
    fontSize: 12,
    fontWeight: "600",
    color: ACCENT,
    maxWidth: 200,
  },
});
