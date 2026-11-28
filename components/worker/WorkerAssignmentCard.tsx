import type React from "react";
import { useState } from "react";
import { AlertTriangle, BadgeCheck, Calendar, CheckCircle2, Clock, CreditCard, Hourglass, Loader2, MapPin, MapPinned, PackageCheck } from "lucide-react";
import type { JobAssignment } from "@/types";
import { COLORS } from "@/lib/theme";
import { formatAmount, payoutLabel } from "@/lib/services/assignments";
import { WorkSteps } from "@/components/ui/WorkSteps";
import { IS_PAYMENT_SIMULATION } from "@/lib/config";

const font = (weight: number, size: number, color: string = COLORS.secondary) => ({ fontFamily: "Poppins", fontWeight: weight, fontSize: size, color });

function Notice({ tone, icon: Icon, children }: { tone: "info" | "success" | "danger" | "wait"; icon: typeof Clock; children: React.ReactNode }) {
  const map = {
    info: ["rgba(37,99,235,0.08)", COLORS.primary],
    success: ["rgba(16,185,129,0.1)", COLORS.success],
    danger: ["rgba(239,68,68,0.08)", "#EF4444"],
    wait: ["rgba(245,158,11,0.12)", "#B45309"],
  } as const;
  const [bg, color] = map[tone];
  return (
    <div className="rounded-xl p-3 flex items-start gap-2" style={{ background: bg }}>
      <Icon size={15} color={color} className="flex-shrink-0 mt-0.5" />
      <div className="min-w-0" style={{ ...font(500, 11, color), lineHeight: 1.55, overflowWrap: "anywhere" }}>
        {children}
      </div>
    </div>
  );
}

