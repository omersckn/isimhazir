import { useState } from "react";
import { AlertTriangle, BadgeCheck, CheckCircle2, CreditCard, Hourglass, KeyRound, Loader2, Lock, ReceiptText, Star, ThumbsUp, UserCheck } from "lucide-react";
import { ReceiptSheet } from "@/components/ui/ReceiptSheet";
import type { JobAssignment, JobRating } from "@/types";
import { COLORS } from "@/lib/theme";
import { formatAmount } from "@/lib/services/assignments";
import { fieldStyle } from "@/components/settings/styles";
import { WorkSteps } from "@/components/ui/WorkSteps";
import { OutlineButton, PrimaryButton, font } from "@/components/employer/ui";
import { simLabel } from "@/components/ui/SimulationNotice";
import { IS_PAYMENT_SIMULATION } from "@/lib/config";

// Transfer kilitliyse nedeni.
export function payoutLockReason(a: JobAssignment): string | null {
  if (a.payoutStatus === "paid") return null;
  if (a.payoutStatus === "ready_to_pay") return a.amount > 0 ? null : "Kilitli: ilan ücreti okunamadı, transfer tutarı 0 ₺.";
  if (!a.checkInVerifiedAt) return "Kilitli: önce işçinin işe gelişi doğrulanmalı (giriş kodu veya “İşe Gelişi Onayla”).";
  if (a.payoutStatus === "disputed") return "Kilitli: bildirdiğin sorun çözülüp iş onaylanana kadar transfer yapılamaz.";
  return "Kilitli: iş bitince “Düzgün Çalıştı / İşi Onayla” ile işi onaylamalısın.";
}

// İş bitip onaylandıktan (veya sorun bildirildikten) sonra taraflar birbirini puanlayabilir (0012).
export function canReview(a: JobAssignment): boolean {
  return !!a.checkInVerifiedAt && (a.payoutStatus === "ready_to_pay" || a.payoutStatus === "paid" || a.payoutStatus === "disputed");
}

