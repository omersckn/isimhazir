import { useEffect, useState } from "react";
import { MessageSquareQuote, Star } from "lucide-react";
import type { Review } from "@/types";
import { COLORS } from "@/lib/theme";
import { formatRating, listReviewsFor, reviewErrorMessage, summarizeReviews } from "@/lib/services/reviews";
import { Avatar } from "@/components/ui/Avatar";
import { ReportButton } from "@/components/reports/ReportSheet";
import { isHiddenUser, useBlocks } from "@/lib/services/blocks";

const font = (weight: number, size: number, color: string = COLORS.secondary) => ({ fontFamily: "Poppins", fontWeight: weight, fontSize: size, color });

export function Stars({ value, size = 12 }: { value: number; size?: number }) {
  return (
    <span className="inline-flex items-center gap-0.5" aria-label={`5 üzerinden ${formatRating(value)} yıldız`}>
      {[1, 2, 3, 4, 5].map((n) => (
        <Star key={n} size={size} color={COLORS.accent} fill={n <= Math.round(value) ? COLORS.accent : "none"} strokeWidth={1.8} />
      ))}
    </span>
  );
}

// Tek satırlık özet: ★ 4,8 (12 değerlendirme)
export function RatingInline({ reviews, emptyText = "Henüz değerlendirme yok" }: { reviews: Review[]; emptyText?: string }) {
  const { average, count } = summarizeReviews(reviews);
  if (count === 0) return <span style={font(500, 12, COLORS.textLight)}>{emptyText}</span>;
  return (
    <span className="inline-flex items-center gap-1">
      <Star size={14} color={COLORS.accent} fill={COLORS.accent} />
      <span style={font(600, 13)}>{formatRating(average)}</span>
      <span style={font(400, 12, COLORS.textLight)}>({count} değerlendirme)</span>
    </span>
  );
}

