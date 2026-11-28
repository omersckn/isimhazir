import type React from "react";
import { BadgeCheck, Award, Briefcase, CalendarDays, MapPin, Sparkle, Star } from "lucide-react";
import type { PublicWorker } from "@/types";
import { COLORS } from "@/lib/theme";
import { ALL_BADGES } from "@/data/badges";
import { Avatar } from "@/components/ui/Avatar";
import { BottomSheet, Chip, font } from "@/components/employer/ui";
import { ReviewList, useReviewsFor } from "@/components/reviews/ReviewList";
import { formatRating, summarizeReviews } from "@/lib/services/reviews";
import { ReportButton } from "@/components/reports/ReportSheet";
import { BlockUserButton } from "@/components/blocks/BlockUserButton";

function Stat({ icon: Icon, value, label, color }: { icon: React.ElementType; value: string; label: string; color: string }) {
  return (
    <div className="flex-1 rounded-2xl border p-3 flex flex-col items-center gap-1" style={{ background: COLORS.bg, borderColor: COLORS.border }}>
      <Icon size={16} color={color} />
      <div style={font(700, 15)}>{value}</div>
      <div style={font(500, 10, COLORS.muted)}>{label}</div>
    </div>
  );
}

// İşçinin profil vitrinindeki rozetler (bilinmeyen id'ler atlanır).
export function showcasedBadges(worker: PublicWorker) {
  return worker.showcasedBadgeIds.map((id) => ALL_BADGES.find((b) => b.id === id)).filter((b): b is (typeof ALL_BADGES)[number] => !!b);
}

// Kartlarda küçük, üst üste binen rozet simgeleri.
export function BadgeStack({ worker, max = 3 }: { worker: PublicWorker; max?: number }) {
  const badges = showcasedBadges(worker);
  if (badges.length === 0) return null;
  return (
    <div className="flex items-center">
      {badges.slice(0, max).map((b, i) => {
        const Icon = b.icon;
        return (
          <span
            key={b.id}
            title={b.title}
            className="w-6 h-6 rounded-full flex items-center justify-center flex-shrink-0"
            style={{ background: b.gradient, border: `2px solid ${COLORS.white}`, marginLeft: i === 0 ? 0 : -6 }}
          >
            <Icon size={11} color="#FFFFFF" />
          </span>
        );
      })}
      {badges.length > max && <span style={{ ...font(600, 10, COLORS.muted), marginLeft: 4 }}>+{badges.length - max}</span>}
    </div>
  );
}

export function memberSinceLabel(iso: string): string | null {
  if (!iso) return null;
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return null;
  return date.toLocaleDateString("tr-TR", { month: "long", year: "numeric" });
}

