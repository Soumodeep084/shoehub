import React, { useEffect } from "react";
import {
  ActivityIndicator,
  Modal,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useChatStore } from "@/store/chatStore";

interface ChatUsageModalProps {
  visible: boolean;
  onClose: () => void;
  token: string | null;
}

export const ChatUsageModal = ({
  visible,
  onClose,
  token,
}: ChatUsageModalProps) => {
  const insets = useSafeAreaInsets();
  const { usage, isUsageLoading, fetchUsage } = useChatStore();

  useEffect(() => {
    if (visible && token) {
      fetchUsage(token);
    }
  }, [visible, token, fetchUsage]);

  const used = usage?.requestsUsed ?? 0;
  const limit = usage?.requestsLimit ?? 100;
  const remaining = Math.max(limit - used, 0);
  const percentage = Math.min(Math.round((used / limit) * 100), 100);

  const getBarColor = () => {
    if (percentage > 85) return "#ef4444";
    if (percentage > 65) return "#f59e0b";
    return "#6366f1";
  };

  return (
    <Modal
      visible={visible}
      animationType="fade"
      transparent
      onRequestClose={onClose}
    >
      <View style={s.overlay}>
        <TouchableOpacity
          style={s.backdrop}
          activeOpacity={1}
          onPress={onClose}
        />
        <View style={[s.card, { paddingBottom: Math.max(insets.bottom, 20) }]}>
          {/* Header */}
          <View style={s.header}>
            <View style={s.headerTitleRow}>
              <View style={s.iconBadge}>
                <Ionicons name="sparkles" size={16} color="#6366f1" />
              </View>
              <View>
                <Text style={s.title}>AI Quota & Usage</Text>
                <Text style={s.subtitle}>Daily Groq Intelligence allowance</Text>
              </View>
            </View>
            <TouchableOpacity onPress={onClose} style={s.closeBtn}>
              <Ionicons name="close" size={20} color="#71717a" />
            </TouchableOpacity>
          </View>

          {isUsageLoading && !usage ? (
            <View style={s.loadingBox}>
              <ActivityIndicator size="small" color="#6366f1" />
              <Text style={s.loadingText}>Fetching usage statistics...</Text>
            </View>
          ) : (
            <View style={s.content}>
              {/* Main Gauge Box */}
              <View style={s.gaugeBox}>
                <View style={s.gaugeTopRow}>
                  <Text style={s.gaugeLabel}>Messages Today</Text>
                  <Text style={s.gaugeValue}>
                    <Text style={s.gaugeUsed}>{used}</Text>
                    <Text style={s.gaugeLimit}> / {limit}</Text>
                  </Text>
                </View>

                {/* Progress bar */}
                <View style={s.barTrack}>
                  <View
                    style={[
                      s.barFill,
                      {
                        width: `${Math.max(percentage, 3)}%`,
                        backgroundColor: getBarColor(),
                      },
                    ]}
                  />
                </View>

                <View style={s.gaugeBottomRow}>
                  <Text style={s.remainingText}>
                    ✨ {remaining} questions remaining today
                  </Text>
                  <Text style={s.percentText}>{percentage}%</Text>
                </View>
              </View>

              {/* Informational Cards */}
              <View style={s.infoCard}>
                <Ionicons name="time-outline" size={18} color="#6366f1" />
                <View style={s.infoTextWrap}>
                  <Text style={s.infoTitle}>Automatic Daily Reset</Text>
                  <Text style={s.infoBody}>
                    Your 100 message limit resets every midnight at 12:00 AM IST.
                  </Text>
                </View>
              </View>

              <View style={s.infoCard}>
                <Ionicons name="shield-checkmark-outline" size={18} color="#10b981" />
                <View style={s.infoTextWrap}>
                  <Text style={s.infoTitle}>Unlimited Policy FAQs</Text>
                  <Text style={s.infoBody}>
                    Questions regarding returns, shipping, sizing, and authenticity consume **0 quota**.
                  </Text>
                </View>
              </View>

              {usage && usage.totalTokens > 0 && (
                <View style={s.tokenStatsRow}>
                  <Text style={s.tokenStatsLabel}>Tokens Exchanged Today:</Text>
                  <Text style={s.tokenStatsValue}>
                    {usage.totalTokens.toLocaleString()} tokens
                  </Text>
                </View>
              )}

              {/* Close Button */}
              <TouchableOpacity
                activeOpacity={0.85}
                onPress={onClose}
                style={s.confirmBtn}
              >
                <Text style={s.confirmBtnText}>Got it</Text>
              </TouchableOpacity>
            </View>
          )}
        </View>
      </View>
    </Modal>
  );
};

