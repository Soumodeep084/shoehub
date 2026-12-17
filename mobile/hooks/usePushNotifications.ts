import { useEffect, useRef } from "react";
import { AppState, AppStateStatus } from "react-native";
import { useAuth } from "@clerk/expo";
import { useNotificationStore } from "@/store/notificationStore";

export function usePushNotifications() {
  const { getToken, isSignedIn } = useAuth();
  const fetchNotifications = useNotificationStore((state) => state.fetchNotifications);
  const fetchUnreadCount = useNotificationStore((state) => state.fetchUnreadCount);

  // Keep latest function references in refs to avoid restarting timers
  const getTokenRef = useRef(getToken);
  const fetchNotificationsRef = useRef(fetchNotifications);
  const fetchUnreadCountRef = useRef(fetchUnreadCount);

  useEffect(() => {
    getTokenRef.current = getToken;
    fetchNotificationsRef.current = fetchNotifications;
    fetchUnreadCountRef.current = fetchUnreadCount;
  }, [getToken, fetchNotifications, fetchUnreadCount]);

  useEffect(() => {
    if (!isSignedIn) return;

    let isMounted = true;

    async function syncInAppNotifications() {
      try {
        const token = await getTokenRef.current();
        if (!token || !isMounted) return;

        await Promise.allSettled([
          fetchNotificationsRef.current(token),
          fetchUnreadCountRef.current(token),
        ]);
      } catch (err) {
        // Silently handle transient network issues without crashing UI
        console.warn("[InAppNotifications] sync error:", err);
      }
    }

    // 1. Initial sync on sign-in
    syncInAppNotifications();

    // 2. Sync whenever app returns to foreground (re-opened)
    const handleAppStateChange = (nextAppState: AppStateStatus) => {
      if (nextAppState === "active") {
        syncInAppNotifications();
      }
    };
    const subscription = AppState.addEventListener("change", handleAppStateChange);

    // 3. Periodic polling every 5 mins while active so the bell icon updates live
    const interval = setInterval(() => {
      if (AppState.currentState === "active") {
        syncInAppNotifications();
      }
    }, 300000);

    return () => {
      isMounted = false;
      subscription.remove();
      clearInterval(interval);
    };
  }, [isSignedIn]);
}

// Export alias for clarity
export const useInAppNotifications = usePushNotifications;