// Başvurular ve İşçiler sekmelerinde ortak işçi profil detayı. Yalnızca herkese açık bilgiler gösterilir.
export function WorkerProfileModal({
  worker,
  fitScore,
  context,
  onClose,
  actions,
}: {
  worker: PublicWorker;
  fitScore?: number;
  context?: string;
  onClose: () => void;
  actions?: React.ReactNode;
}) {
  const experienceEntries = Object.entries(worker.experience).sort((a, b) => b[1] - a[1]);
  const badges = showcasedBadges(worker);
  const since = memberSinceLabel(worker.memberSince);
  // Daha önce çalıştığı işverenlerin verdiği tüm puan ve yorumlar (0012).
  const { reviews, loading: reviewsLoading, error: reviewsError } = useReviewsFor(worker.id);
  const summary = summarizeReviews(reviews);

  return (
    <BottomSheet title="İşçi Profili" subtitle={context} onClose={onClose} footer={actions} height="88%">
      <div className="flex flex-col items-center text-center">
        <Avatar name={worker.name} photo={worker.avatar} size={84} fontSize={28} />
        <div className="mt-3 flex items-center gap-1.5">
          <span style={font(700, 17)}>{worker.name}</span>
          {worker.verified && <BadgeCheck size={17} color={COLORS.primary} aria-label="Doğrulanmış hesap" />}
        </div>
        <div style={{ ...font(500, 12, worker.headline ? COLORS.secondary : COLORS.muted), marginTop: 2 }}>
          {worker.headline || (worker.verified ? "Kimliği doğrulanmış çalışan" : "Çalışan")}
        </div>
        <div className="flex flex-wrap items-center justify-center gap-1.5 mt-2">
          {worker.location && (
            <Chip tint={COLORS.bg} color={COLORS.muted}>
              <MapPin size={11} /> {worker.location}
            </Chip>
          )}
          {worker.verified && worker.headline && (
            <Chip tint="rgba(37,99,235,0.1)" color={COLORS.primary}>
              <BadgeCheck size={11} /> Doğrulanmış
            </Chip>
          )}
          {since && (
            <Chip tint={COLORS.bg} color={COLORS.muted}>
              <CalendarDays size={11} /> {since} itibarıyla üye
            </Chip>
          )}
        </div>
      </div>

      <div className="flex gap-2 mt-4">
        <Stat icon={Briefcase} value={String(worker.completedJobs)} label="Onaylı İş" color={COLORS.primary} />
        <Stat
          icon={Star}
          value={reviewsLoading ? "…" : summary.count ? formatRating(summary.average) : "–"}
          label={summary.count ? `${summary.count} yorum` : "Puan"}
          color={COLORS.accent}
        />
        <Stat icon={Award} value={String(worker.badgeCount)} label="Rozet" color={COLORS.accent} />
        {fitScore !== undefined && <Stat icon={Sparkle} value={`%${fitScore}`} label="Uygunluk" color={COLORS.success} />}
      </div>

      <div className="mt-4">
        <div style={{ ...font(600, 13), marginBottom: 4 }}>Hakkında</div>
        <div style={{ ...font(400, 12, worker.bio.trim() ? COLORS.muted : COLORS.textLight), lineHeight: 1.7, whiteSpace: "pre-wrap" }}>
          {worker.bio.trim() || "Bu çalışan henüz kendini tanıtan bir yazı eklemedi."}
        </div>
      </div>

      <div className="mt-4">
        <div style={{ ...font(600, 13), marginBottom: 6 }}>Yetenekler</div>
        {worker.skills.length === 0 ? (
          <div style={font(400, 12, COLORS.textLight)}>Henüz yetenek eklenmedi.</div>
        ) : (
          <div className="flex flex-wrap gap-1.5">
            {worker.skills.map((s) => (
              <Chip key={s} tint="rgba(37,99,235,0.1)" color={COLORS.primary}>
                {s}
              </Chip>
            ))}
          </div>
        )}
      </div>

      <div className="mt-4">
        <div style={{ ...font(600, 13), marginBottom: 6 }}>Sektör Deneyimi</div>
        {experienceEntries.length === 0 ? (
          <div style={font(400, 12, COLORS.textLight)}>Platformda henüz onaylanmış işi yok.</div>
        ) : (
          <div className="flex flex-wrap gap-1.5">
            {experienceEntries.map(([category, count]) => (
              <Chip key={category} tint="rgba(16,185,129,0.12)" color={COLORS.success}>
                {category} · {count} iş
              </Chip>
            ))}
          </div>
        )}
      </div>

      <div className="mt-4">
        <div style={{ ...font(600, 13), marginBottom: 6 }}>Değerlendirmeler</div>
        <ReviewList
          reviews={reviews}
          loading={reviewsLoading}
          error={reviewsError}
          emptyText="Bu çalışan henüz platformda değerlendirilmedi."
        />
      </div>

      {badges.length > 0 && (
        <div className="mt-4 mb-1">
          <div style={{ ...font(600, 13), marginBottom: 6 }}>Rozet Vitrini</div>
          <div className="flex flex-col gap-2">
            {badges.map((b) => {
              const Icon = b.icon;
              return (
                <div key={b.id} className="rounded-2xl border p-2.5 flex items-center gap-2.5" style={{ background: COLORS.bg, borderColor: COLORS.border }}>
                  <span className="w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0" style={{ background: b.gradient }}>
                    <Icon size={15} color="#FFFFFF" />
                  </span>
                  <div className="min-w-0">
                    <div style={font(600, 12)}>{b.title}</div>
                    <div className="truncate" style={font(400, 10, COLORS.muted)}>
                      {b.desc}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      <div className="mt-4 flex flex-wrap items-center justify-center gap-x-4">
        <ReportButton targetType="profile" targetId={worker.id} ownerId={worker.id} subject={worker.name} label="Bu profili şikayet et" />
        {/* Engellenince kart listeden anında kalkar; pencere de kapanır. */}
        <BlockUserButton userId={worker.id} name={worker.name} onBlocked={onClose} />
      </div>
    </BottomSheet>
  );
}