function ReviewSummaryCard({ reviews }: { reviews: Review[] }) {
  const { average, count, distribution } = summarizeReviews(reviews);
  return (
    <div className="rounded-2xl border p-3.5 flex items-center gap-4" style={{ background: COLORS.bg, borderColor: COLORS.border }}>
      <div className="flex flex-col items-center flex-shrink-0" style={{ minWidth: 72 }}>
        <div style={font(700, 26)}>{formatRating(average)}</div>
        <Stars value={average} />
        <div style={{ ...font(500, 10, COLORS.muted), marginTop: 3 }}>{count} değerlendirme</div>
      </div>
      <div className="flex-1 flex flex-col gap-1">
        {([5, 4, 3, 2, 1] as const).map((star) => {
          const n = distribution[star];
          const pct = count ? Math.round((n / count) * 100) : 0;
          return (
            <div key={star} className="flex items-center gap-2">
              <span style={{ ...font(600, 10, COLORS.muted), width: 10 }}>{star}</span>
              <div className="flex-1 h-1.5 rounded-full overflow-hidden" style={{ background: COLORS.border }}>
                <div className="h-full rounded-full" style={{ width: `${pct}%`, background: COLORS.accent }} />
              </div>
              <span style={{ ...font(500, 10, COLORS.textLight), width: 18, textAlign: "right" }}>{n}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function ReviewItem({ review }: { review: Review }) {
  const date = new Date(review.createdAt).toLocaleDateString("tr-TR", { day: "numeric", month: "long", year: "numeric" });
  return (
    <div className="rounded-2xl border p-3 flex flex-col gap-1.5" style={{ background: COLORS.white, borderColor: COLORS.border }}>
      <div className="flex items-start gap-2.5">
        <Avatar name={review.reviewerName} photo={review.reviewerAvatar} size={34} fontSize={12} />
        <div className="flex-1 min-w-0">
          <div className="flex items-center justify-between gap-2">
            <span className="truncate" style={font(600, 12)}>
              {review.reviewerName}
            </span>
            <span className="flex items-center gap-0.5 flex-shrink-0">
              <Stars value={review.rating} size={11} />
              <ReportButton targetType="review" targetId={review.id} ownerId={review.reviewerId} subject={`${review.reviewerName} · ${review.jobTitle || "İş"}`} variant="icon" />
            </span>
          </div>
          <div className="truncate" style={font(400, 10, COLORS.textLight)}>
            {review.reviewerRole === "employer" ? "İşveren" : "Çalışan"} · {review.jobTitle || "İş"} · {date}
            {review.edited ? " · düzenlendi" : ""}
          </div>
        </div>
      </div>
      {review.comment.trim() ? (
        <div style={{ ...font(400, 12, COLORS.muted), lineHeight: 1.6, whiteSpace: "pre-wrap", overflowWrap: "anywhere" }}>{review.comment}</div>
      ) : (
        <div style={font(400, 11, COLORS.textLight)}>Yorum yazılmadı, yalnızca puan verildi.</div>
      )}
    </div>
  );
}

// Özet (ortalama + dağılım) ve tüm yorumlar.
export function ReviewList({
  reviews: allReviews,
  loading = false,
  error = null,
  emptyText = "Henüz değerlendirme yok.",
}: {
  reviews: Review[];
  loading?: boolean;
  error?: string | null;
  emptyText?: string;
}) {
  // Engellenen (veya seni engelleyen) kişilerin yorumları gösterilmez (0020).
  const blocks = useBlocks();
  const reviews = blocks.hidden.size ? allReviews.filter((r) => !isHiddenUser(blocks, r.reviewerId)) : allReviews;
  if (loading) {
    return (
      <div className="flex flex-col gap-2" role="status" aria-busy="true">
        <span className="sr-only">Değerlendirmeler yükleniyor…</span>
        {[0, 1].map((i) => (
          <div key={i} className="h-20 rounded-2xl border motion-safe:animate-pulse" style={{ background: COLORS.white, borderColor: COLORS.border }} />
        ))}
      </div>
    );
  }
  if (error) return <div style={{ ...font(500, 12, "#EF4444"), lineHeight: 1.5 }}>{error}</div>;
  if (reviews.length === 0) {
    return (
      <div className="rounded-2xl border p-4 flex items-center gap-3" style={{ background: COLORS.white, borderColor: COLORS.border, borderStyle: "dashed" }}>
        <MessageSquareQuote size={20} color={COLORS.textLight} className="flex-shrink-0" />
        <span style={{ ...font(400, 12, COLORS.textLight), lineHeight: 1.5 }}>{emptyText}</span>
      </div>
    );
  }
  return (
    <div className="flex flex-col gap-2">
      <ReviewSummaryCard reviews={reviews} />
      {reviews.map((r) => (
        <ReviewItem key={r.id} review={r} />
      ))}
    </div>
  );
}

// Bir kullanıcının aldığı değerlendirmeleri yükler (profil pencereleri ve ilan detayı için).
export function useReviewsFor(userId: string | null | undefined, reloadKey = 0) {
  const [state, setState] = useState<{ key: string; reviews: Review[]; error: string | null } | null>(null);
  const key = `${userId ?? ""}:${reloadKey}`;

  useEffect(() => {
    if (!userId) return;
    let cancelled = false;
    listReviewsFor(userId)
      .then((reviews) => {
        if (!cancelled) setState({ key, reviews, error: null });
      })
      .catch((err) => {
        if (!cancelled) setState({ key, reviews: [], error: reviewErrorMessage(err, "Değerlendirmeler yüklenemedi") });
      });
    return () => {
      cancelled = true;
    };
  }, [userId, key]);

  const current = state?.key === key ? state : null;
  // Özet (ortalama/sayı) de engellenenlerin yorumları olmadan hesaplansın.
  const blocks = useBlocks();
  const all = current?.reviews ?? [];
  const reviews = blocks.hidden.size ? all.filter((r) => !isHiddenUser(blocks, r.reviewerId)) : all;
  return { reviews, error: current?.error ?? null, loading: !!userId && !current };
}
