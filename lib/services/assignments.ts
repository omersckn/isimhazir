import { getSupabase } from "@/lib/supabase/client";
import { isSchemaOutdatedError } from "@/lib/services/errors";
import type { AssignmentSummaryRow, CheckInResult, PaymentCardRow } from "@/types/database";
import type { CardBrand, JobAssignment, PaymentCard } from "@/types";

// ---------------------------------------------------------------------------
// İş kayıtları (0011): işe geliş, teslim, onay ve ödeme
// ---------------------------------------------------------------------------

function toAssignment(row: AssignmentSummaryRow): JobAssignment {
  return {
    id: row.id,
    applicationId: row.application_id,
    jobId: row.job_id,
    jobTitle: row.job_title,
    jobCompany: row.job_company,
    jobLocation: row.job_location,
    jobHours: row.job_hours,
    jobDate: row.job_date_label,
    workerId: row.worker_id,
    workerName: row.worker_name,
    workerAvatar: row.worker_avatar,
    employerId: row.employer_id,
    viewerRole: row.viewer_role,
    checkInCode: row.check_in_code,
    checkedInAt: row.checked_in_at,
    checkInVerifiedAt: row.check_in_verified_at,
    workCompletedAt: row.work_completed_at,
    workApprovedAt: row.work_approved_at,
    issueNote: row.issue_note,
    disputedAt: row.disputed_at,
    amount: row.amount,
    payoutStatus: row.payout_status,
    cardBrand: row.card_brand,
    cardLast4: row.card_last4,
    paidAt: row.paid_at,
    payoutRef: row.payout_ref,
  };
}

// Kullanıcının işçi veya işveren olarak taraf olduğu iş kayıtları (RPC, security definer; giriş kodu yalnızca işverene döner).
export async function listMyAssignments(): Promise<JobAssignment[]> {
  const { data, error } = await getSupabase().rpc("list_my_assignments");
  if (error) throw error;
  return (data as AssignmentSummaryRow[]).map(toAssignment);
}

// İşçi: "İşe Geldim". Kod girilirse geliş anında doğrulanır; boşsa işveren onayı beklenir.
// 0013: yanlış kod/kilit durumu sonuç nesnesiyle döner (5 yanlışta 15 dk kilit, 10 yanlışta kodla giriş kapanır);
// burada hata olarak fırlatılır ki arayüz sunucunun mesajını göstersin.
export async function workerCheckIn(assignmentId: number, code?: string): Promise<void> {
  const trimmed = code?.replace(/\D/g, "") ?? "";
  const { data, error } = await getSupabase().rpc("worker_check_in", { p_assignment_id: assignmentId, p_code: trimmed || null });
  if (error) throw error;
  // 0013 öncesi veritabanında fonksiyon void döner (data null): eski davranış.
  const result = data as CheckInResult | null;
  if (result && !result.ok) throw { code: "22023", message: result.error ?? "Giriş kodu doğrulanamadı" };
}

export async function workerCompleteWork(assignmentId: number): Promise<void> {
  const { error } = await getSupabase().rpc("worker_complete_work", { p_assignment_id: assignmentId });
  if (error) throw error;
}

export async function employerConfirmCheckIn(assignmentId: number): Promise<void> {
  const { error } = await getSupabase().rpc("employer_confirm_check_in", { p_assignment_id: assignmentId });
  if (error) throw error;
}

// "Düzgün Çalıştı / İşi Onayla": transfer kilidi açılır (ready_to_pay).
export async function employerApproveWork(assignmentId: number): Promise<void> {
  const { error } = await getSupabase().rpc("employer_approve_work", { p_assignment_id: assignmentId });
  if (error) throw error;
}

export async function employerReportIssue(assignmentId: number, note: string): Promise<void> {
  const { error } = await getSupabase().rpc("employer_report_issue", { p_assignment_id: assignmentId, p_note: note.trim().slice(0, 1000) });
  if (error) throw error;
}

