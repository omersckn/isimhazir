import { getSupabase } from "@/lib/supabase/client";
import { isSchemaOutdatedError } from "@/lib/services/errors";
import type { ContentReportRow, ReportReason, ReportStatus, ReportTargetType } from "@/types/database";

export type { ReportReason, ReportStatus, ReportTargetType };

// İçerik şikayetleri (0018). Şikayet edenin kimliği, içeriğin varlığı/görünürlüğü ve sahibi
// veritabanında (tetikleyici + RLS) belirlenir; istemci yalnızca hedefi ve nedeni gönderir.

export const REPORT_DETAILS_MAX = 1000;

export const REPORT_REASONS: { value: ReportReason; label: string; hint: string }[] = [
  { value: "fraud", label: "Dolandırıcılık / sahte ödeme", hint: "Para, kimlik veya kart bilgisi istiyor, ödeme yapmıyor" },
  { value: "harassment", label: "Taciz veya tehdit", hint: "Hakaret, tehdit, ısrarlı rahatsız etme" },
  { value: "inappropriate", label: "Uygunsuz içerik", hint: "Müstehcen, şiddet içeren veya yasa dışı içerik" },
  { value: "discrimination", label: "Ayrımcılık / nefret söylemi", hint: "Cinsiyet, köken, inanç vb. nedeniyle ayrımcılık" },
  { value: "fake", label: "Sahte ilan veya profil", hint: "Gerçek olmayan iş, işletme ya da kişi" },
  { value: "spam", label: "Spam / reklam", hint: "Alakasız, tekrar eden veya tanıtım amaçlı içerik" },
  { value: "other", label: "Diğer", hint: "Lütfen kısaca açıkla" },
];

export const REPORT_REASON_LABELS: Record<ReportReason, string> = Object.fromEntries(
  REPORT_REASONS.map((r) => [r.value, r.label]),
) as Record<ReportReason, string>;

export const REPORT_TARGET_LABELS: Record<ReportTargetType, string> = {
  job: "İlan",
  message: "Mesaj",
  profile: "Profil",
  review: "Değerlendirme",
};

export const REPORT_STATUS_LABELS: Record<ReportStatus, string> = {
  pending: "Bekliyor",
  reviewed: "İncelendi",
  actioned: "İşlem yapıldı",
  dismissed: "Reddedildi",
};

export class ReportError extends Error {}

function reportErrorMessage(error: unknown): string {
  if (isSchemaOutdatedError(error)) return "Şikayet sistemi henüz etkin değil: SQL Editor'de 0018 migration'ını çalıştırın.";
  const e = error as { code?: string; hint?: string; message?: string } | null;
  if (e?.code === "23505") return "Bu içeriği zaten şikayet ettin. Ekibimiz inceliyor.";
  if (e?.hint === "report_self") return "Kendi içeriğini şikayet edemezsin.";
  if (e?.hint === "report_target_not_found") return "Bu içerik artık mevcut değil veya erişimin yok.";
  if (e?.hint === "report_rate_limited") return "Kısa sürede çok fazla şikayet gönderdin. Lütfen daha sonra tekrar dene.";
  if (e?.code === "28000") return "Şikayet göndermek için oturum açmalısın.";
  if (e?.code === "23514") return "Lütfen \"Diğer\" seçeneği için kısa bir açıklama yaz.";
  return "Şikayet gönderilemedi. Bağlantını kontrol edip tekrar dene.";
}

export async function submitReport(input: {
  targetType: ReportTargetType;
  targetId: string | number;
  reason: ReportReason;
  details?: string;
}): Promise<void> {
  const details = (input.details ?? "").trim().slice(0, REPORT_DETAILS_MAX);
  if (input.reason === "other" && details.length < 5) throw new ReportError("Lütfen \"Diğer\" seçeneği için kısa bir açıklama yaz.");
  const targetId = String(input.targetId);
  // Geçici (henüz kaydedilmemiş) mesajlar negatif id taşır.
  if (!targetId || targetId.startsWith("-")) throw new ReportError("Bu içerik henüz şikayet edilemez.");

  const { error } = await getSupabase()
    .from("content_reports")
    .insert({ target_type: input.targetType, target_id: targetId, reason: input.reason, details });
  if (error) throw new ReportError(reportErrorMessage(error));
}

// ---------------------------------------------------------------------------
// Moderatör paneli (RLS: yalnızca yöneticiler tüm kayıtları görür ve günceller)
// ---------------------------------------------------------------------------

export interface ContentReport {
  id: number;
  reporterId: string;
  targetType: ReportTargetType;
  targetId: string;
  reportedUserId: string | null;
  reason: ReportReason;
  details: string;
  snapshot: string;
  status: ReportStatus;
  moderatorNote: string;
  reviewedAt: string | null;
  createdAt: string;
}

function toReport(r: ContentReportRow): ContentReport {
  return {
    id: r.id,
    reporterId: r.reporter_id,
    targetType: r.target_type,
    targetId: r.target_id,
    reportedUserId: r.reported_user_id,
    reason: r.reason,
    details: r.details,
    snapshot: r.content_snapshot,
    status: r.status,
    moderatorNote: r.moderator_note,
    reviewedAt: r.reviewed_at,
    createdAt: r.created_at,
  };
}

export async function listReports(status: ReportStatus | "all" = "pending", limit = 100): Promise<ContentReport[]> {
  let query = getSupabase().from("content_reports").select("*").order("created_at", { ascending: false }).limit(limit);
  if (status !== "all") query = query.eq("status", status);
  const { data, error } = await query;
  if (error) throw new ReportError(reportErrorMessage(error));
  return (data ?? []).map(toReport);
}

export async function updateReportStatus(id: number, status: ReportStatus, moderatorNote?: string): Promise<ContentReport> {
  const patch: { status: ReportStatus; moderator_note?: string } = { status };
  if (moderatorNote !== undefined) patch.moderator_note = moderatorNote.trim().slice(0, 1000);
  const { data, error } = await getSupabase().from("content_reports").update(patch).eq("id", id).select("*").single();
  if (error) {
    // RLS'e takılan güncelleme satır döndürmez.
    if (error.code === "PGRST116") throw new ReportError("Bu işlem için yönetici yetkisi gerekli.");
    throw new ReportError(reportErrorMessage(error));
  }
  return toReport(data);
}
