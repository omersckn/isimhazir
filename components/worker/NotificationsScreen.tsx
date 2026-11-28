import { Bell, MessageCircle, CheckCircle2, FileText, Mail, ShieldAlert, Wallet } from "lucide-react";
import type { AppNotification } from "@/types";
import { COLORS } from "@/lib/theme";
import { BottomNav } from "@/components/ui/BottomNav";
import { StatusBar } from "@/components/ui/StatusBar";

export function NotificationsScreen({
  notifications,
  unreadCount,
  messageCount = 0,
  onNavigate,
  onOpenNotification,
  onMarkAllRead,
}: {
  notifications: AppNotification[];
  unreadCount: number;
  messageCount?: number;
  onNavigate: (key: string) => void;
  onOpenNotification: (n: AppNotification) => void;
  onMarkAllRead: () => void;
}) {
  return (
    <div className="w-full h-full flex flex-col relative" style={{ background: COLORS.bg }}>
      <StatusBar />
      <div className="px-6 pt-3 flex items-center justify-between">
        <div style={{ fontFamily: "Poppins", fontWeight: 700, fontSize: 20, color: COLORS.secondary }}>Bildirimler</div>
        {unreadCount > 0 && (
          <button
            onClick={onMarkAllRead}
            className="cursor-pointer"
            style={{ fontFamily: "Poppins", fontWeight: 600, fontSize: 11, color: COLORS.primary }}
          >
            Tümünü Okundu İşaretle
          </button>
        )}
      </div>

      <div className="flex-1 overflow-y-auto px-6 mt-4 pb-24">
        {notifications.length === 0 ? (
          <div className="flex flex-col items-center text-center mt-10 px-4">
            <div className="w-14 h-14 rounded-full flex items-center justify-center mb-3 border" style={{ background: COLORS.white, borderColor: COLORS.border }}>
              <Bell size={22} color={COLORS.textLight} />
            </div>
            <div style={{ fontFamily: "Poppins", fontWeight: 600, fontSize: 13, color: COLORS.secondary }}>Henüz bildiriminiz yok</div>
          </div>
        ) : (
          notifications.map((n) => {
            const isInvite = n.type === "invitation";
            const isWork = n.type === "work";
            const Icon = n.isSystem ? ShieldAlert : isWork ? Wallet : isInvite ? Mail : n.type === "chat" ? MessageCircle : n.title?.includes("İşe") ? CheckCircle2 : FileText;
            const iconColor = n.isSystem ? "#EF4444" : isWork ? COLORS.success : isInvite || n.type === "chat" ? COLORS.accent : n.title?.includes("İşe") ? COLORS.success : COLORS.primary;
            const iconBg = n.isSystem ? "rgba(239,68,68,0.12)" : isWork ? "rgba(16,185,129,0.12)" : isInvite || n.type === "chat" ? "rgba(249,115,22,0.12)" : n.title?.includes("İşe") ? "rgba(16,185,129,0.12)" : "rgba(37,99,235,0.12)";

            return (
              <button
                key={n.id}
                onClick={() => onOpenNotification(n)}
                className="w-full rounded-2xl p-3.5 flex items-start gap-3 mb-2.5 text-left cursor-pointer border transition"
                style={{
                  background: COLORS.white,
                  borderColor: n.unread ? COLORS.primary : COLORS.border,
                  boxShadow: n.unread ? "0 2px 8px rgba(37,99,235,0.08)" : "none",
                }}
              >
                <div className="w-10 h-10 rounded-full flex items-center justify-center flex-shrink-0" style={{ background: iconBg }}>
                  <Icon size={18} color={iconColor} />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <span className="truncate" style={{ fontFamily: "Poppins", fontWeight: n.unread ? 700 : 600, fontSize: 13, color: COLORS.secondary }}>
                        {n.title}
                      </span>
                      {n.isSystem && (
                        <span className="px-1.5 py-0.5 rounded text-[9px] font-bold flex-shrink-0" style={{ background: "rgba(239,68,68,0.12)", color: "#EF4444" }}>
                          SİSTEM
                        </span>
                      )}
                    </div>
                    <span style={{ fontFamily: "Poppins", fontSize: 10, color: COLORS.textLight, flexShrink: 0 }}>{n.time}</span>
                  </div>
                  <div style={{ fontFamily: "Poppins", fontWeight: 400, fontSize: 12, color: COLORS.muted, marginTop: 2, lineHeight: 1.5 }}>{n.desc}</div>
                  {isInvite && (
                    <div style={{ fontFamily: "Poppins", fontWeight: 600, fontSize: 11, color: COLORS.accent, marginTop: 4 }}>Teklifi görüntüle →</div>
                  )}
                </div>
                {n.unread && <span className="w-2.5 h-2.5 rounded-full flex-shrink-0 mt-1.5" style={{ background: COLORS.primary }} />}
              </button>
            );
          })
        )}
      </div>

      <BottomNav active="alerts" onNavigate={onNavigate} unreadCount={unreadCount} messageCount={messageCount} />
    </div>
  );
}