// Kayıtlı kartla transfer (simülasyon; bkz. 0011). İşlem referansını döner.
export async function employerSendPayout(assignmentId: number, cardId: number): Promise<string> {
  const { data, error } = await getSupabase().rpc("employer_send_payout", { p_assignment_id: assignmentId, p_card_id: cardId });
  if (error) throw error;
  return data as string;
}

// Sunucudaki doğrulama mesajları (22023 / P0002) kullanıcıya olduğu gibi gösterilir.
export function assignmentErrorMessage(error: unknown, fallback: string): string {
  if (isSchemaOutdatedError(error)) return "Bu işlem için 0011 migration'ı gerekli";
  const e = error as { code?: string; message?: string } | null;
  if ((e?.code === "22023" || e?.code === "P0002") && e.message) return e.message;
  return fallback;
}

// İşçi tarafındaki ödeme etiketi: Doğrulama Bekleniyor → Transfer Onaylandı → Tamamlandı
export function payoutLabel(a: JobAssignment): { label: string; tint: string; color: string } {
  switch (a.payoutStatus) {
    case "paid":
      return { label: "Tamamlandı", tint: "rgba(16,185,129,0.15)", color: "var(--c-success)" };
    case "ready_to_pay":
      return { label: "Transfer Onaylandı", tint: "rgba(37,99,235,0.12)", color: "var(--c-primary)" };
    case "disputed":
      return { label: "Sorun Bildirildi", tint: "rgba(239,68,68,0.12)", color: "#EF4444" };
    default:
      return { label: "Doğrulama Bekleniyor", tint: "rgba(245,158,11,0.18)", color: "#B45309" };
  }
}

export const formatAmount = (amount: number) => `${amount.toLocaleString("tr-TR")} ₺`;

// Cüzdan işlem geçmişi: işçiye ödenmiş işler, en yeni ödeme önce.
export function paidPayouts(assignments: JobAssignment[]): JobAssignment[] {
  return assignments
    .filter((a) => a.viewerRole === "worker" && a.payoutStatus === "paid" && a.paidAt)
    .sort((x, y) => new Date(y.paidAt!).getTime() - new Date(x.paidAt!).getTime());
}

// "Geçmiş İşlerim": işverenin onayladığı (veya ödemesi yapılmış) işler, en yeni önce.
export function completedAssignments(assignments: JobAssignment[]): JobAssignment[] {
  const doneAt = (a: JobAssignment) => new Date(a.paidAt ?? a.workApprovedAt ?? 0).getTime();
  return assignments
    .filter((a) => a.viewerRole === "worker" && (a.workApprovedAt || a.payoutStatus === "paid"))
    .sort((x, y) => doneAt(y) - doneAt(x));
}

// "26 Kasım 2026, 14:32"
export const formatPaidAt = (iso: string) =>
  new Date(iso).toLocaleString("tr-TR", { day: "numeric", month: "long", year: "numeric", hour: "2-digit", minute: "2-digit" });

// ---------------------------------------------------------------------------
// Kayıtlı kartlar: kart numarasının tamamı yalnızca tarayıcıda doğrulanır, sunucuya son 4 hane gider.
// ---------------------------------------------------------------------------

function toCard(row: PaymentCardRow): PaymentCard {
  return {
    id: row.id,
    brand: row.brand,
    last4: row.last4,
    holderName: row.holder_name,
    expMonth: row.exp_month,
    expYear: row.exp_year,
  };
}

export function detectCardBrand(digits: string): CardBrand {
  if (/^4/.test(digits)) return "Visa";
  if (/^(5[1-5]|2[2-7])/.test(digits)) return "Mastercard";
  if (/^9792/.test(digits)) return "Troy";
  if (/^3[47]/.test(digits)) return "Amex";
  return "Kart";
}

// Luhn sağlama toplamı
export function isValidCardNumber(digits: string): boolean {
  if (!/^\d{13,19}$/.test(digits)) return false;
  let sum = 0;
  for (let i = 0; i < digits.length; i++) {
    let d = Number(digits[digits.length - 1 - i]);
    if (i % 2 === 1) {
      d *= 2;
      if (d > 9) d -= 9;
    }
    sum += d;
  }
  return sum % 10 === 0;
}

