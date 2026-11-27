import { getSupabase } from "@/lib/supabase/client";
import type { TopWorkerRow } from "@/types/database";
import type { TopWorker } from "@/types";

// İşverenlerin işçilere verdiği gerçek puanlardan liderlik tablosu (0014). Sahte veri yoktur:
// yeterli değerlendirme yoksa liste boş döner.
export async function listTopWorkers(limit = 10, minReviews = 2): Promise<TopWorker[]> {
  const { data, error } = await getSupabase().rpc("list_top_workers", { p_limit: limit, p_min_reviews: minReviews });
  if (error) throw error;
  return (data as TopWorkerRow[]).map((row) => ({
    id: row.id,
    name: row.name,
    avatar: row.avatar,
    headline: row.headline ?? "",
    showcasedBadgeIds: row.showcased_badge_ids ?? [],
    avgRating: Number(row.avg_rating),
    reviewCount: row.review_count,
    completedJobs: row.completed_jobs,
  }));
}

// "Elif Arslan" → "Elif A."
export const shortName = (name: string) => {
  const parts = name.trim().split(/\s+/);
  return parts.length > 1 ? `${parts[0]} ${parts[parts.length - 1][0]}.` : parts[0] ?? "";
};
