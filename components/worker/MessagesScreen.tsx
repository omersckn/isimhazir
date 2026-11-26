import { Bell } from "lucide-react";
import type { Conversation } from "@/types";
import { COLORS } from "@/lib/theme";
import { BottomNav } from "@/components/ui/BottomNav";
import { StatusBar } from "@/components/ui/StatusBar";
import { ConversationList } from "@/components/chat/ConversationList";

export function MessagesScreen({
  conversations,
  loading,
  error,
  onNavigate,
  onOpenChat,
  unreadCount,
  messageCount,
}: {
  conversations: Conversation[];
  loading: boolean;
  error?: string | null;
  onNavigate: (key: string) => void;
  onOpenChat: (c: Conversation) => void;
  unreadCount: number;
  messageCount: number;
}) {
  return (
    <div className="w-full h-full flex flex-col relative" style={{ background: COLORS.bg }}>
      <StatusBar />
      <div className="px-6 pt-3 flex items-center justify-between">
        <div style={{ fontFamily: "Poppins", fontWeight: 700, fontSize: 20, color: COLORS.secondary }}>Mesajlar</div>
        <button
          onClick={() => onNavigate("alerts")}
          aria-label="Bildirimler"
          className="w-9 h-9 rounded-full flex items-center justify-center cursor-pointer border relative"
          style={{ background: COLORS.white, borderColor: COLORS.border }}
        >
          <Bell size={16} color={COLORS.secondary} />
          {unreadCount > 0 && (
            <span
              className="absolute -top-1 -right-1 min-w-[16px] h-[16px] px-1 rounded-full flex items-center justify-center"
              style={{ background: "#EF4444", color: "#FFFFFF", fontFamily: "Poppins", fontWeight: 700, fontSize: 9 }}
            >
              {unreadCount > 9 ? "9+" : unreadCount}
            </span>
          )}
        </button>
      </div>

      <div className="flex-1 overflow-y-auto px-6 mt-4 pb-24">
        <ConversationList
          conversations={conversations}
          loading={loading}
          error={error}
          emptyText="Bir ilanın detayından işverene mesaj gönderdiğinde sohbetlerin burada listelenir."
          onOpen={onOpenChat}
        />
      </div>

      <BottomNav active="chat" onNavigate={onNavigate} unreadCount={unreadCount} messageCount={messageCount} />
    </div>
  );
}
