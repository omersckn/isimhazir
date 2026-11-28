import { getSupabase } from "@/lib/supabase/client";
import { isSchemaOutdatedError, schemaOutdatedMessage } from "@/lib/services/errors";
import type { ReviewListRow } from "@/types/database";
import type { JobRating, Review } from "@/types";

// ---------------------------------------------------------------------------
// Değerlendirmeler (0012): tamamlanan iş kaydı üzerinden işçi ↔ işveren karşılıklı puan ve yorum.
// ---------------------------------------------------------------------------

function toReview(row: ReviewListRow): Review {
  return {
    id: row.id,
    assignmentId: row.assignment_id,
    reviewerId: row.reviewer_id,
    reviewerName: row.reviewer_name,
    reviewerAvatar: row.reviewer_avatar,
    reviewerRole: row.reviewer_role,
    rating: Number(row.rating),
    comment: row.comment,
    jobTitle: row.job_title,
    jobCompany: row.job_company,
    createdAt: row.created_at,
    edited: new Date(row.updated_at).getTime() - new Date(row.created_at).getTime() > 60_000,
  };
}

// Bir kullanıcının aldığı tüm değerlendirmeler (en yeni önce).
export async function listReviewsFor(userId: string): Promise<Review[]> {
  const { data, error } = await getSupabase().rpc("list_reviews", { p_user_id: userId });
  if (error) throw error;
  return (data as ReviewListRow[]).map(toReview);
}

// Kullanıcının verdiği değerlendirmeler; anahtar: iş kaydı (job_assignments) id'si.
export async function listMyGivenReviews(userId: string): Promise<Record<number, JobRating>> {
  const { data, error } = await getSupabase()
    .from("reviews")
    .select("assignment_id, rating, comment")
    .eq("reviewer_id", userId)
    .not("assignment_id", "is", null);
  if (error) throw error;
  return Object.fromEntries(data.map((r) => [r.assignment_id as number, { rating: Number(r.rating), review: r.comment }]));
}

// Aynı iş için tekrar çağrılırsa puan ve yorum güncellenir.
export async function submitReview(assignmentId: number, rating: number, comment: string): Promise<void> {
  const { error } = await getSupabase().rpc("submit_review", {
    p_assignment_id: assignmentId,
    p_rating: Math.round(rating),
    p_comment: comment.trim().slice(0, 1000),
  });
  if (error) throw error;
}

export function reviewErrorMessage(error: unknown, fallback: string): string {
  if (isSchemaOutdatedError(error)) return schemaOutdatedMessage("0012");
  const e = error as { code?: string; message?: string } | null;
  if ((e?.code === "22023" || e?.code === "P0002") && e.message) return e.message;
  return fallback;
}

export interface ReviewSummary {
  average: number;
  count: number;
  // 5 → 1 yıldız sayıları
  distribution: Record<1 | 2 | 3 | 4 | 5, number>;
}

export function summarizeReviews(reviews: Review[]): ReviewSummary {
  const distribution = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 } as ReviewSummary["distribution"];
  let total = 0;
  for (const r of reviews) {
    const star = Math.min(5, Math.max(1, Math.round(r.rating))) as 1 | 2 | 3 | 4 | 5;
    distribution[star] += 1;
    total += r.rating;
  }
  return { average: reviews.length ? total / reviews.length : 0, count: reviews.length, distribution };
}

// "4,8"
export const formatRating = (value: number) => value.toLocaleString("tr-TR", { minimumFractionDigits: 1, maximumFractionDigits: 1 });
