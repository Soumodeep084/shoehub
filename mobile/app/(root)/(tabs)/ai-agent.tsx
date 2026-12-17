import React, { useRef, useState, useEffect, useCallback } from "react";
import {
  ActivityIndicator,
  Animated,
  FlatList,
  Image,
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { useAuth } from "@clerk/expo";
import { useRouter } from "expo-router";
import * as Haptics from "expo-haptics";

import { useChatStore } from "@/store/chatStore";
import { ChatMessageBubble } from "@/components/chat/ChatMessageBubble";
import { ChatEmptyWelcome } from "@/components/chat/ChatEmptyWelcome";
import { ChatHistoryModal } from "@/components/chat/ChatHistoryModal";
import { ChatUsageModal } from "@/components/chat/ChatUsageModal";

/* ─── Constants ────────────────────────────────────────────────────── */
const MAX_CHARACTERS = 1000;
const BG = "#f5f6f8";
const SURFACE = "#ffffff";
const ACCENT = "#6366f1"; // indigo-500
const ACCENT_LIGHT = "#eef2ff"; // indigo-50
const TEXT_PRIMARY = "#18181b";
const TEXT_SECONDARY = "#71717a";
const TEXT_TERTIARY = "#a1a1aa";
const BORDER_SUBTLE = "rgba(228,228,231,0.6)";

export default function AIAgentScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { getToken, isSignedIn, isLoaded } = useAuth();
  const [inputText, setInputText] = useState("");
  const [isKeyboardOpen, setIsKeyboardOpen] = useState(false);
  const [isHistoryOpen, setIsHistoryOpen] = useState(false);
  const [isUsageOpen, setIsUsageOpen] = useState(false);
  const [userToken, setUserToken] = useState<string | null>(null);

  const flatListRef = useRef<FlatList>(null);
  const pulseAnim = useRef(new Animated.Value(1)).current;
  const headerFade = useRef(new Animated.Value(0)).current;

  // Load user auth token for history and usage API calls
  useEffect(() => {
    async function loadToken() {
      if (isSignedIn) {
        const token = await getToken();
        setUserToken(token);
      }
    }
    loadToken();
  }, [isSignedIn, getToken]);

  const {
    messages,
    isLoading,
    error,
    sendMessage,
    startNewChat,
    clearError,
  } = useChatStore();

  /* ── Entrance animation ─────────────────────────────────────────── */
  useEffect(() => {
    Animated.timing(headerFade, {
      toValue: 1,
      duration: 500,
      useNativeDriver: true,
    }).start();
  }, [headerFade]);

  /* ── Pulsing status indicator ───────────────────────────────────── */
  useEffect(() => {
    const pulse = Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 0.3,
          duration: 1000,
          useNativeDriver: true,
        }),
        Animated.timing(pulseAnim, {
          toValue: 1,
          duration: 1000,
          useNativeDriver: true,
        }),
      ])
    );
    pulse.start();
    return () => pulse.stop();
  }, [pulseAnim]);

  /* ── Keyboard tracking ──────────────────────────────────────────── */
  useEffect(() => {
    const showEvent =
      Platform.OS === "ios" ? "keyboardWillShow" : "keyboardDidShow";
    const hideEvent =
      Platform.OS === "ios" ? "keyboardWillHide" : "keyboardDidHide";

    const showSub = Keyboard.addListener(showEvent, () => {
      setIsKeyboardOpen(true);
      setTimeout(() => flatListRef.current?.scrollToEnd({ animated: true }), 100);
    });
    const hideSub = Keyboard.addListener(hideEvent, () => {
      setIsKeyboardOpen(false);
    });

    return () => {
      showSub.remove();
      hideSub.remove();
    };
  }, []);

  /* ── Auto-scroll on new messages ────────────────────────────────── */
  useEffect(() => {
    if (messages.length > 0) {
      setTimeout(() => flatListRef.current?.scrollToEnd({ animated: true }), 120);
    }
  }, [messages.length, isLoading]);

  /* ── Handlers ───────────────────────────────────────────────────── */
  const handleSend = useCallback(
    async (textToSend?: string) => {
      const text = (textToSend ?? inputText).trim();
      if (!text || isLoading) return;

      if (!isSignedIn) {
        router.push("/(auth)/sign-in" as any);
        return;
      }

      try {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
      } catch (_) {}

      setInputText("");
      const token = await getToken();
      if (!token) {
        router.push("/(auth)/sign-in" as any);
        return;
      }
      await sendMessage(token, text);
    },
    [inputText, isLoading, isSignedIn, getToken, sendMessage, router]
  );

  const handleNewChat = useCallback(() => {
    try {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(
        () => {}
      );
    } catch (_) {}
    Keyboard.dismiss();
    startNewChat();
  }, [startNewChat]);

  /* ── Gate: Not signed in ────────────────────────────────────────── */
  if (isLoaded && !isSignedIn) {
    return (
      <View style={[s.root, { paddingTop: insets.top }]}>
        <View style={s.gateContainer}>
          <View style={s.gateLogoWrap}>
            <View style={s.gateLogo}>
              <Image
                source={require("@/assets/images/shoehub.png")}
                style={s.gateLogoImg}
                resizeMode="contain"
              />
            </View>
            <View style={s.gateBadge}>
              <Text style={s.gateBadgeText}>AI</Text>
            </View>
          </View>
          <Text style={s.gateTitle}>ShoeHub AI</Text>
          <Text style={s.gateSubtitle}>
            Sign in to unlock personalized sneaker recommendations, real-time
            stock lookups, and delivery tracking.
          </Text>
          <TouchableOpacity
            activeOpacity={0.85}
            onPress={() => router.push("/(auth)/sign-in" as any)}
            style={s.gateCta}
          >
            <Text style={s.gateCtaText}>Sign In to Continue</Text>
            <Ionicons name="arrow-forward" size={16} color="#fff" />
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  const charCount = inputText.length;
  const isOverLimit = charCount > MAX_CHARACTERS;
  const canSend = inputText.trim().length > 0 && !isLoading && !isOverLimit;

  /* ── Typing indicator (three dots) ──────────────────────────────── */
  const TypingIndicator = () => (
    <View style={s.typingRow}>
      <View style={s.typingBubble}>
        <View style={s.typingDots}>
          {[0, 1, 2].map((i) => (
            <TypingDot key={i} delay={i * 180} />
          ))}
        </View>
        <Text style={s.typingLabel}>Thinking...</Text>
      </View>
    </View>
  );

  return (
    <Animated.View
      style={[s.root, { paddingTop: insets.top, opacity: headerFade }]}
    >
      {/* ── Header ─────────────────────────────────────────────────── */}
      <View style={s.header}>
        <View style={s.headerLeft}>
          <View style={s.headerLogo}>
            <Image
              source={require("@/assets/images/shoehub.png")}
              style={s.headerLogoImg}
              resizeMode="contain"
            />
          </View>
          <View>
            <View style={s.headerTitleRow}>
              <Text style={s.headerTitle}>ShoeHub AI</Text>
              <View style={s.headerBadge}>
                <Text style={s.headerBadgeText}>PRO</Text>
              </View>
            </View>
            <View style={s.headerStatusRow}>
              <Animated.View
                style={[s.statusDot, { opacity: pulseAnim }]}
              />
              <Text style={s.headerStatus}>Online • Groq-powered</Text>
            </View>
          </View>
        </View>

        <View style={s.headerRight}>
          {/* Usage / Quota button */}
          <TouchableOpacity
            activeOpacity={0.75}
            onPress={() => setIsUsageOpen(true)}
            style={s.headerActionBtn}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          >
            <Ionicons name="sparkles-outline" size={17} color={ACCENT} />
          </TouchableOpacity>

          {/* History button */}
          <TouchableOpacity
            activeOpacity={0.75}
            onPress={() => setIsHistoryOpen(true)}
            style={s.headerActionBtn}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          >
            <Ionicons name="time-outline" size={18} color="#52525b" />
          </TouchableOpacity>

          {/* New Chat button */}
          {messages.length > 0 && (
            <TouchableOpacity
              activeOpacity={0.75}
              onPress={handleNewChat}
              style={[s.headerActionBtn, s.newChatBtn]}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            >
              <Ionicons name="add" size={18} color={ACCENT} />
            </TouchableOpacity>
          )}
        </View>
      </View>

      {/* ── Error banner ───────────────────────────────────────────── */}
      {error && (
        <View style={s.errorBanner}>
          <Ionicons name="alert-circle" size={15} color="#ef4444" />
          <Text style={s.errorText} numberOfLines={2}>
            {error}
          </Text>
          <TouchableOpacity
            onPress={clearError}
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
          >
            <Ionicons name="close" size={14} color="#ef4444" />
          </TouchableOpacity>
        </View>
      )}

      {/* ── Main Content ───────────────────────────────────────────── */}
      <KeyboardAvoidingView
        style={s.flex1}
        behavior={Platform.OS === "ios" ? "padding" : "padding"}
        keyboardVerticalOffset={Platform.OS === "ios" ? 0 : 0}
      >
        {messages.length === 0 ? (
          <ChatEmptyWelcome
            onSelectPrompt={(prompt) => handleSend(prompt)}
            disabled={isLoading}
          />
        ) : (
          <FlatList
            ref={flatListRef}
            data={messages}
            keyExtractor={(item) => item.id}
            contentContainerStyle={s.messageList}
            showsVerticalScrollIndicator={false}
            keyboardDismissMode="on-drag"
            keyboardShouldPersistTaps="handled"
            renderItem={({ item, index }) => (
              <ChatMessageBubble
                message={item}
                isLatestAssistant={
                  item.role === "assistant" && index === messages.length - 1
                }
                onSelectPrompt={(prompt) => handleSend(prompt)}
                disabled={isLoading}
              />
            )}
            ListFooterComponent={isLoading ? <TypingIndicator /> : null}
          />
        )}

        {/* ── Composer ──────────────────────────────────────────────── */}
        <View
          style={[
            s.composerWrap,
            {
              paddingBottom: isKeyboardOpen
                ? 8
                : Math.max(insets.bottom - 6, 10),
            },
          ]}
        >
          {charCount > 700 && (
            <Text
              style={[
                s.charCounter,
                isOverLimit && { color: "#ef4444", fontWeight: "700" },
              ]}
            >
              {charCount}/{MAX_CHARACTERS}
            </Text>
          )}

          <View style={s.composerRow}>
            <TextInput
              style={s.composerInput}
              placeholder="Ask about sneakers..."
              placeholderTextColor={TEXT_TERTIARY}
              multiline
              maxLength={MAX_CHARACTERS + 10}
              value={inputText}
              onChangeText={setInputText}
              returnKeyType="default"
              blurOnSubmit={false}
            />

            <TouchableOpacity
              activeOpacity={0.75}
              disabled={!canSend}
              onPress={() => handleSend()}
              style={[
                s.sendBtn,
                canSend ? s.sendBtnActive : s.sendBtnDisabled,
              ]}
            >
              {isLoading ? (
                <ActivityIndicator size="small" color="#fff" />
              ) : (
                <Ionicons
                  name="arrow-up"
                  size={18}
                  color={canSend ? "#fff" : TEXT_TERTIARY}
                />
              )}
            </TouchableOpacity>
          </View>
        </View>
      </KeyboardAvoidingView>

      {/* ── Chat History & Usage Modals ────────────────────────────── */}
      <ChatHistoryModal
        visible={isHistoryOpen}
        onClose={() => setIsHistoryOpen(false)}
        token={userToken}
      />
      <ChatUsageModal
        visible={isUsageOpen}
        onClose={() => setIsUsageOpen(false)}
        token={userToken}
      />
    </Animated.View>
  );
}

/* ─── Typing Dot with animation ─────────────────────────────────── */
const TypingDot = ({ delay }: { delay: number }) => {
  const anim = useRef(new Animated.Value(0.3)).current;

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(anim, {
          toValue: 1,
          duration: 400,
          delay,
          useNativeDriver: true,
        }),
        Animated.timing(anim, {
          toValue: 0.3,
          duration: 400,
          useNativeDriver: true,
        }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [anim, delay]);

  return (
    <Animated.View
      style={[
        {
          width: 6,
          height: 6,
          borderRadius: 3,
          backgroundColor: ACCENT,
          opacity: anim,
        },
      ]}
    />
  );
};

/* ─── Styles ────────────────────────────────────────────────────── */
const s = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: BG,
  },
  flex1: { flex: 1 },

  /* Gate */
  gateContainer: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 32,
  },
  gateLogoWrap: { position: "relative", marginBottom: 20 },
  gateLogo: {
    width: 72,
    height: 72,
    borderRadius: 22,
    backgroundColor: TEXT_PRIMARY,
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 12,
    elevation: 6,
  },
  gateLogoImg: { width: 48, height: 48 },
  gateBadge: {
    position: "absolute",
    bottom: -4,
    right: -6,
    backgroundColor: ACCENT,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: BG,
  },
  gateBadgeText: { fontSize: 9, fontWeight: "800", color: "#fff" },
  gateTitle: {
    fontSize: 24,
    fontWeight: "900",
    color: TEXT_PRIMARY,
    letterSpacing: -0.5,
  },
  gateSubtitle: {
    fontSize: 13,
    color: TEXT_SECONDARY,
    textAlign: "center",
    marginTop: 8,
    marginBottom: 28,
    lineHeight: 20,
    maxWidth: 280,
  },
  gateCta: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: TEXT_PRIMARY,
    paddingVertical: 14,
    paddingHorizontal: 32,
    borderRadius: 16,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
  },
  gateCtaText: { fontSize: 15, fontWeight: "700", color: "#fff" },

  /* Header */
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 18,
    paddingVertical: 12,
    backgroundColor: SURFACE,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: BORDER_SUBTLE,
  },
  headerLeft: { flexDirection: "row", alignItems: "center", gap: 12 },
  headerLogo: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: TEXT_PRIMARY,
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.06,
    shadowRadius: 4,
    elevation: 2,
  },
  headerLogoImg: { width: 24, height: 24 },
  headerTitleRow: { flexDirection: "row", alignItems: "center", gap: 6 },
  headerTitle: {
    fontSize: 16,
    fontWeight: "800",
    color: TEXT_PRIMARY,
    letterSpacing: -0.3,
  },
  headerBadge: {
    backgroundColor: ACCENT_LIGHT,
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 6,
  },
  headerBadgeText: {
    fontSize: 9,
    fontWeight: "800",
    color: ACCENT,
    letterSpacing: 1,
  },
  headerStatusRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    marginTop: 1,
  },
  statusDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: "#22c55e",
  },
  headerStatus: {
    fontSize: 11,
    fontWeight: "500",
    color: TEXT_TERTIARY,
  },
  headerRight: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  headerActionBtn: {
    width: 36,
    height: 36,
    borderRadius: 12,
    backgroundColor: "#f4f4f5",
    alignItems: "center",
    justifyContent: "center",
  },
  newChatBtn: {
    backgroundColor: ACCENT_LIGHT,
  },

  /* Error */
  errorBanner: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: "#fef2f2",
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: "#fecaca",
  },
  errorText: { flex: 1, fontSize: 12, fontWeight: "500", color: "#991b1b" },

  /* Messages */
  messageList: { paddingTop: 12, paddingBottom: 12 },

  /* Typing */
  typingRow: {
    paddingHorizontal: 18,
    paddingBottom: 8,
    flexDirection: "row",
    alignItems: "flex-start",
  },
  typingBubble: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    backgroundColor: SURFACE,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 18,
    borderTopLeftRadius: 4,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 4,
    elevation: 1,
  },
  typingDots: { flexDirection: "row", gap: 4 },
  typingLabel: { fontSize: 12, fontWeight: "500", color: TEXT_TERTIARY },

  /* Composer */
  composerWrap: {
    backgroundColor: SURFACE,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: BORDER_SUBTLE,
    paddingHorizontal: 14,
    paddingTop: 10,
  },
  charCounter: {
    fontSize: 10,
    fontWeight: "600",
    color: TEXT_TERTIARY,
    textAlign: "right",
    marginBottom: 4,
    paddingRight: 4,
  },
  composerRow: {
    flexDirection: "row",
    alignItems: "flex-end",
    gap: 8,
    backgroundColor: "#f4f4f5",
    borderRadius: 24,
    paddingHorizontal: 16,
    paddingVertical: 6,
  },
  composerInput: {
    flex: 1,
    fontSize: 15,
    color: TEXT_PRIMARY,
    paddingVertical: Platform.OS === "ios" ? 10 : 8,
    maxHeight: 110,
    minHeight: 36,
    lineHeight: 21,
  },
  sendBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 2,
  },
  sendBtnActive: {
    backgroundColor: ACCENT,
    shadowColor: ACCENT,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 6,
    elevation: 3,
  },
  sendBtnDisabled: {
    backgroundColor: "#e4e4e7",
  },
});
