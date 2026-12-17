import React from "react";
import { StyleSheet, Text, TextStyle, View } from "react-native";

interface MarkdownTextProps {
  content: string;
  isUser?: boolean;
}

/**
 * Lightweight, native-performance markdown renderer for ShoeHub AI chat.
 * Correctly renders:
 * - **bold text** -> true native bold weight
 * - *italic text* -> italic style
 * - `code` -> monospaced code badge
 * - Bullet lists (•, -, *) -> formatted bullet items
 * - Section headers (###, ##, #) -> bold title text
 */
export const MarkdownText = ({ content, isUser = false }: MarkdownTextProps) => {
  if (!content) return null;

  const lines = content.split("\n");

  const textColor = isUser ? "#ffffff" : "#18181b";
  const boldColor = isUser ? "#ffffff" : "#09090b";
  const codeBg = isUser ? "rgba(255,255,255,0.15)" : "#f4f4f5";
  const codeColor = isUser ? "#ffffff" : "#4f46e5";

  // Helper to parse inline tokens like **bold**, *italic*, `code`
  const renderInline = (text: string, keyPrefix: string, baseStyle?: TextStyle) => {
    // Regex splits keeping delimiters
    const parts = text.split(/(\*\*[^*]+?\*\*|\*[^*]+?\*|`[^`]+?`)/g);

    return parts.map((part, index) => {
      const key = `${keyPrefix}_${index}`;

      if (part.startsWith("**") && part.endsWith("**") && part.length >= 4) {
        return (
          <Text
            key={key}
            style={[
              baseStyle,
              {
                fontWeight: "700",
                color: boldColor,
              },
            ]}
          >
            {part.slice(2, -2)}
          </Text>
        );
      }

      if (part.startsWith("*") && part.endsWith("*") && part.length >= 2) {
        return (
          <Text
            key={key}
            style={[
              baseStyle,
              {
                fontStyle: "italic",
              },
            ]}
          >
            {part.slice(1, -1)}
          </Text>
        );
      }

      if (part.startsWith("`") && part.endsWith("`") && part.length >= 2) {
        return (
          <Text
            key={key}
            style={[
              baseStyle,
              {
                backgroundColor: codeBg,
                color: codeColor,
                fontWeight: "600",
                fontSize: 13,
              },
            ]}
          >
            {` ${part.slice(1, -1)} `}
          </Text>
        );
      }

      return (
        <Text key={key} style={baseStyle}>
          {part}
        </Text>
      );
    });
  };

  return (
    <View style={s.container}>
      {lines.map((line, lineIndex) => {
        const trimmed = line.trim();

        // Empty line -> spacing
        if (!trimmed) {
          return <View key={`empty_${lineIndex}`} style={s.emptyLine} />;
        }

        // Headers: ### Title or ## Title
        if (trimmed.startsWith("### ")) {
          return (
            <Text
              key={`h3_${lineIndex}`}
              style={[s.header3, { color: boldColor }]}
            >
              {renderInline(trimmed.slice(4), `h3_${lineIndex}`)}
            </Text>
          );
        }

        if (trimmed.startsWith("## ") || trimmed.startsWith("# ")) {
          const text = trimmed.startsWith("## ")
            ? trimmed.slice(3)
            : trimmed.slice(2);
          return (
            <Text
              key={`h2_${lineIndex}`}
              style={[s.header2, { color: boldColor }]}
            >
              {renderInline(text, `h2_${lineIndex}`)}
            </Text>
          );
        }

        // Bullet point: •, -, or *
        const isBullet =
          trimmed.startsWith("• ") ||
          trimmed.startsWith("- ") ||
          (trimmed.startsWith("* ") && !trimmed.startsWith("**"));

        if (isBullet) {
          const bulletText = trimmed.slice(2);
          return (
            <View key={`bullet_${lineIndex}`} style={s.bulletRow}>
              <Text style={[s.bulletDot, { color: isUser ? "#fff" : "#6366f1" }]}>
                •
              </Text>
              <Text
                style={[
                  s.bodyText,
                  s.bulletText,
                  { color: textColor },
                ]}
              >
                {renderInline(bulletText, `bullet_inline_${lineIndex}`)}
              </Text>
            </View>
          );
        }

        // Regular paragraph line
        return (
          <Text
            key={`p_${lineIndex}`}
            style={[s.bodyText, { color: textColor }]}
          >
            {renderInline(line, `p_${lineIndex}`)}
          </Text>
        );
      })}
    </View>
  );
};

const s = StyleSheet.create({
  container: {
    gap: 3,
  },
  emptyLine: {
    height: 8,
  },
  bodyText: {
    fontSize: 15,
    lineHeight: 22,
    fontWeight: "400",
  },
  header2: {
    fontSize: 17,
    fontWeight: "800",
    lineHeight: 24,
    marginTop: 4,
    marginBottom: 2,
    letterSpacing: -0.2,
  },
  header3: {
    fontSize: 15,
    fontWeight: "700",
    lineHeight: 22,
    marginTop: 3,
    marginBottom: 1,
  },
  bulletRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    paddingLeft: 2,
    marginTop: 1,
  },
  bulletDot: {
    fontSize: 16,
    lineHeight: 22,
    marginRight: 6,
    fontWeight: "700",
  },
  bulletText: {
    flex: 1,
  },
});
