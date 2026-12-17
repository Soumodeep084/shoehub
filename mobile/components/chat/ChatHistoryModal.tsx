import React, { useEffect } from "react";
import {
  ActivityIndicator,
  FlatList,
  Modal,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useChatStore, ChatConversationSummary } from "@/store/chatStore";

interface ChatHistoryModalProps {
  visible: boolean;
  onClose: () => void;
  token: string | null;
}

export const ChatHistoryModal = ({
  visible,
  onClose,
  token,
}: ChatHistoryModalProps) => {
  const insets = useSafeAreaInsets();
  const {
    conversations,
    isConversationsLoading,
    conversationId: activeConversationId,
    fetchConversations,
    loadConversation,
    deleteConversation,
    startNewChat,
  } = useChatStore();

  useEffect(() => {
    if (visible && token) {
      fetchConversations(token);
    }
  }, [visible, token, fetchConversations]);

  const handleSelectConversation = async (item: ChatConversationSummary) => {
    if (!token) return;
    if (item.id === activeConversationId) {
      onClose();
      return;
    }
    await loadConversation(token, item.id);
    onClose();
  };

  const handleStartNew = () => {
    startNewChat();
    onClose();
  };

  const handleDelete = (id: string) => {
    if (!token) return;
    deleteConversation(token, id);
  };

  const formatDate = (dateStr: string) => {
    try {
      const d = new Date(dateStr);
      const now = new Date();
      const diffMs = now.getTime() - d.getTime();
      const diffHours = diffMs / (1000 * 60 * 60);

      if (diffHours < 24 && d.getDate() === now.getDate()) {
        return d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
      }
      return d.toLocaleDateString("en-IN", { month: "short", day: "numeric" });
    } catch {
      return "";
    }
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent
      onRequestClose={onClose}
    >
      <View style={s.overlay}>
        <TouchableOpacity
          style={s.backdrop}
          activeOpacity={1}
          onPress={onClose}
        />
        <View style={[s.sheet, { paddingBottom: Math.max(insets.bottom, 16) }]}>
          {/* Header */}
          <View style={s.header}>
            <View>
              <Text style={s.title}>Chat History</Text>
              <Text style={s.subtitle}>Resume previous sneaker consultations</Text>
            </View>
            <TouchableOpacity onPress={onClose} style={s.closeBtn}>
              <Ionicons name="close" size={20} color="#71717a" />
            </TouchableOpacity>
          </View>

          {/* New Chat Action */}
          <TouchableOpacity
            activeOpacity={0.85}
            onPress={handleStartNew}
            style={s.newChatRow}
          >
            <View style={s.newChatIcon}>
              <Ionicons name="add" size={18} color="#ffffff" />
            </View>
            <Text style={s.newChatText}>Start a New Chat</Text>
          </TouchableOpacity>

          {/* List */}
          {isConversationsLoading && conversations.length === 0 ? (
            <View style={s.loadingBox}>
              <ActivityIndicator size="small" color="#6366f1" />
              <Text style={s.loadingText}>Loading conversations...</Text>
            </View>
          ) : conversations.length === 0 ? (
            <View style={s.emptyBox}>
              <Ionicons name="chatbubbles-outline" size={38} color="#a1a1aa" />
              <Text style={s.emptyTitle}>No past conversations</Text>
              <Text style={s.emptySubtitle}>
                Your chat threads will automatically be saved here so you can continue anytime.
              </Text>
            </View>
          ) : (
            <FlatList
              data={conversations}
              keyExtractor={(item) => item.id}
              showsVerticalScrollIndicator={false}
              contentContainerStyle={s.listContent}
              renderItem={({ item }) => {
                const isActive = item.id === activeConversationId;
                return (
                  <TouchableOpacity
                    activeOpacity={0.8}
                    onPress={() => handleSelectConversation(item)}
                    style={[s.itemCard, isActive && s.itemCardActive]}
                  >
                    <View style={s.itemMain}>
                      <View style={s.itemTopRow}>
                        <Text
                          style={[s.itemTitle, isActive && s.itemTitleActive]}
                          numberOfLines={1}
                        >
                          {item.title}
                        </Text>
                        <Text style={s.itemDate}>{formatDate(item.updatedAt)}</Text>
                      </View>

                      {item.lastMessage ? (
                        <Text style={s.itemSnippet} numberOfLines={1}>
                          {item.lastMessage}
                        </Text>
                      ) : null}

                      {isActive && (
                        <View style={s.activeBadge}>
                          <Text style={s.activeBadgeText}>Current Session</Text>
                        </View>
                      )}
                    </View>

                    <TouchableOpacity
                      onPress={() => handleDelete(item.id)}
                      hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                      style={s.deleteBtn}
                    >
                      <Ionicons name="trash-outline" size={16} color="#a1a1aa" />
                    </TouchableOpacity>
                  </TouchableOpacity>
                );
              }}
            />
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
  sheet: {
    backgroundColor: "#ffffff",
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    maxHeight: "80%",
    paddingTop: 18,
    paddingHorizontal: 20,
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
    marginBottom: 14,
    paddingBottom: 10,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: "rgba(228,228,231,0.8)",
  },
  title: {
    fontSize: 18,
    fontWeight: "800",
    color: "#18181b",
    letterSpacing: -0.3,
  },
  subtitle: {
    fontSize: 12,
    color: "#71717a",
    marginTop: 2,
  },
  closeBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: "#f4f4f5",
    alignItems: "center",
    justifyContent: "center",
  },
  newChatRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    backgroundColor: "#18181b",
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 16,
    marginBottom: 14,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 6,
    elevation: 2,
  },
  newChatIcon: {
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: "rgba(255,255,255,0.2)",
    alignItems: "center",
    justifyContent: "center",
  },
  newChatText: {
    fontSize: 14,
    fontWeight: "700",
    color: "#ffffff",
  },
  listContent: {
    paddingBottom: 20,
    gap: 10,
  },
  itemCard: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: "#f9fafb",
    padding: 14,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: "rgba(228,228,231,0.7)",
  },
  itemCardActive: {
    backgroundColor: "#f5f3ff",
    borderColor: "#c7d2fe",
  },
  itemMain: {
    flex: 1,
    marginRight: 10,
  },
  itemTopRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 4,
  },
  itemTitle: {
    fontSize: 14,
    fontWeight: "700",
    color: "#18181b",
    flex: 1,
    marginRight: 8,
  },
  itemTitleActive: {
    color: "#4f46e5",
  },
  itemDate: {
    fontSize: 11,
    color: "#a1a1aa",
    fontWeight: "500",
  },
  itemSnippet: {
    fontSize: 12,
    color: "#71717a",
    lineHeight: 16,
  },
  activeBadge: {
    alignSelf: "flex-start",
    backgroundColor: "#6366f1",
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
    marginTop: 6,
  },
  activeBadgeText: {
    fontSize: 9,
    fontWeight: "700",
    color: "#ffffff",
  },
  deleteBtn: {
    padding: 6,
  },
  loadingBox: {
    paddingVertical: 40,
    alignItems: "center",
    gap: 8,
  },
  loadingText: {
    fontSize: 13,
    color: "#71717a",
  },
  emptyBox: {
    paddingVertical: 44,
    alignItems: "center",
    paddingHorizontal: 20,
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: "700",
    color: "#18181b",
    marginTop: 10,
  },
  emptySubtitle: {
    fontSize: 12,
    color: "#71717a",
    textAlign: "center",
    marginTop: 4,
    lineHeight: 18,
  },
});
