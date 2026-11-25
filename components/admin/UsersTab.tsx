import { BadgeCheck, Unlock } from "lucide-react";
import type { UserRecord } from "@/types";
import { COLORS } from "@/lib/theme";
import { ALL_BADGES } from "@/data/badges";
import { Avatar } from "@/components/ui/Avatar";

export function UsersTab({
  allUsers,
  selectedUser,
  selectedUnlocked,
  setSelectedEmail,
  toggleVerified,
  adjustBalance,
  unlockAllBadgesForUser,
  lockAllBadgesForUser,
  toggleUserBadge,
}: {
  allUsers: UserRecord[];
  selectedUser: UserRecord | undefined;
  selectedUnlocked: number[];
  setSelectedEmail: (email: string) => void;
  toggleVerified: () => void;
  adjustBalance: (delta: number, reset?: boolean) => void;
  unlockAllBadgesForUser: () => void;
  lockAllBadgesForUser: () => void;
  toggleUserBadge: (badgeId: number) => void;
}) {
  return (
    <div className="flex flex-col gap-3">
      <div>
        <div style={{ fontFamily: "Poppins", fontWeight: 600, fontSize: 11, color: COLORS.muted, marginBottom: 6 }}>
          DÜZENLENECEK HESABI SEÇİN:
        </div>
        <div className="flex flex-col gap-1.5">
          {allUsers.map((u) => {
            const isSel = u.email.toLowerCase() === selectedUser?.email.toLowerCase();
            const uBadges = Array.isArray(u.unlockedBadgeIds) ? u.unlockedBadgeIds.length : 0;
            return (
              <button
                key={u.email}
                onClick={() => setSelectedEmail(u.email)}
                className="w-full p-2.5 rounded-xl border flex items-center justify-between text-left cursor-pointer transition"
                style={{
                  background: isSel ? "rgba(37,99,235,0.08)" : COLORS.bg,
                  borderColor: isSel ? COLORS.primary : COLORS.border,
                }}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <Avatar name={u.name} photo={u.avatar} size={34} fontSize={12} />
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span className="truncate" style={{ fontFamily: "Poppins", fontWeight: 600, fontSize: 12, color: COLORS.secondary }}>
                        {u.name}
                      </span>
                      {u.role === "admin" && (
                        <span className="px-1.5 py-0.5 rounded text-[9px] font-bold" style={{ background: "rgba(239,68,68,0.15)", color: "#EF4444" }}>
                          ADMIN
                        </span>
                      )}
                    </div>
                    <div className="truncate" style={{ fontFamily: "Poppins", fontSize: 10, color: COLORS.muted }}>
                      {u.email}
                    </div>
                  </div>
                </div>
                <div className="text-right flex-shrink-0 ml-2">
                  <div style={{ fontFamily: "Poppins", fontWeight: 700, fontSize: 11, color: COLORS.primary }}>
                    {uBadges}/20 Rozet
                  </div>
                  <div style={{ fontFamily: "Poppins", fontSize: 10, color: COLORS.success, fontWeight: 600 }}>
                    {(u.balance || 0).toLocaleString("tr-TR")} ₺
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    
      {selectedUser && (
        <div className="rounded-2xl p-3.5 border flex flex-col gap-3" style={{ background: COLORS.bg, borderColor: COLORS.border }}>
          <div className="flex items-center justify-between border-b pb-2.5" style={{ borderColor: COLORS.border }}>
            <div>
              <div style={{ fontFamily: "Poppins", fontWeight: 700, fontSize: 13, color: COLORS.secondary }}>
                {selectedUser.name} — Hesap Ayarları
              </div>
              <div style={{ fontFamily: "Poppins", fontSize: 10, color: COLORS.muted }}>{selectedUser.email}</div>
            </div>
            <button
              onClick={toggleVerified}
              className="px-2.5 py-1 rounded-full flex items-center gap-1 cursor-pointer"
              style={{
                background: selectedUser.verified ? "rgba(16,185,129,0.16)" : "rgba(148,163,184,0.2)",
                color: selectedUser.verified ? COLORS.success : COLORS.muted,
                fontFamily: "Poppins",
                fontWeight: 600,
                fontSize: 10,
              }}
            >
              <BadgeCheck size={12} />
              {selectedUser.verified ? "Doğrulanmış" : "Doğrulanmamış"}
            </button>
          </div>
    
          {/* Cüzdan Bakiyesi Yönetimi */}
          <div className="flex items-center justify-between">
            <div>
              <div style={{ fontFamily: "Poppins", fontWeight: 600, fontSize: 11, color: COLORS.secondary }}>Cüzdan Bakiyesi</div>
              <div style={{ fontFamily: "Poppins", fontWeight: 700, fontSize: 14, color: COLORS.success }}>
                {(selectedUser.balance || 0).toLocaleString("tr-TR")} ₺
              </div>
            </div>
            <div className="flex items-center gap-1.5">
              <button
                onClick={() => adjustBalance(500)}
                className="px-2.5 py-1.5 rounded-lg cursor-pointer"
                style={{ background: COLORS.primary, color: "#FFFFFF", fontFamily: "Poppins", fontWeight: 600, fontSize: 10 }}
              >
                +500 ₺
              </button>
              <button
                onClick={() => adjustBalance(2500)}
                className="px-2.5 py-1.5 rounded-lg cursor-pointer"
                style={{ background: COLORS.success, color: "#FFFFFF", fontFamily: "Poppins", fontWeight: 600, fontSize: 10 }}
              >
                +2.500 ₺
              </button>
              <button
                onClick={() => adjustBalance(0, true)}
                className="px-2.5 py-1.5 rounded-lg border cursor-pointer"
                style={{ background: COLORS.white, borderColor: COLORS.border, color: "#EF4444", fontFamily: "Poppins", fontWeight: 600, fontSize: 10 }}
              >
                Sıfırla
              </button>
            </div>
          </div>
    
          {/* Rozet Yönetimi */}
          <div className="pt-2 border-t" style={{ borderColor: COLORS.border }}>
            <div className="flex items-center justify-between mb-2">
              <span style={{ fontFamily: "Poppins", fontWeight: 700, fontSize: 12, color: COLORS.secondary }}>
                Rozetler ({selectedUnlocked.length} / {ALL_BADGES.length} Açık)
              </span>
            </div>
    
            <div className="flex gap-2 mb-3">
              <button
                onClick={unlockAllBadgesForUser}
                className="flex-1 py-2 rounded-xl flex items-center justify-center gap-1.5 cursor-pointer"
                style={{ background: COLORS.primary, color: "#FFFFFF", fontFamily: "Poppins", fontWeight: 600, fontSize: 11 }}
              >
                <Unlock size={13} /> Tüm Rozetleri Aç (20/20)
              </button>
              <button
                onClick={lockAllBadgesForUser}
                className="px-3 py-2 rounded-xl border cursor-pointer"
                style={{ background: COLORS.white, borderColor: COLORS.border, color: "#EF4444", fontFamily: "Poppins", fontWeight: 600, fontSize: 11 }}
              >
                Tümünü Kilitle
              </button>
            </div>
    
            <div style={{ fontFamily: "Poppins", fontSize: 10, color: COLORS.muted, marginBottom: 8 }}>
              Tekil rozetleri açmak veya kapatmak için üzerlerine dokunun:
            </div>
    
            <div className="grid grid-cols-4 gap-2">
              {ALL_BADGES.map((b) => {
                const Icon = b.icon;
                const isUnlocked = selectedUnlocked.includes(b.id);
                return (
                  <button
                    key={b.id}
                    onClick={() => toggleUserBadge(b.id)}
                    className="p-2 rounded-xl border flex flex-col items-center gap-1 cursor-pointer transition relative"
                    style={{
                      background: isUnlocked ? COLORS.white : "rgba(148,163,184,0.08)",
                      borderColor: isUnlocked ? COLORS.primary : COLORS.border,
                      opacity: isUnlocked ? 1 : 0.55,
                    }}
                  >
                    <div
                      className="w-9 h-9 rounded-xl flex items-center justify-center"
                      style={{ background: isUnlocked ? b.gradient : COLORS.border }}
                    >
                      <Icon size={16} color="#FFFFFF" />
                    </div>
                    <span
                      className="truncate w-full text-center"
                      style={{ fontFamily: "Poppins", fontWeight: 600, fontSize: 8.5, color: COLORS.secondary }}
                    >
                      {b.title}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
