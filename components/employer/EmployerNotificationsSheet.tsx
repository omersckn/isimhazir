import { Bell, CheckCheck, FileText, MessageCircle, ShieldAlert, Star, UserCheck, Wallet } from "lucide-react";
import type { AppNotification } from "@/types";
import { COLORS } from "@/lib/theme";
import { BottomSheet, EmptyState, font } from "@/components/employer/ui";

function iconFor(n: AppNotification) {
  if (n.isSystem) return { Icon: ShieldAlert, color: "#EF4444", tint: "rgba(239,68,68,0.12)" };
  if (n.type === "review") return { Icon: Star, color: COLORS.accent, tint: "rgba(249,115,22,0.12)" };
  if (n.type === "work") return { Icon: n.title.includes("Geldi") ? UserCheck : Wallet, color: COLORS.success, tint: "rgba(16,185,129,0.12)" };
  if (n.type === "chat") return { Icon: MessageCircle, color: COLORS.accent, tint: "rgba(249,115,22,0.12)" };
  return { Icon: FileText, color: COLORS.primary, tint: "rgba(37,99,235,0.12)" };
}

// İşveren panosu bildirimleri: iş takibi, başvurular, değerlendirmeler ve duyurular.
export function EmployerNotificationsSheet({
  notifications,
  loading,
  error,
  onOpen,
  onMarkAllRead,
  onClose,
}: {
  notifications: AppNotification[];
  loading: boolean;
  error: string | null;
  onOpen: (n: AppNotification) => void;
  onMarkAllRead: () => void;
  onClose: () => void;
}) {
  const unread = notifications.filter((n) => n.unread).length;
  return (
    <BottomSheet
      title="Bildirimler"
      subtitle={unread ? `${unread} okunmamış bildirim` : "Tüm bildirimler okundu"}
      onClose={onClose}
      height="85%"
    >
      {unread > 0 && (
        <button onClick={onMarkAllRead} className="mb-3 flex items-center gap-1.5 cursor-pointer" style={font(600, 12, COLORS.primary)}>
          <CheckCheck size={14} /> Tümünü okundu işaretle
        </button>
      )}
      {loading && notifications.length === 0 ? (
        <div className="flex flex-col gap-2" role="status" aria-busy="true">
          <span className="sr-only">Bildirimler yükleniyor…</span>
          {[0, 1, 2].map((i) => (
            <div key={i} className="h-16 rounded-2xl border motion-safe:animate-pulse" style={{ background: COLORS.white, borderColor: COLORS.border }} />
          ))}
        </div>
      ) : error && notifications.length === 0 ? (
        <div style={{ ...font(500, 12, "#EF4444"), lineHeight: 1.5 }}>{error}</div>
      ) : notifications.length === 0 ? (
        <EmptyState icon={Bell} title="Henüz bildirim yok" text="Yeni başvurular, işe geliş, iş teslimi ve değerlendirmeler burada görünür." />
      ) : (
        <div className="flex flex-col gap-2 pb-2">
          {notifications.map((n) => {
            const { Icon, color, tint } = iconFor(n);
            return (
              <button
                key={n.id}
                onClick={() => onOpen(n)}
                className="w-full text-left rounded-2xl border p-3 flex items-start gap-3 cursor-pointer"
                style={{ background: n.unread ? "rgba(37,99,235,0.05)" : COLORS.white, borderColor: n.unread ? "rgba(37,99,235,0.25)" : COLORS.border }}
              >
                <span className="w-9 h-9 rounded-full flex items-center justify-center flex-shrink-0" style={{ background: tint }}>
                  <Icon size={16} color={color} />
                </span>
                <span className="flex-1 min-w-0">
                  <span className="flex items-center justify-between gap-2">
                    <span className="truncate" style={font(n.unread ? 700 : 600, 12)}>
                      {n.title}
                    </span>
                    <span className="flex-shrink-0" style={font(400, 10, COLORS.textLight)}>
                      {n.time}
                    </span>
                  </span>
                  <span className="block" style={{ ...font(400, 11, COLORS.muted), lineHeight: 1.5, marginTop: 2 }}>
                    {n.desc}
                  </span>
                </span>
                {n.unread && <span className="w-2 h-2 rounded-full flex-shrink-0 mt-1.5" style={{ background: COLORS.primary }} aria-label="Okunmamış" />}
              </button>
            );
          })}
        </div>
      )}
    </BottomSheet>
  );
}