const s = StyleSheet.create({
  overlay: {
    flex: 1,
    justifyContent: "flex-end",
    backgroundColor: "rgba(0,0,0,0.4)",
  },
  backdrop: {
    flex: 1,
  },
  card: {
    backgroundColor: "#ffffff",
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    paddingTop: 20,
    paddingHorizontal: 22,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.1,
    shadowRadius: 12,
    elevation: 8,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 16,
    paddingBottom: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: "rgba(228,228,231,0.8)",
  },
  headerTitleRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  iconBadge: {
    width: 36,
    height: 36,
    borderRadius: 12,
    backgroundColor: "#eef2ff",
    alignItems: "center",
    justifyContent: "center",
  },
  title: {
    fontSize: 17,
    fontWeight: "800",
    color: "#18181b",
    letterSpacing: -0.3,
  },
  subtitle: {
    fontSize: 12,
    color: "#71717a",
  },
  closeBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: "#f4f4f5",
    alignItems: "center",
    justifyContent: "center",
  },
  loadingBox: {
    paddingVertical: 36,
    alignItems: "center",
    gap: 8,
  },
  loadingText: {
    fontSize: 13,
    color: "#71717a",
  },
  content: {
    gap: 12,
  },
  gaugeBox: {
    backgroundColor: "#f9fafb",
    borderRadius: 20,
    padding: 16,
    borderWidth: 1,
    borderColor: "rgba(228,228,231,0.8)",
  },
  gaugeTopRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 10,
  },
  gaugeLabel: {
    fontSize: 13,
    fontWeight: "600",
    color: "#71717a",
  },
  gaugeValue: {
    flexDirection: "row",
    alignItems: "baseline",
  },
  gaugeUsed: {
    fontSize: 20,
    fontWeight: "900",
    color: "#18181b",
  },
  gaugeLimit: {
    fontSize: 14,
    fontWeight: "600",
    color: "#a1a1aa",
  },
  barTrack: {
    height: 8,
    backgroundColor: "#e4e4e7",
    borderRadius: 4,
    overflow: "hidden",
    marginBottom: 8,
  },
  barFill: {
    height: "100%",
    borderRadius: 4,
  },
  gaugeBottomRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  remainingText: {
    fontSize: 12,
    fontWeight: "600",
    color: "#4f46e5",
  },
  percentText: {
    fontSize: 11,
    fontWeight: "700",
    color: "#71717a",
  },
  infoCard: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 10,
    backgroundColor: "#fafafa",
    padding: 12,
    borderRadius: 14,
  },
  infoTextWrap: {
    flex: 1,
  },
  infoTitle: {
    fontSize: 13,
    fontWeight: "700",
    color: "#18181b",
    marginBottom: 2,
  },
  infoBody: {
    fontSize: 12,
    color: "#71717a",
    lineHeight: 16,
  },
  tokenStatsRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 4,
    paddingTop: 4,
  },
  tokenStatsLabel: {
    fontSize: 11,
    color: "#a1a1aa",
    fontWeight: "500",
  },
  tokenStatsValue: {
    fontSize: 11,
    color: "#71717a",
    fontWeight: "700",
  },
  confirmBtn: {
    backgroundColor: "#18181b",
    paddingVertical: 14,
    borderRadius: 16,
    alignItems: "center",
    marginTop: 6,
  },
  confirmBtnText: {
    fontSize: 14,
    fontWeight: "700",
    color: "#ffffff",
  },
});
