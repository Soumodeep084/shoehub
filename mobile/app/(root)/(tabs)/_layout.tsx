import { useUserStore } from "@/store/userStore";
import { useCartStore } from "@/store/cartStore";
import { useWishlistStore } from "@/store/wishlistStore";
import { Ionicons } from "@expo/vector-icons";
import { Tabs } from "expo-router";
import { NativeTabs } from "expo-router/unstable-native-tabs";
import { Platform } from "react-native";

function AndroidTabs() {
  const cartItemsCount = useCartStore((state) => state.getCartCount());
  const wishlistItemsCount = useWishlistStore(
    (state) => state.getWishlistCount()
  );

  const role = useUserStore((state) => state.role);
  const isDeliveryAgent = role === "DELIVERY_AGENT";

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarHideOnKeyboard: true,
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: "Home",
          tabBarIcon: ({ color, size }) => (
            <Ionicons name="home" color={color} size={size} />
          ),
        }}
      />

      <Tabs.Screen
        name="search"
        options={{
          title: "Search",
          tabBarIcon: ({ color, size }) => (
            <Ionicons name="search" color={color} size={size} />
          ),
        }}
      />

      <Tabs.Screen
        name="wishlist"
        options={{
          title: "WishList",
          tabBarBadge:
            wishlistItemsCount > 0 ? wishlistItemsCount : undefined,
          tabBarBadgeStyle: {
            backgroundColor: "red",
            color: "white",
            fontSize: 11,
            minWidth: 16,
            height: 16,
            fontWeight: "bold",
            paddingHorizontal: 4,
            lineHeight: 16,
          },
          tabBarIcon: ({ color, size }) => (
            <Ionicons name="heart" color={color} size={size} />
          ),
        }}
      />

      <Tabs.Screen
        name="cart"
        options={{
          title: "Cart",
          tabBarBadge: cartItemsCount > 0 ? cartItemsCount : undefined,
          tabBarBadgeStyle: {
            backgroundColor: "red",
            color: "white",
            fontSize: 11,
            minWidth: 16,
            height: 16,
            fontWeight: "bold",
            paddingHorizontal: 4,
            lineHeight: 16,
          },
          tabBarIcon: ({ color, size }) => (
            <Ionicons name="cart" color={color} size={size} />
          ),
        }}
      />

      <Tabs.Screen
        name="deliveries"
        options={{
          title: "Deliveries",
          href: isDeliveryAgent ? undefined : null,
          tabBarIcon: ({ color, size }) => (
            <Ionicons name="bicycle" color={color} size={size} />
          ),
        }}
      />

      <Tabs.Screen
        name="profile"
        options={{
          title: "Profile",
          tabBarIcon: ({ color, size }) => (
            <Ionicons name="person" color={color} size={size} />
          ),
        }}
      />

      {/* AI Agent */}
      <Tabs.Screen
        name="ai-agent"
        options={{
          title: "AI",
          tabBarIcon: ({ color, size }) => (
            <Ionicons name="sparkles" color={color} size={size} />
          ),
        }}
      />
    </Tabs>
  );
}

function IOSTabs() {
  const cartItemsCount = useCartStore((state) => state.getCartCount());
  const wishlistItemsCount = useWishlistStore(
    (state) => state.getWishlistCount()
  );

  const role = useUserStore((state) => state.role);
  const isDeliveryAgent = role === "DELIVERY_AGENT";

  return (
    <NativeTabs>
      <NativeTabs.Trigger name="index">
        <NativeTabs.Trigger.Icon sf="house.fill" />
        <NativeTabs.Trigger.Label>Home</NativeTabs.Trigger.Label>
      </NativeTabs.Trigger>

      <NativeTabs.Trigger name="search">
        <NativeTabs.Trigger.Icon sf="magnifyingglass" />
        <NativeTabs.Trigger.Label>Search</NativeTabs.Trigger.Label>
      </NativeTabs.Trigger>

      <NativeTabs.Trigger name="wishlist">
        <NativeTabs.Trigger.Badge>
          {wishlistItemsCount > 0 ? String(wishlistItemsCount) : undefined}
        </NativeTabs.Trigger.Badge>
        <NativeTabs.Trigger.Icon sf="heart.fill" />
        <NativeTabs.Trigger.Label>WishList</NativeTabs.Trigger.Label>
      </NativeTabs.Trigger>

      <NativeTabs.Trigger name="cart">
        <NativeTabs.Trigger.Badge>
          {cartItemsCount > 0 ? String(cartItemsCount) : undefined}
        </NativeTabs.Trigger.Badge>
        <NativeTabs.Trigger.Icon sf="bag.fill" />
        <NativeTabs.Trigger.Label>Cart</NativeTabs.Trigger.Label>
      </NativeTabs.Trigger>

      {isDeliveryAgent && (
        <NativeTabs.Trigger name="deliveries">
          <NativeTabs.Trigger.Icon sf="bicycle" />
          <NativeTabs.Trigger.Label>Deliveries</NativeTabs.Trigger.Label>
        </NativeTabs.Trigger>
      )}

      <NativeTabs.Trigger name="profile">
        <NativeTabs.Trigger.Icon sf="person.fill" />
        <NativeTabs.Trigger.Label>Profile</NativeTabs.Trigger.Label>
      </NativeTabs.Trigger>

      {/* AI Agent */}
      <NativeTabs.Trigger name="ai-agent">
        <NativeTabs.Trigger.Icon sf="sparkles" />
        <NativeTabs.Trigger.Label>AI</NativeTabs.Trigger.Label>
      </NativeTabs.Trigger>
    </NativeTabs>
  );
}

export default function TabsLayout() {
  return Platform.OS === "android" ? <AndroidTabs /> : <IOSTabs />;
}