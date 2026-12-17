import React, { useRef } from "react";
import {
  Animated,
  Image,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";

/* ─── Theme tokens ──────────────────────────────────────────────── */
const ACCENT = "#6366f1";
const ACCENT_LIGHT = "#eef2ff";
const TEXT_PRIMARY = "#18181b";
const TEXT_SECONDARY = "#71717a";
const TEXT_TERTIARY = "#a1a1aa";
const SURFACE = "#ffffff";

interface ChatEmptyWelcomeProps {
  onSelectPrompt: (prompt: string) => void;
  disabled?: boolean;
}

interface PromptItem {
  icon: keyof typeof Ionicons.glyphMap;
  accent: string;
  bg: string;
  label: string;
  prompt: string;
}

const QUICK_PROMPTS: PromptItem[] = [
  {
    icon: "flash",
    accent: "#ea580c",
    bg: "#fff7ed",
    label: "Running shoes under ₹5,000",
    prompt: "Show me high-rated running shoes under ₹5,000 currently in stock",
  },
  {
    icon: "trophy",
    accent: "#7c3aed",
    bg: "#f5f3ff",
    label: "Nike & Air Jordan drops",
    prompt: "Find the best Nike Air Jordan sneakers available in stock right now",
  },
  {
    icon: "pricetag",
    accent: "#059669",
    bg: "#ecfdf5",
    label: "Active deals & coupons",
    prompt: "What promo codes or bank discounts can I apply to save today?",
  },
  {
    icon: "cube",
    accent: "#2563eb",
    bg: "#eff6ff",
    label: "Track my latest order",
    prompt: "Where is my latest order and what is its current delivery status?",
  },
  {
    icon: "color-filter",
    accent: "#0284c7",
    bg: "#f0f9ff",
    label: "White high-tops in size 9",
    prompt: "Show me popular white casual sneakers in size 9",
  },
  {
    icon: "cart",
    accent: "#db2777",
    bg: "#fdf2f8",
    label: "Review my cart total",
    prompt: "Check what sneakers are currently in my cart and the final price",
  },
];

const STORE_POLICIES: PromptItem[] = [
  {
    icon: "return-down-back",
    accent: "#059669",
    bg: "#ecfdf5",
    label: "7-Day Return & Exchange Policy",
    prompt: "What is your return and exchange policy?",
  },
  {
    icon: "airplane",
    accent: "#0284c7",
    bg: "#f0f9ff",
    label: "Shipping Charges & Delivery Times",
    prompt: "What are your shipping charges and delivery times?",
  },
  {
    icon: "shield-checkmark",
    accent: "#6366f1",
    bg: "#eef2ff",
    label: "100% Authenticity Guarantee",
    prompt: "Are your shoes 100% original and authentic?",
  },
  {
    icon: "card",
    accent: "#d97706",
    bg: "#fffbeb",
    label: "Payment Methods & COD",
    prompt: "What payment methods do you accept?",
  },
];

const FEATURES = [
  { icon: "flash" as const, label: "Live Inventory" },
  { icon: "location" as const, label: "Order Tracking" },
  { icon: "chatbubble" as const, label: "Smart Chat" },
];

/* ─── Prompt Chip ───────────────────────────────────────────────── */
const PromptChip = ({
  item,
  onPress,
  disabled,
}: {
  item: PromptItem;
  onPress: () => void;
  disabled?: boolean;
}) => {
  const scale = useRef(new Animated.Value(1)).current;

  const pressIn = () =>
    Animated.spring(scale, {
      toValue: 0.97,
      useNativeDriver: true,
      speed: 50,
    }).start();
  const pressOut = () =>
    Animated.spring(scale, {
      toValue: 1,
      useNativeDriver: true,
      speed: 50,
    }).start();

  return (
    <Animated.View style={{ transform: [{ scale }] }}>
      <TouchableOpacity
        activeOpacity={0.85}
        disabled={disabled}
        onPressIn={pressIn}
        onPressOut={pressOut}
        onPress={onPress}
        style={s.promptChip}
      >
        <View style={[s.promptIcon, { backgroundColor: item.bg }]}>
          <Ionicons name={item.icon} size={16} color={item.accent} />
        </View>
        <Text style={s.promptLabel} numberOfLines={1}>
          {item.label}
        </Text>
        <Ionicons name="chevron-forward" size={14} color={TEXT_TERTIARY} />
      </TouchableOpacity>
    </Animated.View>
  );
};

/* ─── Main Component ────────────────────────────────────────────── */
export const ChatEmptyWelcome = ({
  onSelectPrompt,
  disabled,
}: ChatEmptyWelcomeProps) => {
  return (
    <ScrollView
      showsVerticalScrollIndicator={false}
      contentContainerStyle={s.scroll}
    >
      {/* Hero */}
      <View style={s.hero}>
        <View style={s.logoWrap}>
          <View style={s.logo}>
            <Image
              source={require("@/assets/images/shoehub.png")}
              style={s.logoImg}
              resizeMode="contain"
            />
          </View>
          <View style={s.aiBadge}>
            <Ionicons name="sparkles" size={10} color="#fff" />
            <Text style={s.aiBadgeText}>AI</Text>
          </View>
        </View>

        <Text style={s.heroTitle}>ShoeHub AI</Text>
        <Text style={s.heroSubtitle}>Your personal sneaker concierge</Text>

        {/* Feature pills */}
        <View style={s.featuresRow}>
          {FEATURES.map((f, i) => (
            <View key={i} style={s.featurePill}>
              <Ionicons name={f.icon} size={12} color={ACCENT} />
              <Text style={s.featureLabel}>{f.label}</Text>
            </View>
          ))}
        </View>
      </View>

      {/* Store Policies & FAQs (Instant answers) */}
      <Text style={s.sectionLabel}>Store Policies & FAQ (Instant)</Text>
      <View style={s.promptsList}>
        {STORE_POLICIES.map((item, i) => (
          <PromptChip
            key={`policy_${i}`}
            item={item}
            disabled={disabled}
            onPress={() => onSelectPrompt(item.prompt)}
          />
        ))}
      </View>

      {/* Shopping Prompts */}
      <Text style={[s.sectionLabel, { marginTop: 22 }]}>Sneakers & Shopping</Text>
      <View style={s.promptsList}>
        {QUICK_PROMPTS.map((item, i) => (
          <PromptChip
            key={`shop_${i}`}
            item={item}
            disabled={disabled}
            onPress={() => onSelectPrompt(item.prompt)}
          />
        ))}
      </View>
    </ScrollView>
  );
};

/* ─── Styles ────────────────────────────────────────────────────── */
const s = StyleSheet.create({
  scroll: {
    paddingHorizontal: 20,
    paddingTop: 28,
    paddingBottom: 40,
  },

  /* Hero */
  hero: { alignItems: "center", marginBottom: 28 },
  logoWrap: { position: "relative", marginBottom: 16 },
  logo: {
    width: 68,
    height: 68,
    borderRadius: 20,
    backgroundColor: TEXT_PRIMARY,
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 12,
    elevation: 6,
  },
  logoImg: { width: 44, height: 44 },
  aiBadge: {
    position: "absolute",
    bottom: -4,
    right: -8,
    flexDirection: "row",
    alignItems: "center",
    gap: 3,
    backgroundColor: ACCENT,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: "#f5f6f8",
  },
  aiBadgeText: { fontSize: 9, fontWeight: "800", color: "#fff" },

  heroTitle: {
    fontSize: 26,
    fontWeight: "900",
    color: TEXT_PRIMARY,
    letterSpacing: -0.6,
  },
  heroSubtitle: {
    fontSize: 14,
    fontWeight: "500",
    color: TEXT_SECONDARY,
    marginTop: 4,
  },

  featuresRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginTop: 16,
    flexWrap: "wrap",
    justifyContent: "center",
  },
  featurePill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    backgroundColor: ACCENT_LIGHT,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 10,
  },
  featureLabel: {
    fontSize: 11,
    fontWeight: "600",
    color: ACCENT,
  },

  /* Section */
  sectionLabel: {
    fontSize: 13,
    fontWeight: "700",
    color: TEXT_TERTIARY,
    letterSpacing: 0.5,
    textTransform: "uppercase",
    marginBottom: 12,
    paddingLeft: 2,
  },

  /* Prompts */
  promptsList: { gap: 8 },
  promptChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    backgroundColor: SURFACE,
    paddingHorizontal: 14,
    paddingVertical: 14,
    borderRadius: 16,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 4,
    elevation: 1,
  },
  promptIcon: {
    width: 36,
    height: 36,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
  },
  promptLabel: {
    flex: 1,
    fontSize: 14,
    fontWeight: "600",
    color: TEXT_PRIMARY,
    letterSpacing: -0.1,
  },
});