export const isCardExpired = (card: Pick<PaymentCard, "expMonth" | "expYear">, now = new Date()) =>
  card.expYear < now.getFullYear() || (card.expYear === now.getFullYear() && card.expMonth < now.getMonth() + 1);

export async function listMyCards(userId: string): Promise<PaymentCard[]> {
  const { data, error } = await getSupabase()
    .from("payment_cards")
    .select("*")
    .eq("user_id", userId)
    .order("created_at", { ascending: false });
  if (error) throw error;
  return data.map(toCard);
}

export class InvalidCardError extends Error {}

// Kart numarası doğrulanır ve atılır; yalnızca marka + son 4 hane + son kullanma tarihi kaydedilir. CVV istenmez.
export async function addCard(input: { number: string; holderName: string; expMonth: number; expYear: number }): Promise<PaymentCard> {
  const digits = input.number.replace(/\D/g, "");
  if (!isValidCardNumber(digits)) throw new InvalidCardError("Kart numarası geçersiz.");
  if (!(input.expMonth >= 1 && input.expMonth <= 12) || !(input.expYear >= 2000 && input.expYear <= 2100)) {
    throw new InvalidCardError("Son kullanma tarihi geçersiz.");
  }
  if (isCardExpired({ expMonth: input.expMonth, expYear: input.expYear })) throw new InvalidCardError("Kartın son kullanma tarihi geçmiş.");

  const { data, error } = await getSupabase()
    .from("payment_cards")
    .insert({
      brand: detectCardBrand(digits),
      last4: digits.slice(-4),
      holder_name: input.holderName.trim().slice(0, 80),
      exp_month: input.expMonth,
      exp_year: input.expYear,
    })
    .select("*")
    .single();
  if (error) throw error;
  return toCard(data);
}

// Kart kaydı hataları: genel bir mesaja indirgemek yerine gerçek nedeni (kod + sunucu mesajı) gösterir.
export function cardSaveErrorMessage(error: unknown): string {
  if (error instanceof InvalidCardError) return error.message;
  const e = error as { code?: string; message?: string } | null;
  // Geliştirici konsolunda ham hata da görünsün.
  console.error("payment_cards insert failed", error);
  if (isSchemaOutdatedError(error)) return "Veritabanı güncel değil: SQL Editor'de 0011 migration'ını çalıştırın.";
  switch (e?.code) {
    case "42501":
      return "Kart kaydetme izni reddedildi (42501). Çıkış yapıp tekrar giriş yap; sürerse SQL Editor'de 0011'deki payment_cards yetki ve politika satırlarını yeniden çalıştır.";
    case "23514":
      return `Kart bilgisi veritabanı kuralına uymadı (23514)${e.message ? `: ${e.message}` : ""}`;
    case "23503":
      return "Kart kaydedilemedi: hesabına ait profil bulunamadı (23503). Çıkış yapıp tekrar giriş yap.";
    default:
      return `Kart kaydedilemedi${e?.code ? ` (${e.code}${e.message ? `: ${e.message}` : ""})` : e?.message ? `: ${e.message}` : ". Bağlantını kontrol edip tekrar dene."}`;
  }
}

// Formda anlık doğrulama: kaydetmeden önce sorunlu alanı söyler (null = geçerli).
export function cardFormProblem(input: { digits: string; holder: string; expiry: string }): string | null {
  if (input.digits.length >= 13 && !isValidCardNumber(input.digits)) return "Kart numarası geçersiz (sağlama basamağı tutmuyor).";
  if (input.expiry.length === 5) {
    const [mm, yy] = input.expiry.split("/").map(Number);
    if (!(mm >= 1 && mm <= 12)) return "Ay 01–12 arasında olmalı.";
    if (isCardExpired({ expMonth: mm, expYear: 2000 + yy })) return "Kartın son kullanma tarihi geçmiş.";
  }
  if (input.holder.length > 0 && !input.holder.trim()) return "Kart üzerindeki ismi girin.";
  return null;
}

export async function deleteCard(cardId: number): Promise<void> {
  const { error } = await getSupabase().from("payment_cards").delete().eq("id", cardId);
  if (error) throw error;
}
