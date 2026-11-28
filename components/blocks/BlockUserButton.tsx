import type React from "react";
import { useEffect, useState } from "react";
import { Ban, ShieldCheck, X } from "lucide-react";
import { COLORS } from "@/lib/theme";
import { BlockError, blockUser, unblockUser, useBlocks } from "@/lib/services/blocks";
import { inAppFrame, useSessionUserId } from "@/components/reports/ReportSheet";

const font = (weight: number, size: number, color: string = COLORS.secondary): React.CSSProperties => ({
  fontFamily: "Poppins",
  fontWeight: weight,
  fontSize: size,
  color,
});

const DANGER = "#EF4444";

// "Kullanıcıyı Engelle" onay penceresi (0020).
export function BlockConfirmSheet({
  userId,
  name,
  onClose,
  onBlocked,
}: {
  userId: string;
  name: string;
  onClose: () => void;
  onBlocked?: () => void;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && !busy && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose, busy]);

  const confirm = async () => {
    if (busy) return;
    setBusy(true);
    setError(null);
    try {
      await blockUser(userId);
      onClose();
      onBlocked?.();
    } catch (err) {
      setError(err instanceof BlockError ? err.message : "Kullanıcı engellenemedi. Tekrar dene.");
      setBusy(false);
    }
  };

  return inAppFrame(
    <div
      className="absolute inset-0 flex flex-col justify-end"
      style={{ background: "rgba(0,0,0,0.6)", zIndex: 96 }}
      onClick={(e) => {
        e.stopPropagation();
        if (!busy) onClose();
      }}
    >
      <div
        role="alertdialog"
        aria-modal="true"
        aria-label={`${name} engellensin mi?`}
        className="w-full max-w-xl mx-auto rounded-t-3xl px-5 pt-3 border-t flex flex-col"
        style={{ background: COLORS.white, borderColor: COLORS.border, paddingBottom: "calc(1.25rem + env(safe-area-inset-bottom, 0px))" }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="w-10 h-1.5 rounded-full mx-auto mb-3 flex-shrink-0" style={{ background: COLORS.border }} />
        <div className="flex items-start justify-between gap-3 mb-3">
          <div className="flex items-start gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0" style={{ background: "rgba(239,68,68,0.12)" }}>
              <Ban size={17} color={DANGER} />
            </div>
            <div className="min-w-0">
              <div style={font(700, 16)}>Kullanıcıyı Engelle</div>
              <div className="truncate" style={{ ...font(400, 11, COLORS.muted), marginTop: 2 }}>
                {name}
              </div>
            </div>
          </div>
          <button
            onClick={onClose}
            disabled={busy}
            aria-label="Kapat"
            className="w-8 h-8 rounded-full flex items-center justify-center cursor-pointer flex-shrink-0"
            style={{ background: COLORS.bg }}
          >
            <X size={15} color={COLORS.secondary} />
          </button>
        </div>

        <div style={{ ...font(600, 13), lineHeight: 1.5 }}>{name} engellensin mi?</div>
        <ul className="mt-2 flex flex-col gap-1.5" style={{ ...font(400, 12, COLORS.muted), lineHeight: 1.55 }}>
          <li>• Birbirinize mesaj gönderemez, yeni iş daveti veya başvuru oluşturamazsınız.</li>
          <li>• İlanları, profili, konuşmaları ve değerlendirmeleri sana gösterilmez.</li>
          <li>• Karşı tarafa bildirim gitmez. Engeli istediğin zaman Engellenen Kullanıcılar listesinden kaldırabilirsin.</li>
        </ul>

        {error && (
          <div role="alert" className="mt-3 rounded-xl px-3 py-2" style={{ background: "rgba(239,68,68,0.1)", ...font(500, 12, DANGER), lineHeight: 1.5 }}>
            {error}
          </div>
        )}

        <div className="mt-4 flex gap-2.5">
          <button
            onClick={onClose}
            disabled={busy}
            className="flex-1 py-3 rounded-xl border cursor-pointer disabled:cursor-not-allowed"
            style={{ background: COLORS.white, borderColor: COLORS.border, ...font(600, 14) }}
          >
            Vazgeç
          </button>
          <button
            onClick={confirm}
            disabled={busy}
            className="flex-1 py-3 rounded-xl cursor-pointer disabled:cursor-not-allowed"
            style={{ background: DANGER, opacity: busy ? 0.6 : 1, ...font(600, 14, "#FFFFFF") }}
          >
            {busy ? "Engelleniyor…" : "Engelle"}
          </button>
        </div>
      </div>
    </div>,
  );
}

// Tutarlı "Kullanıcıyı Engelle" tetikleyicisi. Kendi hesabında gösterilmez; zaten engelliyse
// "Engeli kaldır" olur.
export function BlockUserButton({
  userId,
  name,
  variant = "link",
  label,
  onBlocked,
  onError,
}: {
  userId: string | null | undefined;
  name: string;
  // link: metin + simge, icon: yalnızca simge (başlıklar için).
  variant?: "link" | "icon";
  label?: string;
  onBlocked?: () => void;
  onError?: (message: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const me = useSessionUserId();
  const blocks = useBlocks();
  if (!userId || (me && me === userId)) return null;
  const blockedByMe = blocks.mine.has(userId);

  const unblock = async () => {
    if (busy) return;
    setBusy(true);
    try {
      await unblockUser(userId);
    } catch (err) {
      onError?.(err instanceof BlockError ? err.message : "Engel kaldırılamadı. Tekrar dene.");
    } finally {
      setBusy(false);
    }
  };

  const onClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (blockedByMe) unblock();
    else setOpen(true);
  };

  const text = blockedByMe ? "Engeli kaldır" : (label ?? "Kullanıcıyı Engelle");
  const Icon = blockedByMe ? ShieldCheck : Ban;

  return (
    <>
      {variant === "icon" ? (
        <button
          onClick={onClick}
          disabled={busy}
          aria-label={text}
          title={text}
          className="w-7 h-7 rounded-full flex items-center justify-center cursor-pointer flex-shrink-0"
          style={{ background: "transparent" }}
        >
          <Icon size={14} color={blockedByMe ? COLORS.primary : COLORS.textLight} />
        </button>
      ) : (
        <button
          onClick={onClick}
          disabled={busy}
          className="inline-flex items-center gap-1 cursor-pointer py-1"
          style={font(500, 11, blockedByMe ? COLORS.primary : COLORS.textLight)}
        >
          <Icon size={12} />
          {busy ? "…" : text}
        </button>
      )}
      {open && <BlockConfirmSheet userId={userId} name={name} onClose={() => setOpen(false)} onBlocked={onBlocked} />}
    </>
  );
}
