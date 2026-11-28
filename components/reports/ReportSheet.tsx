import type React from "react";
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { CheckCircle2, Flag, X } from "lucide-react";
import { COLORS } from "@/lib/theme";
import { getSessionUserId } from "@/lib/services/auth";
import {
  REPORT_DETAILS_MAX,
  REPORT_REASONS,
  REPORT_TARGET_LABELS,
  ReportError,
  submitReport,
  type ReportReason,
  type ReportTargetType,
} from "@/lib/services/reports";

const font = (weight: number, size: number, color: string = COLORS.secondary): React.CSSProperties => ({
  fontFamily: "Poppins",
  fontWeight: weight,
  fontSize: size,
  color,
});

const DANGER = "#EF4444";

// Uygulama çerçevesi (app/page.tsx) içinde açılır; böylece kart/sheet içindeki tetikleyiciler
// kapsayıcılarının sınırlarına hapsolmaz.
export function inAppFrame(node: React.ReactNode) {
  if (typeof document === "undefined") return null;
  const frame = document.getElementById("app-frame");
  return frame ? createPortal(node, frame) : node;
}

// Oturumdaki kullanıcının id'si (kendi içeriğinde "Şikayet Et" gösterilmez). getSession yerel
// depodan okur; hesap değişiminde eski değer kalmasın diye modül düzeyinde önbelleklenmez.
export function useSessionUserId(): string | null | undefined {
  const [id, setId] = useState<string | null | undefined>(undefined);
  useEffect(() => {
    let cancelled = false;
    getSessionUserId()
      .then((value) => {
        if (!cancelled) setId(value);
      })
      .catch(() => {
        if (!cancelled) setId(null);
      });
    return () => {
      cancelled = true;
    };
  }, []);
  return id;
}

