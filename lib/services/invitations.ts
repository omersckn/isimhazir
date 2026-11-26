import { getSupabase } from "@/lib/supabase/client";
import { CATEGORY_SKILLS } from "@/data/categories";
import { formatDayLabel } from "@/lib/utils";
import { toJob } from "@/lib/services/jobs";
import type { InvitationStatus, JobInvitationRow, JobRow, PublicWorkerRow } from "@/types/database";
import type { JobOffer, PublicWorker } from "@/types";

function toPublicWorker(row: PublicWorkerRow): PublicWorker {
  return {
    id: row.id,
    name: row.name,
    avatar: row.avatar,
    headline: row.headline ?? "",
    location: row.location ?? "",
    bio: row.bio ?? "",
    skills: row.skills ?? [],
    verified: row.verified,
    badgeCount: row.badge_count,
    showcasedBadgeIds: row.showcased_badge_ids ?? [],
    completedJobs: row.completed_jobs,
    experience: row.experience ?? {},
    appliedCategories: row.applied_categories ?? [],
    memberSince: row.member_since,
  };
}

// 0–100: kategoriyle ilgili beceriler, o kategoride onaylanmış iş, ilgi (başvuru) ve doğrulama.
export function workerFitScore(worker: PublicWorker, category: string | null): number {
  const verifiedBonus = worker.verified ? 10 : 0;
  if (!category) {
    return Math.min(100, 40 + Math.min(worker.completedJobs, 5) * 8 + Math.min(worker.skills.length, 5) * 2 + verifiedBonus);
  }
  const related = CATEGORY_SKILLS[category] ?? [];
  const skillHits = worker.skills.filter((s) => related.includes(s)).length;
  const experience = worker.experience[category] ?? 0;
  const interested = worker.appliedCategories.includes(category) ? 10 : 0;
  return Math.min(100, 30 + skillHits * 15 + Math.min(experience, 3) * 12 + interested + verifiedBonus);
}

// Kategori seçiliyse: ilgili becerisi, o alanda deneyimi veya o alana başvurusu olan işçiler.
export function matchesCategory(worker: PublicWorker, category: string | null): boolean {
  if (!category) return true;
  const related = CATEGORY_SKILLS[category] ?? [];
  return (
    worker.skills.some((s) => related.includes(s)) ||
    (worker.experience[category] ?? 0) > 0 ||
    worker.appliedCategories.includes(category)
  );
}

// İşçi havuzu (account_type = 'worker'; yöneticiler yalnızca worker_pool_visible ise, bkz. 0008), uygunluğa göre sıralı.
// Profili boş yeni işçiler de döner. Telefon/e-posta dönmez (RPC, security definer).
export async function listActiveWorkers(category: string | null = null): Promise<PublicWorker[]> {
  const { data, error } = await getSupabase().rpc("list_workers");
  if (error) throw error;
  return (data as PublicWorkerRow[])
    .map(toPublicWorker)
    .filter((w) => matchesCategory(w, category))
    .sort((a, b) => workerFitScore(b, category) - workerFitScore(a, category));
}

export class AlreadyInvitedError extends Error {}

// RLS: yalnızca kendi aktif ilanı için. İşçiye bildirim veritabanı tetikleyicisiyle gider (0005).
export async function sendJobInvitation(input: { jobId: number; workerId: string; message: string }): Promise<void> {
  const { error } = await getSupabase()
    .from("job_invitations")
    .insert({ job_id: input.jobId, worker_id: input.workerId, message: input.message.trim().slice(0, 1000) });
  if (error) {
    // unique (job_id, worker_id)
    if (error.code === "23505") throw new AlreadyInvitedError("Bu işçi bu ilana zaten davet edildi.");
    throw error;
  }
}

// İşverenin gönderdiği davetler: arayüzde "Davet edildi" durumunu göstermek için.
export async function listSentInvitations(employerId: string): Promise<Pick<JobInvitationRow, "job_id" | "worker_id" | "status">[]> {
  const { data, error } = await getSupabase()
    .from("job_invitations")
    .select("job_id, worker_id, status")
    .eq("employer_id", employerId);
  if (error) throw error;
  return data;
}

// ---------------------------------------------------------------------------
// İşçi tarafı: Gelen Teklifler
// ---------------------------------------------------------------------------

type InvitationWithJob = {
  id: number;
  job_id: number;
  status: InvitationStatus;
  message: string;
  created_at: string;
  jobs: JobRow | null;
};

// İşçiye gelen davetler, ilan bilgileriyle; bekleyenler önce, sonra en yeni.
// RLS: yalnızca kendi davetleri; pasif ilanlar (başvurmadıysa) görünmez ve job null döner.
export async function listMyInvitations(workerId: string): Promise<JobOffer[]> {
  const { data, error } = await getSupabase()
    .from("job_invitations")
    .select("id, job_id, status, message, created_at, jobs(*)")
    .eq("worker_id", workerId)
    .order("created_at", { ascending: false });
  if (error) throw error;
  const offers = (data as unknown as InvitationWithJob[]).map((row) => ({
    id: row.id,
    jobId: row.job_id,
    status: row.status,
    message: row.message ?? "",
    date: formatDayLabel(row.created_at),
    job: row.jobs ? toJob(row.jobs) : null,
  }));
  return [...offers.filter((o) => o.status === "pending"), ...offers.filter((o) => o.status !== "pending")];
}

// Teklifi kabul eder ve aynı işlemde ilana başvurur (0009). Oluşan (veya mevcut) başvurunun id'sini döner.
export async function acceptInvitation(invitationId: number): Promise<number> {
  const { data, error } = await getSupabase().rpc("accept_job_invitation", { p_invitation_id: invitationId });
  if (error) throw error;
  return data as number;
}

// RLS ("İşçi daveti yanıtlar", 0005): yalnızca kendi daveti, yalnızca status sütunu.
export async function declineInvitation(invitationId: number): Promise<void> {
  const { data, error } = await getSupabase()
    .from("job_invitations")
    .update({ status: "declined" })
    .eq("id", invitationId)
    .select("id");
  if (error) throw error;
  if (data.length === 0) throw new Error("Teklif güncellenemedi (bulunamadı veya yetki yok).");
}
