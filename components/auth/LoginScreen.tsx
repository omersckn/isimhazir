import type React from "react";
import { useState } from "react";
import { ArrowLeft, Briefcase, User, Mail, Lock, X, Phone } from "lucide-react";
import type { AccountType } from "@/types";
import { COLORS } from "@/lib/theme";
import { authErrorMessage, signIn, signUp } from "@/lib/services/auth";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { StatusBar } from "@/components/ui/StatusBar";
import { LegalSheet } from "@/components/legal/LegalSheet";
import type { LegalDocKey } from "@/data/legal";

const COPY: Record<AccountType, { title: string; subtitle: string; badge: string; namePlaceholder: string; color: string; tint: string }> = {
  worker: {
    title: "İşçi Girişi",
    subtitle: "İş bulmak için işçi hesabınla giriş yap veya yeni işçi hesabı oluştur.",
    badge: "İŞÇİ",
    namePlaceholder: "Ad Soyad",
    color: COLORS.primary,
    tint: "rgba(37,99,235,0.12)",
  },
  employer: {
    title: "İşveren Girişi",
    subtitle: "İlan açmak ve çalışan bulmak için işveren hesabınla giriş yap veya yeni işveren hesabı oluştur.",
    badge: "İŞVEREN",
    namePlaceholder: "Yetkili Ad Soyad",
    color: COLORS.accent,
    tint: "rgba(249,115,22,0.14)",
  },
};

