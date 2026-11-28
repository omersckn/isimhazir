import { useState } from "react";
import { Check, Copy, Printer, ReceiptText } from "lucide-react";
import type { JobAssignment } from "@/types";
import { COLORS } from "@/lib/theme";
import { formatAmount, formatPaidAt, payoutLabel } from "@/lib/services/assignments";
import { openCv } from "@/lib/cv";
import { BottomSheet, OutlineButton, font } from "@/components/employer/ui";

const escapeHtml = (value: string) =>
  value.replace(/[&<>"']/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[ch] ?? ch);

function receiptRows(a: JobAssignment): [string, string][] {
  const rows: [string, string | null][] = [
    ["İş", a.jobTitle],
    ["İşveren", a.jobCompany],
    ["Çalışan", a.workerName],
    ["Konum", a.jobLocation],
    ["İş tarihi", a.jobDate],
    ["Çalışma saati", a.jobHours],
    ["İşe geliş", a.checkInVerifiedAt ? formatPaidAt(a.checkInVerifiedAt) : null],
    ["Teslim", a.workCompletedAt ? formatPaidAt(a.workCompletedAt) : null],
    ["İşveren onayı", a.workApprovedAt ? formatPaidAt(a.workApprovedAt) : null],
    ["Tutar", formatAmount(a.amount)],
    ["Ödeme durumu", payoutLabel(a).label],
    ["Ödeme yöntemi", a.cardBrand && a.cardLast4 ? `${a.cardBrand} •••• ${a.cardLast4}` : null],
    ["Ödeme tarihi", a.paidAt ? formatPaidAt(a.paidAt) : null],
    ["Referans", a.payoutRef ?? `İŞ-${String(a.id).padStart(6, "0")}`],
  ];
  return rows.filter((r): r is [string, string] => !!r[1]);
}

function receiptHtml(a: JobAssignment): string {
  const rows = receiptRows(a)
    .map(([k, v]) => `<tr><th>${escapeHtml(k)}</th><td>${escapeHtml(v)}</td></tr>`)
    .join("");
  return `<!doctype html><html lang="tr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>İş Özeti - ${escapeHtml(a.jobTitle)}</title>
<style>body{font-family:"Segoe UI",Roboto,Arial,sans-serif;color:#0f172a;max-width:560px;margin:0 auto;padding:24px;font-size:13px}
h1{font-size:18px;margin:0 0 4px}.sub{color:#64748b;font-size:12px;margin-bottom:16px}table{width:100%;border-collapse:collapse}
th{text-align:left;color:#64748b;font-weight:500;padding:7px 0;width:40%;border-bottom:1px solid #e2e8f0}td{padding:7px 0;border-bottom:1px solid #e2e8f0;font-weight:600}
.note{margin-top:16px;font-size:10px;color:#94a3b8}@media print{.noprint{display:none}}</style></head><body>
<div class="noprint" style="text-align:right;margin-bottom:12px"><button onclick="window.print()">Yazdır / PDF olarak kaydet</button></div>
<h1>İş Özeti / Dekont</h1><div class="sub">İşimHazır · ${escapeHtml(a.payoutRef ?? "")}</div><table>${rows}</table>
<div class="note">Ödeme altyapısı test aşamasındadır; bu belge uygulama içi kayıt özetidir, resmi fatura veya banka dekontu değildir.</div>
</body></html>`;
}

// Tamamlanan/ödenen iş kaydının sade özeti: tarih, tutar, taraflar ve referans.
export function ReceiptSheet({ assignment: a, onClose }: { assignment: JobAssignment; onClose: () => void }) {
  const [copied, setCopied] = useState(false);
  const rows = receiptRows(a);
  const status = payoutLabel(a);

  const copy = async () => {
    const text = ["İş Özeti / Dekont", ...rows.map(([k, v]) => `${k}: ${v}`)].join("\n");
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Pano izni yoksa yazdırma seçeneği kullanılabilir.
    }
  };

  return (
    <BottomSheet title="İş Özeti / Dekont" subtitle={a.payoutRef ?? "Ödeme bekleniyor"} onClose={onClose} height="85%">
      <div className="rounded-2xl border p-4 flex items-center gap-3 mb-3" style={{ background: COLORS.bg, borderColor: COLORS.border }}>
        <span className="w-10 h-10 rounded-full flex items-center justify-center flex-shrink-0" style={{ background: status.tint }}>
          <ReceiptText size={18} color={status.color} />
        </span>
        <div className="flex-1 min-w-0">
          <div className="truncate" style={font(700, 14)}>
            {a.jobTitle}
          </div>
          <div style={font(500, 11, status.color)}>{status.label}</div>
        </div>
        <div style={font(700, 16, COLORS.success)}>{formatAmount(a.amount)}</div>
      </div>

      <dl className="rounded-2xl border overflow-hidden" style={{ borderColor: COLORS.border }}>
        {rows.map(([k, v], i) => (
          <div
            key={k}
            className="flex items-start justify-between gap-3 px-3.5 py-2.5"
            style={{ background: COLORS.white, borderTop: i === 0 ? "none" : `1px solid ${COLORS.border}` }}
          >
            <dt style={font(400, 11, COLORS.muted)}>{k}</dt>
            <dd className="text-right" style={{ ...font(600, 12), overflowWrap: "anywhere" }}>
              {v}
            </dd>
          </div>
        ))}
      </dl>

      <div className="flex gap-2 mt-3 mb-1">
        <OutlineButton className="flex-1" onClick={copy}>
          {copied ? <Check size={14} color={COLORS.success} /> : <Copy size={14} />} {copied ? "Kopyalandı" : "Kopyala"}
        </OutlineButton>
        <OutlineButton className="flex-1" onClick={() => openCv(receiptHtml(a), `is-ozeti-${a.id}.html`)}>
          <Printer size={14} /> Yazdır / PDF
        </OutlineButton>
      </div>
      <div style={{ ...font(400, 10, COLORS.textLight), lineHeight: 1.5, marginTop: 6 }}>
        Ödeme altyapısı test modunda; bu özet uygulama içi kayıttır, gerçek bir ödemeyi, resmi faturayı veya banka dekontunu göstermez.
      </div>
    </BottomSheet>
  );
}
