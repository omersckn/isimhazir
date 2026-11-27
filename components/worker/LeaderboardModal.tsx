import { useEffect, useState } from "react";
import { Star, X, Crown, Trophy } from "lucide-react";
import type { TopWorker } from "@/types";
import { COLORS } from "@/lib/theme";
import { ALL_BADGES } from "@/data/badges";
import { listTopWorkers, shortName } from "@/lib/services/leaderboard";
import { formatRating } from "@/lib/services/reviews";
import { Avatar } from "@/components/ui/Avatar";

const font = (weight: number, size: number, color: string = COLORS.secondary) => ({ fontFamily: "Poppins", fontWeight: weight, fontSize: size, color });

// Gerçek liderlik verisi (0014): işverenlerin işçilere verdiği puanlar, en az 2 değerlendirme.
export function useTopWorkers(limit = 10) {
  const [state, setState] = useState<{ workers: TopWorker[]; loading: boolean; error: boolean }>({ workers: [], loading: true, error: false });
  useEffect(() => {
    let cancelled = false;
    listTopWorkers(limit)
      .then((workers) => {
        if (!cancelled) setState({ workers, loading: false, error: false });
      })
      .catch(() => {
        if (!cancelled) setState({ workers: [], loading: false, error: true });
      });
    return () => {
      cancelled = true;
    };
  }, [limit]);
  return state;
}

const firstBadgeTitle = (w: TopWorker) => ALL_BADGES.find((b) => b.id === w.showcasedBadgeIds[0])?.title ?? null;

export function LeaderboardModal({ workers, loading, onClose }: { workers: TopWorker[]; loading: boolean; onClose: () => void }) {
  const podium = workers.slice(0, 3);
  // Kürsü sırası: 2 · 1 · 3
  const top3 = podium.length === 3 ? [podium[1], podium[0], podium[2]] : podium;
  const others = workers.slice(3);

  return (
    <div className="absolute inset-0 flex flex-col justify-end" style={{ background: "rgba(0,0,0,0.6)", zIndex: 70 }} onClick={onClose}>
      <div
        className="max-w-md w-full mx-auto rounded-t-3xl px-5 pt-3 pb-7 border-t flex flex-col"
        style={{ paddingBottom: "calc(1.75rem + env(safe-area-inset-bottom, 0px))", background: COLORS.white, borderColor: COLORS.border, maxHeight: "84%", overflowY: "auto" }}
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label="En yüksek puanlı çalışanlar"
      >
        <div className="w-10 h-1.5 rounded-full mx-auto mb-3 flex-shrink-0" style={{ background: COLORS.border }} />

        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <div className="w-9 h-9 rounded-xl flex items-center justify-center" style={{ background: "rgba(249,115,22,0.14)" }}>
              <Trophy size={18} color={COLORS.accent} />
            </div>
            <div>
              <div style={font(700, 15)}>En Yüksek Puanlı Çalışanlar</div>
              <div style={font(400, 11, COLORS.muted)}>İşverenlerin verdiği puanlara göre · en az 2 değerlendirme</div>
            </div>
          </div>
          <button onClick={onClose} aria-label="Kapat" className="w-7 h-7 rounded-full flex items-center justify-center cursor-pointer flex-shrink-0" style={{ background: COLORS.bg }}>
            <X size={14} color={COLORS.secondary} />
          </button>
        </div>

        {loading ? (
          <div className="h-40 rounded-2xl border motion-safe:animate-pulse" style={{ background: COLORS.bg, borderColor: COLORS.border }} />
        ) : workers.length === 0 ? (
          <div className="rounded-2xl p-5 border text-center" style={{ background: COLORS.bg, borderColor: COLORS.border, borderStyle: "dashed" }}>
            <div style={font(600, 13)}>Henüz yeterli değerlendirme yok</div>
            <div style={{ ...font(400, 11, COLORS.textLight), marginTop: 4, lineHeight: 1.5 }}>
              İşverenler tamamlanan işlerde çalışanları puanladıkça liderlik tablosu burada oluşur.
            </div>
          </div>
        ) : (
          <>
            <div
              className="rounded-2xl p-4 mb-4 border flex items-end justify-around gap-2"
              style={{ background: "linear-gradient(180deg, rgba(37,99,235,0.08) 0%, rgba(15,23,42,0.03) 100%)", borderColor: COLORS.border }}
            >
              {top3.map((w) => {
                const rank = workers.indexOf(w) + 1;
                const isFirst = rank === 1;
                const ringColor = rank === 1 ? "#F59E0B" : rank === 2 ? "#94A3B8" : "#D97706";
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
                      <div className="rounded-full" style={{ border: `3px solid ${ringColor}` }}>
                        <Avatar name={w.name} photo={w.avatar} size={isFirst ? 56 : 44} fontSize={isFirst ? 18 : 14} />
                      </div>
                      <span
                        className="absolute -bottom-1 right-0 w-5 h-5 rounded-full flex items-center justify-center"
                        style={{ background: ringColor, ...font(700, 10, "#FFFFFF") }}
                      >
                        {rank}
                      </span>
                    </div>
                    <div className="truncate w-full text-center mt-1" style={font(600, 12)}>
                      {shortName(w.name)}
                    </div>
                    <div className="flex items-center gap-1 mt-0.5">
                      <Star size={11} color={COLORS.accent} fill={COLORS.accent} />
                      <span style={font(600, 11)}>{formatRating(w.avgRating)}</span>
                      <span style={font(400, 10, COLORS.textLight)}>({w.reviewCount})</span>
                    </div>
                    <span className="mt-1 px-2 py-0.5 rounded-full" style={{ background: "rgba(37,99,235,0.1)", ...font(600, 9, COLORS.primary) }}>
                      {w.completedJobs} Görev
                    </span>
                  </div>
                );
              })}
            </div>

            <div className="flex flex-col gap-2">
              {others.map((w, idx) => {
                const badge = firstBadgeTitle(w);
                return (
                  <div key={w.id} className="flex items-center justify-between p-3 rounded-xl border" style={{ background: COLORS.bg, borderColor: COLORS.border }}>
                    <div className="flex items-center gap-3 min-w-0">
                      <span style={{ ...font(700, 12, COLORS.muted), width: 18 }}>#{idx + 4}</span>
                      <Avatar name={w.name} photo={w.avatar} size={36} fontSize={12} />
                      <div className="min-w-0">
                        <div className="truncate" style={font(600, 12)}>
                          {shortName(w.name)}
                        </div>
                        <div className="truncate" style={font(400, 10, COLORS.muted)}>
                          {[w.headline, badge].filter(Boolean).join(" • ") || "Çalışan"}
                        </div>
                      </div>
                    </div>
                    <div className="flex flex-col items-end flex-shrink-0">
                      <div className="flex items-center gap-1">
                        <Star size={11} color={COLORS.accent} fill={COLORS.accent} />
                        <span style={font(600, 11)}>{formatRating(w.avgRating)}</span>
                      </div>
                      <span style={font(400, 10, COLORS.muted)}>{w.completedJobs} görev</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
