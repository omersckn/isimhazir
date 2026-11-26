import { Bell, Home, Briefcase, MessageCircle, User } from "lucide-react";
import { COLORS } from "@/lib/theme";

export function BottomNav({
  active,
  onNavigate,
  unreadCount = 0,
  messageCount = 0,
}: {
  active: string;
  onNavigate: (key: string) => void;
  unreadCount?: number;
  // Okunmamış mesaj sayısı
  messageCount?: number;
}) {
  const items = [
    { key: "home", label: "Ana Sayfa", icon: Home },
    { key: "jobs", label: "İşler", icon: Briefcase },
    { key: "chat", label: "Mesajlar", icon: MessageCircle, badge: messageCount },
    { key: "alerts", label: "Bildirimler", icon: Bell, badge: unreadCount },
    { key: "profile", label: "Profil", icon: User },
  ];
  return (
    <div
      className="absolute bottom-0 left-0 right-0 flex justify-between px-3 py-2 border-t"
      style={{ background: COLORS.white, borderColor: COLORS.border, zIndex: 40, paddingBottom: "calc(0.5rem + env(safe-area-inset-bottom, 0px))" }}
    >
      {items.map((it) => {
        const isActive = active === it.key;
        const Icon = it.icon;
        return (
          <button
            key={it.key}
            onClick={() => onNavigate(it.key)}
            className="flex flex-col items-center gap-0.5 flex-1 cursor-pointer relative"
            style={{ color: isActive ? COLORS.primary : COLORS.textLight }}
          >
            <div className="relative">
              <Icon size={20} strokeWidth={isActive ? 2.4 : 2} />
              {it.badge && it.badge > 0 ? (
                <span
                  className="absolute -top-1.5 -right-2 min-w-[15px] h-[15px] px-1 rounded-full flex items-center justify-center"
                  style={{ background: "#EF4444", color: "#FFFFFF", fontFamily: "Poppins", fontWeight: 700, fontSize: 9 }}
                >
                  {it.badge > 9 ? "9+" : it.badge}
                </span>
              ) : null}
            </div>
            <span style={{ fontFamily: "Poppins", fontSize: 10, fontWeight: isActive ? 600 : 500 }}>{it.label}</span>
          </button>
        );
      })}
    </div>
  );
}