export function LoginScreen({
  accountType,
  onBack,
  onLogin,
}: {
  accountType: AccountType;
  onBack: () => void;
  onLogin: (userId: string) => Promise<void>;
}) {
  const copy = COPY[accountType];
  const [mode, setMode] = useState<"login" | "signup">("login");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const switchMode = (next: "login" | "signup") => {
    setMode(next);
    setError("");
    setNotice("");
    setPassword("");
    setConfirmPassword("");
  };

  const validate = (trimmedEmail: string): string => {
    if (mode === "login") return !trimmedEmail || !password ? "Lütfen e-posta ve şifrenizi girin." : "";
    if (!name.trim() || !trimmedEmail || !password || !confirmPassword) return "Lütfen tüm alanları doldurun.";
    if (!/^\S+@\S+\.\S+$/.test(trimmedEmail)) return "Geçerli bir e-posta adresi girin.";
    if (password.length < 6) return "Şifre en az 6 karakter olmalıdır.";
    if (password !== confirmPassword) return "Girdiğiniz şifreler eşleşmiyor.";
    return "";
  };

  const handleSubmit = async () => {
    if (submitting || !isSupabaseConfigured) return;
    setError("");
    setNotice("");
    const trimmedEmail = email.trim().toLowerCase();

    const invalid = validate(trimmedEmail);
    if (invalid) {
      setError(invalid);
      return;
    }

    setSubmitting(true);
    try {
      const userId =
        mode === "login"
          ? await signIn(trimmedEmail, password, accountType)
          : await signUp({ name: name.trim(), email: trimmedEmail, phone: phone.trim(), password, accountType });
      if (userId) {
        await onLogin(userId);
      } else {
        switchMode("login");
        setNotice("Doğrulama bağlantısı e-posta adresinize gönderildi. Onayladıktan sonra giriş yapın.");
      }
    } catch (err) {
      setError(authErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  const [legalDoc, setLegalDoc] = useState<LegalDocKey | null>(null);
  const legalLink = (key: LegalDocKey, label: string) => (
    <button type="button" onClick={() => setLegalDoc(key)} className="cursor-pointer underline" style={{ fontWeight: 600, color: copy.color }}>
      {label}
    </button>
  );

  const handleEnter = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.nativeEvent.isComposing) handleSubmit();
  };

  return (
    <div className="w-full h-full flex flex-col overflow-y-auto md:px-40 [@media(max-height:640px)]:[&>*]:shrink-0" style={{ background: COLORS.white }}>
      <StatusBar />
      <div className="px-6 pt-3 flex items-center justify-between">
        <button
          onClick={onBack}
          aria-label="Hesap tipi seçimine dön"
          className="w-9 h-9 rounded-full flex items-center justify-center cursor-pointer border"
          style={{ background: COLORS.white, borderColor: COLORS.border }}
        >
          <ArrowLeft size={18} color={COLORS.secondary} />
        </button>
        <span className="px-2.5 py-1 rounded-full flex items-center gap-1" style={{ background: copy.tint, color: copy.color, fontFamily: "Poppins", fontWeight: 700, fontSize: 10 }}>
          {accountType === "employer" ? <Briefcase size={11} /> : <User size={11} />} {copy.badge}
        </span>
      </div>
      <div className="px-6 pt-4">
        <div style={{ fontFamily: "Poppins", fontWeight: 700, fontSize: 22, color: COLORS.secondary }}>{copy.title}</div>
        <div style={{ fontFamily: "Poppins", fontWeight: 400, fontSize: 13, color: COLORS.muted, marginTop: 4, lineHeight: 1.5 }}>{copy.subtitle}</div>
      </div>

      <div className="px-6 mt-5">
        <div className="flex rounded-xl p-1 border" style={{ background: COLORS.bg, borderColor: COLORS.border }}>
          {(["login", "signup"] as const).map((m) => (
            <button
              key={m}
              onClick={() => switchMode(m)}
              className="flex-1 py-2.5 rounded-lg cursor-pointer transition"
              style={{
                background: mode === m ? COLORS.white : "transparent",
                boxShadow: mode === m ? "0 1px 3px rgba(0,0,0,0.10)" : "none",
                fontFamily: "Poppins",
                fontWeight: 600,
                fontSize: 13,
                color: mode === m ? copy.color : COLORS.textLight,
              }}
            >
              {m === "login" ? "Giriş Yap" : "Kayıt Ol"}
            </button>
          ))}
        </div>
      </div>

      <div className="px-6 mt-5 flex-1 overflow-y-auto no-scrollbar [@media(max-height:640px)]:flex-none [@media(max-height:640px)]:overflow-visible">
        <div className="flex flex-col gap-3">
          {mode === "signup" && (
            <div className="flex items-center gap-2 rounded-xl px-4 py-3 border" style={{ background: COLORS.bg, borderColor: COLORS.border }}>
              <User size={16} color={COLORS.textLight} />
              <input
                value={name}
                onChange={(e) => setName(e.target.value)}
                onKeyDown={handleEnter}
                placeholder={copy.namePlaceholder}
                className="flex-1 bg-transparent outline-none w-full"
                style={{ fontFamily: "Poppins", fontSize: 13, color: COLORS.secondary }}
              />
            </div>
          )}

          <div className="flex items-center gap-2 rounded-xl px-4 py-3 border" style={{ background: COLORS.bg, borderColor: COLORS.border }}>
            <Mail size={16} color={COLORS.textLight} />
            <input
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              onKeyDown={handleEnter}
              placeholder="E-Posta Adresi"
              type="email"
              autoCapitalize="none"
              className="flex-1 bg-transparent outline-none w-full"
              style={{ fontFamily: "Poppins", fontSize: 13, color: COLORS.secondary }}
            />
          </div>

          {mode === "signup" && (
            <div className="flex items-center gap-2 rounded-xl px-4 py-3 border" style={{ background: COLORS.bg, borderColor: COLORS.border }}>
              <Phone size={16} color={COLORS.textLight} />
              <input
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                onKeyDown={handleEnter}
                placeholder="Telefon Numarası (opsiyonel)"
                className="flex-1 bg-transparent outline-none w-full"
                style={{ fontFamily: "Poppins", fontSize: 13, color: COLORS.secondary }}
              />
            </div>
          )}

          <div className="flex items-center gap-2 rounded-xl px-4 py-3 border" style={{ background: COLORS.bg, borderColor: COLORS.border }}>
            <Lock size={16} color={COLORS.textLight} />
            <input
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              onKeyDown={handleEnter}
              placeholder="Şifre"
              type="password"
              className="flex-1 bg-transparent outline-none w-full"
              style={{ fontFamily: "Poppins", fontSize: 13, color: COLORS.secondary }}
            />
          </div>

          {mode === "signup" && (
            <div className="flex items-center gap-2 rounded-xl px-4 py-3 border" style={{ background: COLORS.bg, borderColor: COLORS.border }}>
              <Lock size={16} color={COLORS.textLight} />
              <input
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                onKeyDown={handleEnter}
                placeholder="Şifre Tekrar"
                type="password"
                className="flex-1 bg-transparent outline-none w-full"
                style={{ fontFamily: "Poppins", fontSize: 13, color: COLORS.secondary }}
              />
            </div>
          )}

          {error && (
            <div className="rounded-xl px-4 py-3 flex items-center gap-2" style={{ background: "rgba(239,68,68,0.1)", border: "1px solid #FECACA" }}>
              <X size={14} color="#EF4444" strokeWidth={2.5} />
              <span style={{ fontFamily: "Poppins", fontSize: 12, color: "#EF4444", fontWeight: 500, lineHeight: 1.4 }}>{error}</span>
            </div>
          )}

          {notice && (
            <div className="rounded-xl px-4 py-3 border" style={{ background: "rgba(16,185,129,0.1)", borderColor: COLORS.success }}>
              <span style={{ fontFamily: "Poppins", fontSize: 12, color: COLORS.success, fontWeight: 500, lineHeight: 1.4 }}>{notice}</span>
            </div>
          )}

          {!isSupabaseConfigured && (
            <div className="rounded-xl px-4 py-3 border" style={{ background: COLORS.bg, borderColor: COLORS.accent }}>
              <span style={{ fontFamily: "Poppins", fontSize: 12, color: COLORS.accent, fontWeight: 500, lineHeight: 1.4 }}>
                Sunucu bağlantısı yapılandırılmamış. Kurulum için README dosyasına bakın.
              </span>
            </div>
          )}
        </div>
      </div>

      <div className="px-6 pb-8 pt-3">
        <button
          onClick={handleSubmit}
          disabled={submitting || !isSupabaseConfigured}
          className="w-full py-3.5 rounded-xl cursor-pointer"
          style={{ background: copy.color, color: "#FFFFFF", fontFamily: "Poppins", fontWeight: 600, fontSize: 15, opacity: submitting || !isSupabaseConfigured ? 0.7 : 1 }}
        >
          {submitting ? "Lütfen bekleyin..." : mode === "login" ? "Giriş Yap" : accountType === "employer" ? "İşveren Hesabı Oluştur" : "İşçi Hesabı Oluştur"}
        </button>
        <div className="mt-3 text-center" style={{ fontFamily: "Poppins", fontSize: 11, color: COLORS.muted, lineHeight: 1.6 }}>
          {mode === "signup" ? (
            <>
              Hesap oluşturarak {legalLink("terms", "Kullanım Koşulları")}&apos;nı kabul etmiş, {legalLink("kvkk", "KVKK Aydınlatma Metni")} ve{" "}
              {legalLink("privacy", "Gizlilik Politikası")}&apos;nı okumuş olursun.
            </>
          ) : (
            <>
              {legalLink("terms", "Kullanım Koşulları")} · {legalLink("privacy", "Gizlilik")} · {legalLink("kvkk", "KVKK")}
            </>
          )}
        </div>
        <button onClick={onBack} className="w-full mt-3 cursor-pointer" style={{ fontFamily: "Poppins", fontSize: 12, color: COLORS.muted }}>
          {accountType === "employer" ? "İşçi misin? " : "İşveren misin? "}
          <span style={{ fontWeight: 600, color: accountType === "employer" ? COLORS.primary : COLORS.accent }}>Hesap tipini değiştir</span>
        </button>
      </div>
      {legalDoc && <LegalSheet initial={legalDoc} onClose={() => setLegalDoc(null)} />}
    </div>
  );
}
