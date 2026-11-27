import { getSupabase } from "@/lib/supabase/client";
import { formatDayLabel } from "@/lib/utils";
import type { IncomingApplicationRow } from "@/types/database";
import type { Application, ApplicationDecision, IncomingApplication } from "@/types";

// Veritabanındaki durum değerlerinin arayüzdeki karşılıkları.
const STATUS_LABELS: Record<string, string> = {
  approved: "Kabul Edildi",
  rejected: "Reddedildi",
};

export function applicationStatusLabel(status: string): string {
  return STATUS_LABELS[status] ?? status;
}

const SELECT = "id, job_id, user_id, status, created_at, jobs(title, company)";

type ApplicationWithJob = {
  id: number;
  job_id: number;
  user_id: string;
  status: string;
  created_at: string;
  jobs: { title: string; company: string } | null;
};

function toApplication(row: ApplicationWithJob): Application {
  return {
    id: row.id,
    jobId: row.job_id,
    userId: row.user_id,
    title: row.jobs?.title ?? "Kaldırılmış ilan",
    company: row.jobs?.company ?? "",
    date: `Başvuru: ${formatDayLabel(row.created_at)}`,
    status: applicationStatusLabel(row.status),
    rawStatus: row.status,
  };
}

// Başvuru akışındaki sunucu hatalarını gerçek nedeniyle gösterir (ham hata konsola yazılır).
export function applicationErrorMessage(error: unknown, fallback: string): string {
  const e = error as { code?: string; message?: string; details?: string } | null;
  console.error("[basvuru]", e?.code ?? "kodsuz", e?.message, e?.details ?? "");
  switch (e?.code) {
    case "22023":
    case "P0002":
      if (e.message) return e.message;
      break;
    case "42501":
      return "Bu ilana başvuru yapılamıyor: ilan yayında değil, kendi ilanın ya da hesabın işveren hesabı.";
    case "23503":
      return "İlan artık mevcut değil; listeyi yenile.";
    case "PGRST301":
    case "PGRST302":
      return "Oturumun sona ermiş; çıkış yapıp tekrar giriş yap.";
  }
  if (!e?.code && /fetch|network|failed/i.test(e?.message ?? "")) return "Bağlantı kurulamadı; internetini kontrol edip tekrar dene.";
  return fallback;
}

// İşçi yalnızca bekleyen başvurusunu geri çeker; işverene bildirim gider (0014).
export async function withdrawApplication(id: number): Promise<void> {
  const { error } = await getSupabase().rpc("withdraw_application", { p_application_id: id });
  if (error) throw error;
}

// RLS yöneticiye herkesin başvurusunu gösterir; bu yüzden kullanıcıya göre ayrıca süzülür.
export async function listMyApplications(userId: string): Promise<Application[]> {
  const { data, error } = await getSupabase()
    .from("applications")
    .select(SELECT)
    .eq("user_id", userId)
    .order("created_at", { ascending: false });
  if (error) throw error;
  return (data as ApplicationWithJob[]).map(toApplication);
}

export class AlreadyAppliedError extends Error {}

// user_id (auth.uid()) ve status ('İnceleniyor') veritabanında atanır.
export async function applyToJob(jobId: number): Promise<Application> {
  const { data, error } = await getSupabase().from("applications").insert({ job_id: jobId }).select(SELECT).single();
  if (error) {
    // unique (job_id, user_id)
    if (error.code === "23505") throw new AlreadyAppliedError("Bu ilana zaten başvurdunuz.");
    throw error;
  }
  return toApplication(data as ApplicationWithJob);
}

// İşveren: kendi ilanlarına gelen başvurular, başvuranın herkese açık bilgileriyle (RPC, security definer).
export async function listIncomingApplications(): Promise<IncomingApplication[]> {
  const { data, error } = await getSupabase().rpc("list_incoming_applications");
  if (error) throw error;
  return (data as IncomingApplicationRow[]).map((row) => ({
    id: row.id,
    jobId: row.job_id,
    jobTitle: row.job_title,
    jobCategory: row.job_category,
    status: row.status,
    date: formatDayLabel(row.created_at),
    worker: {
      id: row.worker_id,
      name: row.worker_name,
      avatar: row.worker_avatar,
      headline: row.worker_headline ?? "",
      location: row.worker_location ?? "",
      bio: row.worker_bio ?? "",
      skills: row.worker_skills ?? [],
      verified: row.worker_verified,
      badgeCount: row.worker_badge_count,
      showcasedBadgeIds: row.worker_showcased_badge_ids ?? [],
      completedJobs: row.worker_completed_jobs,
      experience: row.worker_experience ?? {},
      appliedCategories: [],
      memberSince: row.worker_member_since ?? "",
    },
  }));
}

// RLS: yalnızca ilan sahibi (veya yönetici). Başvurana bildirim veritabanı tetikleyicisiyle gider (0005).
export async function updateApplicationStatus(id: number, status: ApplicationDecision): Promise<void> {
  const { data, error } = await getSupabase().from("applications").update({ status }).eq("id", id).select("id");
  if (error) throw error;
  if (data.length === 0) throw new Error("Başvuru güncellenemedi (bulunamadı veya yetki yok).");
}
