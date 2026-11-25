import { MapPin, Star, ChevronRight, Heart, Zap } from "lucide-react";
import { COLORS } from "@/lib/theme";
import { DifficultyBadge } from "@/components/ui/DifficultyBadge";

export function JobCard({
  job,
  isFavorite,
  onToggleFavorite,
  onOpen,
  onQuickApply,
}: {
  job: any;
  isFavorite: boolean;
  onToggleFavorite: (id: number) => void;
  onOpen: () => void;
  onQuickApply?: (job: any) => void;
}) {
  const matchScore = 80 + (job.id % 18);

  return (
    <div className="relative w-full rounded-2xl p-4 mb-3 border" style={{ background: COLORS.white, borderColor: COLORS.border, boxShadow: "0 1px 3px rgba(0,0,0,0.06)" }}>
      <button
        onClick={() => onToggleFavorite(job.id)}
        className="absolute top-3 right-3 w-8 h-8 rounded-full flex items-center justify-center cursor-pointer"
        style={{ background: COLORS.bg, zIndex: 2 }}
      >
        <Heart size={15} color={isFavorite ? "#EF4444" : COLORS.textLight} fill={isFavorite ? "#EF4444" : "none"} strokeWidth={2} />
      </button>

      <button onClick={onOpen} className="w-full flex flex-col gap-2 text-left cursor-pointer">
        <div className="flex items-start justify-between pr-9">
          <div>
            <div style={{ fontFamily: "Poppins", fontWeight: 600, fontSize: 15, color: COLORS.secondary }}>{job.title}</div>
            <div style={{ fontFamily: "Poppins", fontWeight: 400, fontSize: 12, color: COLORS.muted }}>{job.company}</div>
          </div>
          <div className="flex items-center gap-1">
            <Star size={13} color={COLORS.accent} fill={COLORS.accent} />
            <span style={{ fontFamily: "Poppins", fontSize: 12, color: COLORS.secondary, fontWeight: 600 }}>{job.rating}</span>
          </div>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          {job.difficulty && <DifficultyBadge level={job.difficulty} />}
          <div className="flex items-center gap-1 px-2 py-0.5 rounded-full" style={{ background: "rgba(16,185,129,0.12)" }}>
            <Zap size={10} color={COLORS.success} fill={COLORS.success} />
            <span style={{ fontFamily: "Poppins", fontWeight: 600, fontSize: 10, color: COLORS.success }}>%{matchScore} Uyumlu</span>
          </div>
        </div>

        <div className="flex items-center justify-between mt-1">
          <div className="flex items-center gap-1" style={{ color: COLORS.muted }}>
            <MapPin size={12} />
            <span style={{ fontFamily: "Poppins", fontSize: 11 }}>{job.location}</span>
          </div>
          <span style={{ fontFamily: "Poppins", fontWeight: 700, fontSize: 14, color: COLORS.primary }}>{job.pay}</span>
        </div>
      </button>

      <div className="flex items-center justify-between mt-2 pt-2" style={{ borderTop: `1px solid ${COLORS.border}` }}>
        {onQuickApply ? (
          <button
            onClick={(e) => {
              e.stopPropagation();
              onQuickApply(job);
            }}
            className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg cursor-pointer"
            style={{ background: "rgba(249,115,22,0.12)" }}
          >
            <Zap size={12} color={COLORS.accent} fill={COLORS.accent} />
            <span style={{ fontFamily: "Poppins", fontWeight: 600, fontSize: 11, color: COLORS.accent }}>Hızlı Başvur</span>
          </button>
        ) : (
          <span />
        )}
        <button onClick={onOpen} className="flex items-center cursor-pointer" style={{ color: COLORS.primary }}>
          <span style={{ fontFamily: "Poppins", fontSize: 11, fontWeight: 500 }}>Detayları Gör</span>
          <ChevronRight size={14} />
        </button>
      </div>
    </div>
  );
}
