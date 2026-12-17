import React, { useRef, useState } from "react";
import {
  Animated,
  FlatList,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { Image } from "expo-image";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { formatPrice } from "@/utils/price.utils";
import { ENV } from "@/config/env";
import type { ChatProductCard } from "@/store/chatStore";

/* ─── Theme tokens ──────────────────────────────────────────────── */
const ACCENT = "#6366f1";
const TEXT_PRIMARY = "#18181b";
const TEXT_SECONDARY = "#71717a";
const TEXT_TERTIARY = "#a1a1aa";
const SURFACE = "#ffffff";
const CARD_W = 230;

const BACKEND_URL = ENV.API_URL;
const FALLBACK_IMAGE =
  "https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=600&auto=format&fit=crop&q=80";

function resolveImageUrl(url?: string): string {
  if (!url || typeof url !== "string" || url.trim() === "") return FALLBACK_IMAGE;
  const trimmed = url.trim();
  if (trimmed.startsWith("http://") || trimmed.startsWith("https://"))
    return trimmed;
  return `${BACKEND_URL}${trimmed.startsWith("/") ? "" : "/"}${trimmed}`;
}

/* ─── Product Card ──────────────────────────────────────────────── */
const ProductItemCard = ({ item }: { item: ChatProductCard }) => {
  const router = useRouter();
  const scale = useRef(new Animated.Value(1)).current;
  const [imageError, setImageError] = useState(false);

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

  const handlePress = () =>
    router.push({
      pathname: "/product/[id]",
      params: { id: item.id, from: "ai-assistant" },
    });

  const imageUri = imageError ? FALLBACK_IMAGE : resolveImageUrl(item.imageUrl);

  return (
    <Animated.View style={{ transform: [{ scale }] }}>
      <TouchableOpacity
        activeOpacity={0.92}
        onPressIn={pressIn}
        onPressOut={pressOut}
        onPress={handlePress}
        style={s.card}
      >
        {/* Image area */}
        <View style={s.imgWrap}>
          <Image
            source={{ uri: imageUri }}
            style={s.img}
            contentFit="contain"
            transition={200}
            onError={() => setImageError(true)}
          />

          {/* Discount pill */}
          {item.discountPercent > 0 && (
            <View style={s.discountPill}>
              <Text style={s.discountText}>
                -{Math.round(item.discountPercent)}%
              </Text>
            </View>
          )}

          {/* Stock */}
          <View
            style={[
              s.stockPill,
              item.inStock ? s.stockIn : s.stockOut,
            ]}
          >
            <View
              style={[
                s.stockDot,
                { backgroundColor: item.inStock ? "#22c55e" : "#a1a1aa" },
              ]}
            />
            <Text
              style={[
                s.stockLabel,
                { color: item.inStock ? "#15803d" : "#71717a" },
              ]}
            >
              {item.inStock ? "In Stock" : "Sold Out"}
            </Text>
          </View>
        </View>

        {/* Details */}
        <View style={s.details}>
          <Text style={s.brand}>{item.brand}</Text>
          <Text style={s.name} numberOfLines={2}>
            {item.name}
          </Text>

          {/* Sizes */}
          {item.availableSizes && item.availableSizes.length > 0 && (
            <View style={s.sizesRow}>
              {item.availableSizes.slice(0, 4).map((sz, i) => (
                <View key={`sz_${i}`} style={s.sizeChip}>
                  <Text style={s.sizeText}>{sz}</Text>
                </View>
              ))}
              {item.availableSizes.length > 4 && (
                <Text style={s.sizeMore}>
                  +{item.availableSizes.length - 4}
                </Text>
              )}
            </View>
          )}

          {/* Price + rating */}
          <View style={s.priceRow}>
            <View style={s.priceGroup}>
              <Text style={s.price}>{formatPrice(item.salePrice)}</Text>
              {item.basePrice > item.salePrice && (
                <Text style={s.priceOld}>{formatPrice(item.basePrice)}</Text>
              )}
            </View>

            {item.rating > 0 && (
              <View style={s.ratingChip}>
                <Ionicons name="star" size={10} color="#f59e0b" />
                <Text style={s.ratingText}>{item.rating.toFixed(1)}</Text>
              </View>
            )}
          </View>

          {/* CTA */}
          <TouchableOpacity
            activeOpacity={0.85}
            onPress={handlePress}
            style={s.cta}
          >
            <Text style={s.ctaText}>View Details</Text>
            <Ionicons name="arrow-forward" size={12} color="#fff" />
          </TouchableOpacity>
        </View>
      </TouchableOpacity>
    </Animated.View>
  );
};

/* ─── Carousel ──────────────────────────────────────────────────── */
interface ChatProductCarouselProps {
  products: ChatProductCard[];
}

export const ChatProductCarousel = ({ products }: ChatProductCarouselProps) => {
  if (!products || products.length === 0) return null;

  return (
    <View style={s.carousel}>
      <View style={s.carouselHeader}>
        <Ionicons name="sparkles" size={13} color={ACCENT} />
        <Text style={s.carouselTitle}>
          Recommended ({products.length})
        </Text>
      </View>
      <FlatList
        horizontal
        showsHorizontalScrollIndicator={false}
        data={products}
        keyExtractor={(item) => item.id}
        contentContainerStyle={{ paddingRight: 18, gap: 12 }}
        renderItem={({ item }) => <ProductItemCard item={item} />}
      />
    </View>
  );
};

/* ─── Styles ────────────────────────────────────────────────────── */
const s = StyleSheet.create({
  carousel: { marginVertical: 8 },
  carouselHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginBottom: 10,
    paddingLeft: 2,
  },
  carouselTitle: {
    fontSize: 12,
    fontWeight: "700",
    color: TEXT_SECONDARY,
    letterSpacing: 0.3,
  },

  card: {
    width: CARD_W,
    backgroundColor: SURFACE,
    borderRadius: 20,
    overflow: "hidden",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 3,
  },
  imgWrap: {
    height: 140,
    backgroundColor: "#fafafa",
    alignItems: "center",
    justifyContent: "center",
    padding: 12,
    position: "relative",
  },
  img: { width: "100%", height: "100%" },
  discountPill: {
    position: "absolute",
    top: 10,
    left: 10,
    backgroundColor: "#ef4444",
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
  },
  discountText: { fontSize: 10, fontWeight: "800", color: "#fff" },
  stockPill: {
    position: "absolute",
    top: 10,
    right: 10,
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: 8,
  },
  stockIn: { backgroundColor: "#f0fdf4" },
  stockOut: { backgroundColor: "#f4f4f5" },
  stockDot: { width: 5, height: 5, borderRadius: 2.5 },
  stockLabel: { fontSize: 9, fontWeight: "700", letterSpacing: 0.3 },

  details: { padding: 14, paddingTop: 12 },
  brand: {
    fontSize: 10,
    fontWeight: "800",
    color: ACCENT,
    letterSpacing: 1,
    textTransform: "uppercase",
    marginBottom: 2,
  },
  name: {
    fontSize: 14,
    fontWeight: "700",
    color: TEXT_PRIMARY,
    lineHeight: 19,
    marginBottom: 6,
    letterSpacing: -0.2,
  },
  sizesRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    marginBottom: 8,
    flexWrap: "wrap",
  },
  sizeChip: {
    backgroundColor: "#f4f4f5",
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 5,
  },
  sizeText: { fontSize: 10, fontWeight: "600", color: TEXT_SECONDARY },
  sizeMore: { fontSize: 10, fontWeight: "600", color: TEXT_TERTIARY },

  priceRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 10,
  },
  priceGroup: { flexDirection: "row", alignItems: "baseline", gap: 6 },
  price: {
    fontSize: 17,
    fontWeight: "900",
    color: TEXT_PRIMARY,
    letterSpacing: -0.3,
  },
  priceOld: {
    fontSize: 12,
    fontWeight: "500",
    color: TEXT_TERTIARY,
    textDecorationLine: "line-through",
  },
  ratingChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 3,
    backgroundColor: "#fffbeb",
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
  },
  ratingText: { fontSize: 11, fontWeight: "700", color: "#92400e" },

  cta: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    backgroundColor: TEXT_PRIMARY,
    paddingVertical: 10,
    borderRadius: 12,
  },
  ctaText: { fontSize: 12, fontWeight: "700", color: "#fff", letterSpacing: 0.2 },
});