// İşçi: onaylanan işin anlaşma sonrası kartı (İşe Geldim → İşi Tamamladım → ödeme durumu).
export function WorkerAssignmentCard({
  assignment: a,
  busy,
  onCheckIn,
  onComplete,
}: {
  assignment: JobAssignment;
  busy: boolean;
  onCheckIn: (code: string) => void;
  onComplete: () => void;
}) {
  const [code, setCode] = useState("");
  const status = payoutLabel(a);
  const paid = a.payoutStatus === "paid";

  return (
    <div className="w-full rounded-2xl p-4 flex flex-col gap-3 mb-3 border" style={{ background: COLORS.white, borderColor: COLORS.border, boxShadow: "0 1px 3px rgba(0,0,0,0.06)" }}>
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="truncate" style={font(600, 14)}>
            {a.jobTitle}
          </div>
          <div className="truncate" style={font(400, 12, COLORS.muted)}>
            {a.jobCompany}
          </div>
        </div>
        <span className="px-2.5 py-1 rounded-full flex-shrink-0" style={{ background: status.tint, ...font(600, 10, status.color) }}>
          {status.label}
        </span>
      </div>

      <div className="flex items-center gap-2 flex-wrap">
        <span className="px-3 py-1 rounded-full" style={{ background: "rgba(16,185,129,0.15)", ...font(600, 12, COLORS.success) }}>
          {formatAmount(a.amount)}
        </span>
        {a.jobDate && (
          <span className="flex items-center gap-1" style={font(400, 11, COLORS.muted)}>
            <Calendar size={12} color={COLORS.primary} /> {a.jobDate}
          </span>
        )}
        {a.jobHours && (
          <span className="flex items-center gap-1" style={font(400, 11, COLORS.muted)}>
            <Clock size={12} color={COLORS.primary} /> {a.jobHours}
          </span>
        )}
      </div>
      {a.jobLocation && (
        <div className="flex items-center gap-1 -mt-1.5" style={font(400, 11, COLORS.muted)}>
          <MapPin size={12} color={COLORS.primary} /> {a.jobLocation}
        </div>
      )}

      <div className="rounded-2xl p-3" style={{ background: COLORS.bg }}>
        <WorkSteps assignment={a} />
      </div>

      {/* 1) İşe geliş */}
      {!a.checkInVerifiedAt && !paid && (
        <div className="flex flex-col gap-2">
          {a.checkedInAt ? (
            <Notice tone="wait" icon={Hourglass}>
              İşe geldiğini bildirdin; işverenin onayı bekleniyor. İşveren sana giriş kodunu verdiyse aşağıya girerek hemen doğrulayabilirsin.
            </Notice>
          ) : (
            <div style={{ ...font(400, 11, COLORS.muted), lineHeight: 1.55 }}>
              İş yerine vardığında işverenden 6 haneli giriş kodunu iste. Kodu girersen gelişin anında doğrulanır; kodsuz bildirirsen işveren onaylar.
            </div>
          )}
          <div className="flex gap-2">
            <input
              value={code}
              onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
              inputMode="numeric"
              placeholder="Giriş kodu"
              aria-label="Giriş kodu"
              className="w-28 min-w-0 rounded-xl px-3 py-2.5 outline-none text-center"
              style={{ background: COLORS.bg, border: `1px solid ${COLORS.border}`, letterSpacing: 2, ...font(600, 13) }}
            />
            <button
              onClick={() => onCheckIn(code)}
              disabled={busy || (code.length > 0 && code.length < 6)}
              className="flex-1 py-2.5 rounded-xl flex items-center justify-center gap-1.5 cursor-pointer disabled:cursor-not-allowed"
              style={{ background: COLORS.primary, opacity: busy || (code.length > 0 && code.length < 6) ? 0.6 : 1, ...font(600, 12, "#FFFFFF") }}
            >
              {busy ? <Loader2 size={14} className="animate-spin" /> : <MapPinned size={14} />}
              {code.length === 6 ? "Kodla Doğrula" : a.checkedInAt ? "Tekrar Bildir" : "İşe Geldim"}
            </button>
          </div>
        </div>
      )}

      {/* 2) Teslim */}
      {a.checkInVerifiedAt && !a.workCompletedAt && !paid && (
        <div className="flex flex-col gap-2">
          <Notice tone="success" icon={BadgeCheck}>
            İşe gelişin doğrulandı. İş bittiğinde aşağıdaki butonla teslim et.
          </Notice>
          <button
            onClick={onComplete}
            disabled={busy}
            className="w-full py-3 rounded-xl flex items-center justify-center gap-2 cursor-pointer disabled:cursor-not-allowed"
            style={{ background: COLORS.success, opacity: busy ? 0.6 : 1, ...font(600, 13, "#FFFFFF") }}
          >
            {busy ? <Loader2 size={15} className="animate-spin" /> : <PackageCheck size={15} />} İşi Tamamladım
          </button>
        </div>
      )}

      {/* 3) Onay ve ödeme durumu */}
      {a.payoutStatus === "disputed" && (
        <Notice tone="danger" icon={AlertTriangle}>
          İşveren bir sorun bildirdi{a.issueNote ? `: “${a.issueNote}”` : "."} Sorun çözülüp iş onaylanana kadar transfer kilitli. Detaylar için Mesajlar&apos;dan işverene yazabilirsin.
        </Notice>
      )}
      {a.workCompletedAt && a.payoutStatus === "locked_until_verified" && (
        <Notice tone="wait" icon={Hourglass}>
          İşi teslim ettin. İşveren &quot;Düzgün Çalıştı&quot; onayını verince transfer onaylanacak.
        </Notice>
      )}
      {a.payoutStatus === "ready_to_pay" && (
        <Notice tone="info" icon={CreditCard}>
          {IS_PAYMENT_SIMULATION
            ? `İşin onaylandı. Ödeme altyapısı test modunda: ${formatAmount(a.amount)} ücreti işverenle doğrudan tahsil et; uygulama içi bakiye yalnızca kayıt amaçlıdır.`
            : `İşin onaylandı, transfer onaylandı. İşveren kayıtlı kartıyla gönderdiğinde ${formatAmount(a.amount)} cüzdanına geçecek.`}
        </Notice>
      )}
      {paid && (
        <Notice tone="success" icon={CheckCircle2}>
          {formatAmount(a.amount)} {IS_PAYMENT_SIMULATION ? "uygulama içi bakiyene kaydedildi (test)" : "cüzdanına aktarıldı"}
          {a.cardBrand && a.cardLast4 ? ` · ${a.cardBrand} •••• ${a.cardLast4}` : ""}
          {a.payoutRef ? ` · ${a.payoutRef}` : ""}
        </Notice>
      )}
    </div>
  );
}
