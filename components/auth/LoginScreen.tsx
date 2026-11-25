import type React from "react";
import { useState } from "react";
import { User, ChevronRight, Mail, Lock, X, Phone } from "lucide-react";
import { COLORS } from "@/lib/theme";
import { normalizeUserRecord, saveUsers, seedDefaultUser } from "@/lib/users";
import { StatusBar } from "@/components/ui/StatusBar";

export function LoginScreen({ onLogin }: { onLogin: (record: any) => void }) {
  const [mode, setMode] = useState<"login" | "signup">("login");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const switchMode = (next: "login" | "signup") => {
    setMode(next);
    setError("");
    setPassword("");
    setConfirmPassword("");
  };

  const quickFill = (e: string, p: string) => {
    setMode("login");
    setEmail(e);
    setPassword(p);
    setError("");
  };

  const handleSubmit = () => {
    setError("");
    const trimmedEmail = email.trim().toLowerCase();

    if (mode === "login") {
      if (!trimmedEmail || !password) {
        setError("Lütfen e-posta ve şifrenizi girin.");
        return;
      }
      const users = seedDefaultUser();
      const found = users.find((u: any) => (u.email || "").toLowerCase() === trimmedEmail);
      if (!found || found.password !== password) {
        setError("E-posta veya şifre hatalı. Lütfen tekrar deneyin.");
        return;
      }
      setSubmitting(true);
      setTimeout(() => {
        setSubmitting(false);
        onLogin(normalizeUserRecord(found));
      }, 300);
      return;
    }

    if (!name.trim() || !trimmedEmail || !password || !confirmPassword) {
      setError("Lütfen tüm alanları doldurun.");
      return;
    }
    if (!/^\S+@\S+\.\S+$/.test(trimmedEmail)) {
      setError("Geçerli bir e-posta adresi girin.");
      return;
    }
    if (password.length < 6) {
      setError("Şifre en az 6 karakter olmalıdır.");
      return;
    }
    if (password !== confirmPassword) {
      setError("Girdiğiniz şifreler eşleşmiyor.");
      return;
    }
    const users = seedDefaultUser();
    if (users.some((u: any) => (u.email || "").toLowerCase() === trimmedEmail)) {
      setError("Bu e-posta adresiyle zaten bir hesap mevcut.");
      return;
    }

    const record = normalizeUserRecord({
      name: name.trim(),
      email: trimmedEmail,
      phone: phone.trim(),
      password,
      role: trimmedEmail === "admin@isimhazir.com" ? "admin" : "worker",
      avatar: null,
      bio: "",
      skills: [],
      unlockedBadgeIds: [],
      showcasedBadgeIds: [],
      verified: false,
      balance: 0,
    });
    saveUsers([...users, record]);
    setSubmitting(true);
    setTimeout(() => {
      setSubmitting(false);
      onLogin(record);
    }, 300);
  };

  const handleEnter = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.nativeEvent.isComposing) handleSubmit();
  };

  return (
    <div className="w-full h-full flex flex-col overflow-y-auto md:px-40 [@media(max-height:640px)]:[&>*]:shrink-0" style={{ background: COLORS.white }}>
      <StatusBar />
      <div className="px-6 pt-5">
        <div style={{ fontFamily: "Poppins", fontWeight: 700, fontSize: 22, color: COLORS.secondary }}>Hoş Geldiniz!</div>
        <div style={{ fontFamily: "Poppins", fontWeight: 400, fontSize: 13, color: COLORS.muted, marginTop: 4 }}>
          Hesabınıza giriş yapın veya yeni hesap oluşturun.
        </div>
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
                color: mode === m ? COLORS.primary : COLORS.textLight,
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
                placeholder="Ad Soyad"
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

          {mode === "login" && (
            <div className="rounded-xl p-3 flex flex-col gap-2 border" style={{ background: COLORS.bg, borderColor: COLORS.border }}>
              <div style={{ fontFamily: "Poppins", fontSize: 10, color: COLORS.muted, fontWeight: 600 }}>
                HIZLI GİRİŞ (Dokunarak Doldur):
              </div>
              <button
                type="button"
                onClick={() => quickFill("omersckn7@gmail.com", "omer123")}
                className="w-full text-left px-3 py-2 rounded-lg border cursor-pointer flex items-center justify-between"
                style={{ background: COLORS.white, borderColor: COLORS.border }}
              >
                <div>
                  <div style={{ fontFamily: "Poppins", fontSize: 11, color: COLORS.primary, fontWeight: 600 }}>İşçi: Ömer Seçkin</div>
                  <div style={{ fontFamily: "Poppins", fontSize: 10, color: COLORS.muted }}>omersckn7@gmail.com / omer123</div>
                </div>
                <ChevronRight size={14} color={COLORS.primary} />
              </button>
              <button
                type="button"
                onClick={() => quickFill("admin@isimhazir.com", "admin123")}
                className="w-full text-left px-3 py-2 rounded-lg border cursor-pointer flex items-center justify-between"
                style={{ background: "rgba(239,68,68,0.06)", borderColor: "#FCA5A5" }}
              >
                <div>
                  <div style={{ fontFamily: "Poppins", fontSize: 11, color: "#EF4444", fontWeight: 700 }}>Admin: Sistem Yöneticisi</div>
                  <div style={{ fontFamily: "Poppins", fontSize: 10, color: COLORS.muted }}>admin@isimhazir.com / admin123</div>
                </div>
                <ChevronRight size={14} color="#EF4444" />
              </button>
            </div>
          )}
        </div>
      </div>

      <div className="px-6 pb-8 pt-3">
        <button
          onClick={handleSubmit}
          disabled={submitting}
          className="w-full py-3.5 rounded-xl cursor-pointer"
          style={{ background: COLORS.primary, color: "#FFFFFF", fontFamily: "Poppins", fontWeight: 600, fontSize: 15, opacity: submitting ? 0.7 : 1 }}
        >
          {submitting ? "Lütfen bekleyin..." : mode === "login" ? "Giriş Yap" : "Hesap Oluştur"}
        </button>
      </div>
    </div>
  );
}
