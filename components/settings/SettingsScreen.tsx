import { ArrowLeft, ChevronRight, LogOut, Moon, Sun, ShieldAlert, Trash2 } from "lucide-react";
import type { UserProfile } from "@/types";
import { COLORS } from "@/lib/theme";
import { SETTINGS_ITEMS } from "@/data/settings";
import { Avatar } from "@/components/ui/Avatar";
import { StatusBar } from "@/components/ui/StatusBar";
import { ToggleSwitch } from "@/components/ui/ToggleSwitch";

export function SettingsScreen({
  user,
  isDarkMode,
  onToggleDarkMode,
  onBack,
  onLogout,
  onDeleteAccount,
  onSelectItem,
  onOpenModerator,
}: {
  user: Pick<UserProfile, "name" | "avatar" | "role" | "verified">;
  isDarkMode: boolean;
  onToggleDarkMode: (dark: boolean) => void;
  onBack: () => void;
  onLogout: () => void;
  onDeleteAccount: () => void;
  onSelectItem: (key: string) => void;
  onOpenModerator: () => void;
}) {
  const isAdmin = user.role === "admin";

  return (
    <div className="w-full h-full flex flex-col md:px-24" style={{ background: COLORS.bg }}>
      <StatusBar />
      <div className="px-4 pt-1 flex items-center gap-3">
        <button onClick={onBack} className="w-9 h-9 rounded-full flex items-center justify-center flex-shrink-0 cursor-pointer border" style={{ background: COLORS.white, borderColor: COLORS.border }}>
          <ArrowLeft size={18} color={COLORS.secondary} />
        </button>
        <div style={{ fontFamily: "Poppins", fontWeight: 600, fontSize: 15, color: COLORS.secondary }}>Ayarlar</div>
      </div>

      <div className="flex-1 overflow-y-auto px-6 pb-10">
        <div className="flex flex-col items-center mt-2">
          <Avatar name={user.name} photo={user.avatar} size={80} fontSize={26} />
          <div className="mt-3 flex items-center gap-1.5">
            <span style={{ fontFamily: "Poppins", fontWeight: 700, fontSize: 16, color: COLORS.secondary }}>{user.name}</span>
            {isAdmin && (
              <span className="px-2 py-0.5 rounded-full" style={{ background: "rgba(239,68,68,0.12)", color: "#EF4444", fontFamily: "Poppins", fontWeight: 700, fontSize: 9 }}>
                YÖNETİCİ
              </span>
            )}
          </div>
        </div>

        {isAdmin && (
          <button
            onClick={onOpenModerator}
            className="w-full flex items-center gap-3 px-4 py-3.5 rounded-2xl mt-5 cursor-pointer border"
            style={{ background: "rgba(239,68,68,0.08)", borderColor: "#FCA5A5" }}
          >
            <div className="w-9 h-9 rounded-full flex items-center justify-center flex-shrink-0" style={{ background: "rgba(239,68,68,0.15)" }}>
              <ShieldAlert size={16} color="#EF4444" />
            </div>
            <div className="flex-1 text-left">
              <div style={{ fontFamily: "Poppins", fontWeight: 600, fontSize: 13, color: "#EF4444" }}>Yönetici Kontrol Merkezi</div>
              <div style={{ fontFamily: "Poppins", fontSize: 11, color: COLORS.muted }}>Tüm hesapları, rozetleri ve bildirimleri yönet</div>
            </div>
            <ChevronRight size={16} color="#FCA5A5" />
          </button>
        )}

        <div className="mt-6 rounded-2xl overflow-hidden border" style={{ background: COLORS.white, borderColor: COLORS.border }}>
          <div className="flex items-center justify-between px-4 py-3.5">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-full flex items-center justify-center" style={{ background: "rgba(37,99,235,0.12)" }}>
                {isDarkMode ? <Moon size={16} color={COLORS.primary} /> : <Sun size={16} color={COLORS.primary} />}
              </div>
              <span style={{ fontFamily: "Poppins", fontWeight: 500, fontSize: 13, color: COLORS.secondary }}>Gece Modu (Dark Mode)</span>
            </div>
            <ToggleSwitch checked={isDarkMode} onChange={onToggleDarkMode} />
          </div>
        </div>

        <div className="mt-4 rounded-2xl overflow-hidden border" style={{ background: COLORS.white, borderColor: COLORS.border }}>
          {SETTINGS_ITEMS.map((item, i) => {
            const Icon = item.icon;
            const trailing = item.key === "identity" ? (user.verified ? "Doğrulanmış" : "Doğrulanmamış") : item.trailing;
            const trailingColor = item.key === "identity" ? (user.verified ? COLORS.success : COLORS.muted) : item.trailingColor;
            return (
              <button
                key={item.key}
                onClick={() => onSelectItem(item.key)}
                className="w-full flex items-center gap-3 px-4 py-3.5 cursor-pointer"
                style={{ borderBottom: i < SETTINGS_ITEMS.length - 1 ? `1px solid ${COLORS.border}` : "none" }}
              >
                <div className="w-9 h-9 rounded-full flex items-center justify-center flex-shrink-0" style={{ background: "rgba(37,99,235,0.12)" }}>
                  <Icon size={16} color={COLORS.primary} />
                </div>
                <span className="flex-1 text-left" style={{ fontFamily: "Poppins", fontWeight: 500, fontSize: 13, color: COLORS.secondary }}>
                  {item.label}
                </span>
                {trailing && (
                  <span style={{ fontFamily: "Poppins", fontWeight: 500, fontSize: 12, color: trailingColor }}>{trailing}</span>
                )}
                <ChevronRight size={16} color={COLORS.border} />
              </button>
            );
          })}
        </div>

        <button
          onClick={onLogout}
          className="w-full flex items-center gap-3 px-4 py-3.5 rounded-2xl mt-5 cursor-pointer border"
          style={{ background: COLORS.white, borderColor: COLORS.border }}
        >
          <div className="w-9 h-9 rounded-full flex items-center justify-center flex-shrink-0" style={{ background: "rgba(239,68,68,0.12)" }}>
            <LogOut size={16} color="#EF4444" />
          </div>
          <span style={{ fontFamily: "Poppins", fontWeight: 600, fontSize: 13, color: "#EF4444" }}>Çıkış Yap</span>
        </button>

        <button
          onClick={onDeleteAccount}
          className="w-full flex items-center gap-3 px-4 py-3.5 rounded-2xl mt-3 cursor-pointer border"
          style={{ background: COLORS.white, borderColor: COLORS.border }}
        >
          <div className="w-9 h-9 rounded-full flex items-center justify-center flex-shrink-0" style={{ background: "rgba(239,68,68,0.12)" }}>
            <Trash2 size={16} color="#EF4444" />
          </div>
          <div className="flex-1 text-left">
            <div style={{ fontFamily: "Poppins", fontWeight: 600, fontSize: 13, color: "#EF4444" }}>Hesabımı Sil</div>
            <div style={{ fontFamily: "Poppins", fontSize: 11, color: COLORS.muted }}>Hesabını ve tüm verilerini kalıcı olarak siler</div>
          </div>
          <ChevronRight size={16} color={COLORS.border} />
        </button>
      </div>
    </div>
  );
}
