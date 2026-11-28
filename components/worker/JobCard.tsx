import { MapPin, Star, ChevronRight, Heart, Zap, CheckCircle2, Navigation, Users } from "lucide-react";
import type { Job } from "@/types";
import { COLORS } from "@/lib/theme";
import { formatDistance } from "@/lib/geo";
import { DifficultyBadge } from "@/components/ui/DifficultyBadge";

export function JobCard({
  job,
  isFavorite,
  onToggleFavorite,
  onOpen,
  onQuickApply,
  applied = false,
}: {
  // Ana akışta mesafe kullanıcının konumundan hesaplanır (distanceComputed); diğer listelerde yoktur.
  job: Job & { distanceComputed?: boolean };
  // Bu ilana başvurulmuş mu (kart rozetinde ve hızlı başvuruda kullanılır).
  applied?: boolean;
  isFavorite: boolean;
  onToggleFavorite: (id: number) => void;
  onOpen: () => void;
  onQuickApply?: (job: Job) => void;
}) {
  // Gerçek mesafe (0015); bilinmiyorsa -1 gelir ve gösterilmez. (Önceki "%X Uyumlu" etiketi uydurmaydı.)
  // distanceComputed: ana ekranda kullanıcının konumundan hesaplandı (veritabanındaki distance_km sabit 0'dır).
  const distance = job.distanceComputed === true ? job.distanceKm : null;
  const capacity = job.capacity > 1 ? job.capacity : null;

  return (
    <div className="relative w-full h-full flex flex-col rounded-2xl p-4 border" style={{ background: COLORS.white, borderColor: COLORS.border, boxShadow: "0 1px 3px rgba(0,0,0,0.06)" }}>
      <button
        onClick={() => onToggleFavorite(job.id)}
        className="absolute top-3 right-3 w-8 h-8 rounded-full flex items-center justify-center cursor-pointer"
        style={{ background: COLORS.bg, zIndex: 2 }}
      >
        <Heart size={15} color={isFavorite ? "#EF4444" : COLORS.textLight} fill={isFavorite ? "#EF4444" : "none"} strokeWidth={2} />
      </button>

      <button onClick={onOpen} className="w-full flex-1 flex flex-col gap-2 text-left cursor-pointer">
        <div className="flex items-start justify-between gap-2 pr-9">
          <div className="min-w-0 flex-1">
            <div className="line-clamp-2 break-words" style={{ fontFamily: "Poppins", fontWeight: 600, fontSize: 15, lineHeight: "20px", color: COLORS.secondary }}>{job.title}</div>
            <div className="line-clamp-1 break-all mt-0.5" style={{ fontFamily: "Poppins", fontWeight: 400, fontSize: 12, lineHeight: "16px", color: COLORS.muted }}>{job.company}</div>
          </div>
          <div className="flex items-center gap-1 shrink-0 pt-0.5">
            <Star size={13} color={COLORS.accent} fill={COLORS.accent} />
            <span style={{ fontFamily: "Poppins", fontSize: 12, color: COLORS.secondary, fontWeight: 600 }}>{job.rating}</span>
          </div>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          {applied && (
            <span className="flex items-center gap-1 px-2 py-0.5 rounded-full" style={{ background: "rgba(16,185,129,0.15)" }}>
              <CheckCircle2 size={10} color={COLORS.success} />
              <span style={{ fontFamily: "Poppins", fontWeight: 700, fontSize: 10, color: COLORS.success }}>Başvuruldu</span>
            </span>
          )}
          {isFavorite && (
            <span className="flex items-center gap-1 px-2 py-0.5 rounded-full" style={{ background: "rgba(239,68,68,0.1)" }}>
              <Heart size={10} color="#EF4444" fill="#EF4444" />
              <span style={{ fontFamily: "Poppins", fontWeight: 700, fontSize: 10, color: "#EF4444" }}>Kaydedildi</span>
            </span>
          )}
          {job.difficulty && <DifficultyBadge level={job.difficulty} />}
          {distance !== null && (
            <span className="flex items-center gap-1 px-2 py-0.5 rounded-full" style={{ background: "rgba(37,99,235,0.1)" }}>
              <Navigation size={10} color={COLORS.primary} />
              <span style={{ fontFamily: "Poppins", fontWeight: 600, fontSize: 10, color: COLORS.primary }}>{formatDistance(distance)}</span>
            </span>
          )}
          {capacity !== null && (
            <span className="flex items-center gap-1 px-2 py-0.5 rounded-full" style={{ background: COLORS.bg }}>
              <Users size={10} color={COLORS.muted} />
              <span style={{ fontFamily: "Poppins", fontWeight: 600, fontSize: 10, color: COLORS.muted }}>{capacity} kişi</span>
            </span>
          )}
        </div>

        <div className="flex items-center justify-between gap-2 mt-auto pt-1">
          <div className="flex items-center gap-1 min-w-0" style={{ color: COLORS.muted }}>
            <MapPin size={12} className="shrink-0" />
            <span className="truncate" style={{ fontFamily: "Poppins", fontSize: 11 }}>{job.location}</span>
          </div>
          <span className="shrink-0 whitespace-nowrap" style={{ fontFamily: "Poppins", fontWeight: 700, fontSize: 14, color: COLORS.primary }}>{job.pay}</span>
        </div>
      </button>

      <div className="flex items-center justify-between mt-2 pt-2 shrink-0" style={{ borderTop: `1px solid ${COLORS.border}` }}>
        {applied ? (
          <span className="flex items-center gap-1 px-2.5 py-1.5" style={{ fontFamily: "Poppins", fontWeight: 600, fontSize: 11, color: COLORS.success }}>
            <CheckCircle2 size={12} /> Başvurun iletildi
          </span>
        ) : onQuickApply ? (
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