export function ReportSheet({
  targetType,
  targetId,
  subject,
  onClose,
}: {
  targetType: ReportTargetType;
  targetId: string | number;
  // Kullanıcıya neyi şikayet ettiğini hatırlatan kısa açıklama (ilan başlığı, kişi adı…).
  subject?: string;
  onClose: () => void;
}) {
  const [reason, setReason] = useState<ReportReason | null>(null);
  const [details, setDetails] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && !sending && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose, sending]);

  const label = REPORT_TARGET_LABELS[targetType];
  const needsDetails = reason === "other";
  const canSend = !!reason && !sending && (!needsDetails || details.trim().length >= 5);

  const send = async () => {
    if (!reason || !canSend) return;
    setSending(true);
    setError(null);
    try {
      await submitReport({ targetType, targetId, reason, details });
      setDone(true);
    } catch (err) {
      setError(err instanceof ReportError ? err.message : "Şikayet gönderilemedi. Lütfen tekrar dene.");
    } finally {
      setSending(false);
    }
  };

  return inAppFrame(
    <div
      className="absolute inset-0 flex flex-col justify-end"
      style={{ background: "rgba(0,0,0,0.6)", zIndex: 95 }}
      onClick={(e) => {
        e.stopPropagation();
        if (!sending) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={`${label} şikayet et`}
        className="w-full max-w-xl mx-auto rounded-t-3xl px-5 pt-3 border-t flex flex-col"
        style={{ background: COLORS.white, borderColor: COLORS.border, maxHeight: "88%", paddingBottom: "calc(1.25rem + env(safe-area-inset-bottom, 0px))" }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="w-10 h-1.5 rounded-full mx-auto mb-3 flex-shrink-0" style={{ background: COLORS.border }} />
        <div className="flex items-start justify-between gap-3 mb-3 flex-shrink-0">
          <div className="flex items-start gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0" style={{ background: "rgba(239,68,68,0.12)" }}>
              <Flag size={17} color={DANGER} />
            </div>
            <div className="min-w-0">
              <div style={font(700, 16)}>{label} Şikayet Et</div>
              {subject && (
                <div className="truncate" style={{ ...font(400, 11, COLORS.muted), marginTop: 2 }}>
                  {subject}
                </div>
              )}
            </div>
          </div>
          <button
            onClick={onClose}
            disabled={sending}
            aria-label="Kapat"
            className="w-8 h-8 rounded-full flex items-center justify-center cursor-pointer flex-shrink-0"
            style={{ background: COLORS.bg }}
          >
            <X size={15} color={COLORS.secondary} />
          </button>
        </div>

        {done ? (
          <div className="flex flex-col items-center text-center py-6 px-2" role="status">
            <div className="w-14 h-14 rounded-full flex items-center justify-center mb-3" style={{ background: "rgba(16,185,129,0.15)" }}>
              <CheckCircle2 size={28} color={COLORS.success} />
            </div>
            <div style={font(700, 15)}>Şikayetin alındı</div>
            <div style={{ ...font(400, 12, COLORS.muted), marginTop: 6, lineHeight: 1.6 }}>
              Moderasyon ekibimiz en kısa sürede inceleyecek; kurallarımızı ihlal eden içerik kaldırılır ve gerekirse hesap kısıtlanır. Kimliğin şikayet edilen kişiyle paylaşılmaz.
            </div>
            <button
              onClick={onClose}
              className="mt-5 w-full py-3 rounded-xl cursor-pointer"
              style={{ background: COLORS.primary, color: "#FFFFFF", ...font(600, 14, "#FFFFFF") }}
            >
              Tamam
            </button>
          </div>
        ) : (
          <>
            <div className="flex-1 min-h-0 overflow-y-auto no-scrollbar flex flex-col gap-2">
              <div style={{ ...font(500, 12, COLORS.muted), lineHeight: 1.5 }}>Neden şikayet ediyorsun?</div>
              <div role="radiogroup" aria-label="Şikayet nedeni" className="flex flex-col gap-1.5">
                {REPORT_REASONS.map((r) => {
                  const selected = reason === r.value;
                  return (
                    <button
                      key={r.value}
                      role="radio"
                      aria-checked={selected}
                      onClick={() => {
                        setReason(r.value);
                        setError(null);
                      }}
                      className="w-full text-left rounded-xl border px-3 py-2.5 flex items-start gap-2.5 cursor-pointer"
                      style={{ background: selected ? "rgba(239,68,68,0.06)" : COLORS.bg, borderColor: selected ? DANGER : COLORS.border }}
                    >
                      <span
                        className="mt-0.5 w-4 h-4 rounded-full flex items-center justify-center flex-shrink-0"
                        style={{ border: `2px solid ${selected ? DANGER : COLORS.textLight}` }}
                      >
                        {selected && <span className="w-1.5 h-1.5 rounded-full" style={{ background: DANGER }} />}
                      </span>
                      <span className="min-w-0">
                        <span className="block" style={font(600, 12)}>
                          {r.label}
                        </span>
                        <span className="block" style={{ ...font(400, 10, COLORS.textLight), marginTop: 1 }}>
                          {r.hint}
                        </span>
                      </span>
                    </button>
                  );
                })}
              </div>

              <label className="flex flex-col gap-1 mt-1">
                <span style={font(500, 12, COLORS.muted)}>Açıklama {needsDetails ? "(zorunlu)" : "(isteğe bağlı)"}</span>
                <textarea
                  value={details}
                  onChange={(e) => setDetails(e.target.value.slice(0, REPORT_DETAILS_MAX))}
                  rows={3}
                  placeholder="Ne olduğunu kısaca anlat…"
                  className="w-full rounded-xl px-3 py-2.5 outline-none resize-none border"
                  style={{ background: COLORS.bg, borderColor: COLORS.border, ...font(400, 12) }}
                />
                <span className="self-end" style={font(400, 10, COLORS.textLight)}>
                  {details.length}/{REPORT_DETAILS_MAX}
                </span>
              </label>
            </div>

            {error && (
              <div role="alert" className="mt-2 rounded-xl px-3 py-2 flex-shrink-0" style={{ background: "rgba(239,68,68,0.1)", ...font(500, 12, DANGER), lineHeight: 1.5 }}>
                {error}
              </div>
            )}

            <button
              onClick={send}
              disabled={!canSend}
              className="mt-3 w-full py-3 rounded-xl cursor-pointer disabled:cursor-not-allowed flex-shrink-0"
              style={{ background: DANGER, opacity: canSend ? 1 : 0.5, ...font(600, 14, "#FFFFFF") }}
            >
              {sending ? "Gönderiliyor…" : "Şikayeti Gönder"}
            </button>
          </>
        )}
      </div>
    </div>,
  );
}

// Tutarlı "Şikayet Et" tetikleyicisi. ownerId oturumdaki kullanıcıysa hiç gösterilmez.
export function ReportButton({
  targetType,
  targetId,
  ownerId,
  subject,
  variant = "link",
  label,
}: {
  targetType: ReportTargetType;
  targetId: string | number | null | undefined;
  ownerId?: string | null;
  subject?: string;
  // link: metin + bayrak, icon: yalnızca bayrak, overlay: kapak görseli üzerinde yarı saydam yuvarlak.
  variant?: "link" | "icon" | "overlay";
  label?: string;
}) {
  const [open, setOpen] = useState(false);
  const me = useSessionUserId();
  if (targetId === null || targetId === undefined || (typeof targetId === "number" && targetId < 0)) return null;
  if (ownerId && me && ownerId === me) return null;

  const text = label ?? "Şikayet Et";
  const onClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    setOpen(true);
  };

  return (
    <>
      {variant === "overlay" ? (
        <button
          onClick={onClick}
          aria-label={`${REPORT_TARGET_LABELS[targetType]} şikayet et`}
          title={text}
          className="w-9 h-9 rounded-full flex items-center justify-center cursor-pointer"
          style={{ background: "rgba(255,255,255,0.15)" }}
        >
          <Flag size={16} color="#FFFFFF" />
        </button>
      ) : variant === "icon" ? (
        <button
          onClick={onClick}
          aria-label={`${REPORT_TARGET_LABELS[targetType]} şikayet et`}
          title={text}
          className="w-7 h-7 rounded-full flex items-center justify-center cursor-pointer flex-shrink-0"
          style={{ background: "transparent" }}
        >
          <Flag size={13} color={COLORS.textLight} />
        </button>
      ) : (
        <button onClick={onClick} className="inline-flex items-center gap-1 cursor-pointer py-1" style={font(500, 11, COLORS.textLight)}>
          <Flag size={12} />
          {text}
        </button>
      )}
      {open && <ReportSheet targetType={targetType} targetId={targetId} subject={subject} onClose={() => setOpen(false)} />}
    </>
  );
}
