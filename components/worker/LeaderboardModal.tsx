import { Star, X, Crown, Trophy } from "lucide-react";
import { COLORS } from "@/lib/theme";
import { getInitials } from "@/lib/utils";
import { TOP_WORKERS } from "@/data/leaderboard";

export function LeaderboardModal({ onClose }: { onClose: () => void }) {
  const top3 = [TOP_WORKERS[1], TOP_WORKERS[0], TOP_WORKERS[2]];
  const others = TOP_WORKERS.slice(3);

  return (
    <div
      className="absolute inset-0 flex flex-col justify-end"
      style={{ background: "rgba(0,0,0,0.6)", zIndex: 70 }}
      onClick={onClose}
    >
      <div
        className="max-w-md w-full mx-auto rounded-t-3xl px-5 pt-3 pb-7 border-t flex flex-col"
        style={{ paddingBottom: "calc(1.75rem + env(safe-area-inset-bottom, 0px))", background: COLORS.white, borderColor: COLORS.border, maxHeight: "84%", overflowY: "auto" }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="w-10 h-1.5 rounded-full mx-auto mb-3 flex-shrink-0" style={{ background: COLORS.border }} />

        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <div className="w-9 h-9 rounded-xl flex items-center justify-center" style={{ background: "rgba(249,115,22,0.14)" }}>
              <Trophy size={18} color={COLORS.accent} />
            </div>
            <div>
              <div style={{ fontFamily: "Poppins", fontWeight: 700, fontSize: 15, color: COLORS.secondary }}>Haftanın Yıldızları</div>
              <div style={{ fontFamily: "Poppins", fontSize: 11, color: COLORS.muted }}>En çok görev tamamlayan yüksek puanlı çalışanlar</div>
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-7 h-7 rounded-full flex items-center justify-center cursor-pointer flex-shrink-0"
            style={{ background: COLORS.bg }}
          >
            <X size={14} color={COLORS.secondary} />
          </button>
        </div>

        <div
          className="rounded-2xl p-4 mb-4 border flex items-end justify-around gap-2"
          style={{ background: "linear-gradient(180deg, rgba(37,99,235,0.08) 0%, rgba(15,23,42,0.03) 100%)", borderColor: COLORS.border }}
        >
          {top3.map((w, i) => {
            const isFirst = i === 1;
            const rank = isFirst ? 1 : i === 0 ? 2 : 3;
            const ringColor = rank === 1 ? "#F59E0B" : rank === 2 ? "#94A3B8" : "#D97706";
            const avatarSize = isFirst ? 60 : 48;

            return (
              <div key={w.id} className="flex flex-col items-center flex-1 min-w-0">
                <div className="relative mb-1.5">
                  {isFirst && (
                    <div
                      className="absolute -top-3 left-1/2 -translate-x-1/2 w-6 h-6 rounded-full flex items-center justify-center"
                      style={{ background: "#FCD34D", boxShadow: "0 2px 6px rgba(0,0,0,0.18)", zIndex: 10 }}
                    >
                      <Crown size={13} color="#B45309" fill="#B45309" />
                    </div>
                  )}
                  <div
                    className="rounded-full flex items-center justify-center"
                    style={{
                      width: avatarSize,
                      height: avatarSize,
                      background: "linear-gradient(135deg,#2563EB,#0F172A)",
                      border: `3px solid ${ringColor}`,
                    }}
                  >
                    <span style={{ fontFamily: "Poppins", fontWeight: 700, fontSize: isFirst ? 20 : 15, color: "#FFFFFF" }}>
                      {getInitials(w.name)}
                    </span>
                  </div>
                  <span
                    className="absolute -bottom-1 right-0 w-5 h-5 rounded-full flex items-center justify-center"
                    style={{ background: ringColor, color: "#FFFFFF", fontFamily: "Poppins", fontWeight: 700, fontSize: 10 }}
                  >
                    {rank}
                  </span>
                </div>

                <div
                  className="truncate w-full text-center mt-1"
                  style={{ fontFamily: "Poppins", fontWeight: 600, fontSize: 12, color: COLORS.secondary }}
                >
                  {w.shortName}
                </div>
                <div className="flex items-center gap-1 mt-0.5">
                  <Star size={11} color={COLORS.accent} fill={COLORS.accent} />
                  <span style={{ fontFamily: "Poppins", fontWeight: 600, fontSize: 11, color: COLORS.secondary }}>{w.rating}</span>
                </div>
                <span
                  className="mt-1 px-2 py-0.5 rounded-full"
                  style={{ background: "rgba(37,99,235,0.1)", color: COLORS.primary, fontFamily: "Poppins", fontWeight: 600, fontSize: 9 }}
                >
                  {w.jobs} Görev
                </span>
              </div>
            );
          })}
        </div>

        <div className="flex flex-col gap-2">
          {others.map((w, idx) => (
            <div
              key={w.id}
              className="flex items-center justify-between p-3 rounded-xl border"
              style={{ background: COLORS.bg, borderColor: COLORS.border }}
            >
              <div className="flex items-center gap-3 min-w-0">
                <span style={{ fontFamily: "Poppins", fontWeight: 700, fontSize: 12, color: COLORS.muted, width: 18 }}>
                  #{idx + 4}
                </span>
                <div
                  className="w-9 h-9 rounded-full flex items-center justify-center flex-shrink-0"
                  style={{ background: "linear-gradient(135deg,#2563EB,#0F172A)" }}
                >
                  <span style={{ fontFamily: "Poppins", fontWeight: 700, fontSize: 12, color: "#FFFFFF" }}>{getInitials(w.name)}</span>
                </div>
                <div className="min-w-0">
                  <div className="truncate" style={{ fontFamily: "Poppins", fontWeight: 600, fontSize: 12, color: COLORS.secondary }}>
                    {w.name}
                  </div>
                  <div className="truncate" style={{ fontFamily: "Poppins", fontSize: 10, color: COLORS.muted }}>
                    {w.role} • {w.badge}
                  </div>
                </div>
              </div>
              <div className="flex flex-col items-end flex-shrink-0">
                <div className="flex items-center gap-1">
                  <Star size={11} color={COLORS.accent} fill={COLORS.accent} />
                  <span style={{ fontFamily: "Poppins", fontWeight: 600, fontSize: 11, color: COLORS.secondary }}>{w.rating}</span>
                </div>
                <span style={{ fontFamily: "Poppins", fontSize: 10, color: COLORS.muted }}>{w.jobs} görev</span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