// İşveren: onaylanan başvurunun anlaşma sonrası takibi (Başvurular kartının içinde).
export function AssignmentPanel({
  assignment: a,
  busy,
  onConfirmCheckIn,
  onApprove,
  onReportIssue,
  onOpenPayout,
  review,
  onRate,
}: {
  assignment: JobAssignment;
  // İşverenin bu iş için işçiye verdiği puan (varsa).
  review?: JobRating;
  onRate?: () => void;
  busy: boolean;
  onConfirmCheckIn: () => void;
  onApprove: () => void;
  // true dönerse not formu kapanır.
  onReportIssue: (note: string) => Promise<boolean>;
  onOpenPayout: () => void;
}) {
  const [reporting, setReporting] = useState(false);
  const [showReceipt, setShowReceipt] = useState(false);
  const [note, setNote] = useState("");
  const paid = a.payoutStatus === "paid";
  const lockReason = payoutLockReason(a);

  const submitIssue = async () => {
    if (!note.trim()) return;
    if (await onReportIssue(note)) {
      setReporting(false);
      setNote("");
    }
  };

  return (
    <div className="rounded-2xl p-3 flex flex-col gap-3" style={{ background: COLORS.bg }}>
      <WorkSteps assignment={a} />

      {/* 1) İşe geliş */}
      {!a.checkInVerifiedAt && !paid && (
        <div className="flex flex-col gap-2">
          <div className="rounded-xl p-3 flex items-center gap-3 border" style={{ background: COLORS.white, borderColor: COLORS.border }}>
            <KeyRound size={16} color={COLORS.primary} className="flex-shrink-0" />
            <div className="flex-1 min-w-0">
              <div style={font(500, 10, COLORS.muted)}>Giriş kodu · sahada işçiye ver</div>
              <div style={{ ...font(700, 18), letterSpacing: 4 }}>{a.checkInCode ?? "------"}</div>
            </div>
          </div>
          {a.checkedInAt && (
            <div className="flex items-center gap-1.5" style={font(500, 11, "#B45309")}>
              <Hourglass size={13} /> {a.workerName.split(" ")[0]} işe geldiğini bildirdi; onayını bekliyor.
            </div>
          )}
          <OutlineButton onClick={onConfirmCheckIn} disabled={busy}>
            {busy ? <Loader2 size={14} className="animate-spin" /> : <UserCheck size={14} />} İşe Gelişi Onayla
          </OutlineButton>
        </div>
      )}

      {/* 2) İş onayı / sorun */}
      {a.checkInVerifiedAt && !paid && a.payoutStatus !== "ready_to_pay" && (
        <div className="flex flex-col gap-2">
          {a.payoutStatus === "disputed" ? (
            <div className="rounded-xl p-3 flex items-start gap-2" style={{ background: "rgba(239,68,68,0.08)" }}>
              <AlertTriangle size={14} color="#EF4444" className="flex-shrink-0 mt-0.5" />
              <div style={{ ...font(500, 11, "#EF4444"), lineHeight: 1.55, overflowWrap: "anywhere" }}>Bildirdiğin sorun: “{a.issueNote}”</div>
            </div>
          ) : (
            <div className="flex items-center gap-1.5" style={font(500, 11, a.workCompletedAt ? COLORS.success : COLORS.muted)}>
              {a.workCompletedAt ? <BadgeCheck size={13} /> : <Hourglass size={13} />}
              {a.workCompletedAt ? "İşçi işi teslim etti. Kontrol edip onayla veya sorun bildir." : "İşe geliş doğrulandı; iş sürüyor."}
            </div>
          )}

          {reporting ? (
            <div className="flex flex-col gap-2">
              <textarea
                value={note}
                onChange={(e) => setNote(e.target.value.slice(0, 1000))}
                rows={3}
                placeholder="Örn: Vardiya erken bırakıldı, görev eksik tamamlandı..."
                aria-label="Sorun açıklaması"
                style={{ ...fieldStyle, background: COLORS.white, resize: "none", lineHeight: 1.5 }}
              />
              <div className="flex gap-2">
                <OutlineButton className="flex-1" onClick={() => setReporting(false)}>
                  Vazgeç
                </OutlineButton>
                <div className="flex-1">
                  <PrimaryButton tone="danger" onClick={submitIssue} disabled={busy || !note.trim()}>
                    {busy ? <Loader2 size={14} className="animate-spin" /> : <AlertTriangle size={14} />} Bildir
                  </PrimaryButton>
                </div>
              </div>
            </div>
          ) : (
            <div className="flex gap-2">
              <button
                onClick={() => setReporting(true)}
                disabled={busy}
                className="flex-shrink-0 px-3.5 py-3 rounded-xl border-2 flex items-center justify-center gap-1.5 cursor-pointer disabled:cursor-not-allowed"
                style={{ background: COLORS.white, borderColor: "#FCA5A5", opacity: busy ? 0.6 : 1, ...font(600, 12, "#EF4444") }}
              >
                <AlertTriangle size={14} /> {a.payoutStatus === "disputed" ? "Notu Güncelle" : "Sorun Bildir"}
              </button>
              <div className="flex-1 min-w-0">
                <PrimaryButton tone="success" onClick={onApprove} disabled={busy}>
                  {busy ? <Loader2 size={14} className="animate-spin" /> : <ThumbsUp size={14} />}
                  <span className="truncate">{a.payoutStatus === "disputed" ? "Sorun Çözüldü, Onayla" : "Düzgün Çalıştı / İşi Onayla"}</span>
                </PrimaryButton>
              </div>
            </div>
          )}
        </div>
      )}

      {(a.workApprovedAt || paid) && (
        <button onClick={() => setShowReceipt(true)} className="self-start flex items-center gap-1.5 cursor-pointer" style={font(600, 11, COLORS.primary)}>
          <ReceiptText size={13} /> İş Özeti / Dekont
        </button>
      )}
      {showReceipt && <ReceiptSheet assignment={a} onClose={() => setShowReceipt(false)} />}

      {/* Değerlendirme */}
      {onRate && canReview(a) && (
        <div className="rounded-xl p-3 border flex items-center gap-2" style={{ background: COLORS.white, borderColor: COLORS.border }}>
          <Star size={15} color={COLORS.accent} fill={review ? COLORS.accent : "none"} className="flex-shrink-0" />
          <div className="flex-1 min-w-0" style={{ ...font(500, 11, review ? COLORS.secondary : COLORS.muted), lineHeight: 1.5 }}>
            {review ? `${a.workerName.split(" ")[0]} için ${review.rating}/5 verdin${review.review ? ` · “${review.review}”` : ""}` : `${a.workerName.split(" ")[0]} nasıl çalıştı? Puanın profilinde görünür.`}
          </div>
          <button onClick={onRate} className="flex-shrink-0 cursor-pointer" style={font(600, 11, COLORS.primary)}>
            {review ? "Düzenle" : "Değerlendir"}
          </button>
        </div>
      )}

      {/* 3) Transfer */}
      {paid ? (
        <div className="rounded-xl p-3 flex items-start gap-2" style={{ background: "rgba(16,185,129,0.1)" }}>
          <CheckCircle2 size={15} color={COLORS.success} className="flex-shrink-0 mt-0.5" />
          <div style={{ ...font(500, 11, COLORS.success), lineHeight: 1.55 }}>
            {formatAmount(a.amount)} {IS_PAYMENT_SIMULATION ? "test transferi kaydedildi" : "transfer edildi"} · {a.cardBrand} •••• {a.cardLast4}
            {a.payoutRef ? ` · ${a.payoutRef}` : ""}
          </div>
        </div>
      ) : (
        <div className="rounded-xl p-3 border flex flex-col gap-2" style={{ background: COLORS.white, borderColor: lockReason ? COLORS.border : "rgba(16,185,129,0.45)" }}>
          <div className="flex items-center justify-between gap-2">
            <span className="flex items-center gap-1.5" style={font(600, 12)}>
              <CreditCard size={14} color={lockReason ? COLORS.textLight : COLORS.success} /> {simLabel("Ödeme Transferi")}
            </span>
            <span style={font(700, 13, lockReason ? COLORS.muted : COLORS.success)}>{formatAmount(a.amount)}</span>
          </div>
          {lockReason && (
            <div className="flex items-start gap-1.5" style={{ ...font(500, 11, COLORS.muted), lineHeight: 1.5 }}>
              <Lock size={12} className="flex-shrink-0 mt-0.5" /> {lockReason}
            </div>
          )}
          <PrimaryButton onClick={onOpenPayout} disabled={!!lockReason || busy} tone="success">
            {lockReason ? <Lock size={14} /> : <CreditCard size={14} />} {simLabel("Kayıtlı Kart ile Transferi Gönder")}
          </PrimaryButton>
        </div>
      )}
    </div>
  );
}
