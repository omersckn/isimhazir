"use client";

import { useState } from "react";
import { CheckCircle2, Loader2 } from "lucide-react";
import { COLORS } from "@/lib/theme";
import { fieldLabelStyle, fieldStyle } from "@/components/settings/styles";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { submitDeletionRequest } from "@/lib/services/account";

const EMAIL_RE = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;

// /hesap-silme: oturum açmadan silme talebi (account_deletion_requests, 0016). Talepleri yalnızca yöneticiler görür.
export function DeletionRequestForm({ supportEmail }: { supportEmail: string }) {
  const [email, setEmail] = useState("");
  const [note, setNote] = useState("");
  const [sending, setSending] = useState(false);
  const [result, setResult] = useState<"created" | "duplicate" | null>(null);
  const [error, setError] = useState<string | null>(null);

  const valid = EMAIL_RE.test(email.trim());

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!valid || sending) return;
    setError(null);
    if (!isSupabaseConfigured) {
      setError(`Talep şu anda gönderilemiyor. Lütfen ${supportEmail} adresine yaz.`);
      return;
    }
    setSending(true);
    try {
      setResult(await submitDeletionRequest(email, note));
    } catch {
      setError(`Talep gönderilemedi. Tekrar dene veya ${supportEmail} adresine yaz.`);
    } finally {
      setSending(false);
    }
  };

  if (result) {
    return (
      <div role="status" className="rounded-2xl border p-4 flex items-start gap-3" style={{ background: COLORS.white, borderColor: COLORS.border }}>
        <CheckCircle2 size={18} color={COLORS.success} className="flex-shrink-0 mt-0.5" />
        <div style={{ fontFamily: "Poppins", fontSize: 13, color: COLORS.secondary, lineHeight: 1.6 }}>
          {result === "created"
            ? "Talebin alındı. Doğrulama için kayıtlı e-posta adresine yazacağız."
            : "Bu adres için bugün zaten bir talep aldık. Doğrulama e-postamızı bekle."}
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={submit} className="rounded-2xl border p-4 flex flex-col gap-3" style={{ background: COLORS.white, borderColor: COLORS.border }}>
      <label className="block">
        <div style={fieldLabelStyle}>Hesabına kayıtlı e-posta</div>
        <input type="email" required autoComplete="email" maxLength={254} value={email} onChange={(e) => setEmail(e.target.value)} placeholder="ornek@eposta.com" style={fieldStyle} />
      </label>
      <label className="block">
        <div style={fieldLabelStyle}>Not (isteğe bağlı)</div>
        <textarea value={note} onChange={(e) => setNote(e.target.value)} maxLength={1000} rows={3} placeholder="Örn. telefonumu kaybettim, uygulamaya giremiyorum" style={{ ...fieldStyle, resize: "vertical" }} />
      </label>
      {error && (
        <div role="alert" style={{ fontFamily: "Poppins", fontSize: 12, color: "#EF4444" }}>
          {error}
        </div>
      )}
      <button
        type="submit"
        disabled={!valid || sending}
        className="w-full py-3 rounded-xl flex items-center justify-center gap-2 cursor-pointer disabled:cursor-not-allowed"
        style={{ background: "#EF4444", color: "#FFFFFF", opacity: !valid || sending ? 0.6 : 1, fontFamily: "Poppins", fontWeight: 600, fontSize: 13 }}
      >
        {sending && <Loader2 size={15} className="animate-spin" />} Silme Talebi Gönder
      </button>
    </form>
  );
}
