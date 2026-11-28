import { useState } from "react";
import { CheckCircle2, ShieldAlert } from "lucide-react";
import { MIN_BIRTH_YEAR, birthDateIssue, birthDateIssueMessage, todayIso } from "@/lib/age";
import type { UserProfile } from "@/types";
import { COLORS } from "@/lib/theme";
import { SKILL_POOL } from "@/data/skills";
import { fieldLabelStyle, fieldStyle } from "@/components/settings/styles";
import { SubScreenHeader } from "@/components/settings/SubScreenHeader";
import { Avatar } from "@/components/ui/Avatar";
import { StatusBar } from "@/components/ui/StatusBar";

// Formun gönderdiği alanlar; e-posta değişikliği ayrıca onay e-postasıyla yürür.
export type ProfileFormValues = Pick<UserProfile, "name" | "email" | "phone" | "bio" | "headline" | "location"> & { birthDate: string };

export function EditProfileScreen({
  user,
  skills,
  onToggleSkill,
  onUpdateUser,
  onPickAvatar,
  onBack,
}: {
  user: UserProfile;
  skills: string[];
  onToggleSkill: (skill: string) => void;
  onUpdateUser: (values: ProfileFormValues) => Promise<boolean>;
  onPickAvatar: (file: File) => void;
  onBack: () => void;
}) {
  const [name, setName] = useState(user.name);
  const [email, setEmail] = useState(user.email);
  const [phone, setPhone] = useState(user.phone);
  const [bio, setBio] = useState(user.bio || "");
  const [headline, setHeadline] = useState(user.headline || "");
  const [location, setLocation] = useState(user.location || "");
  const [birthDate, setBirthDate] = useState<string>(user.birthDate || "");
  const [saved, setSaved] = useState(false);

  // Kayıtlı tarih boşaltılamaz; yeni/değişen tarih geçerli ve 18 yaş üstü olmalı (veritabanı da reddeder, 0019).
  const birthChanged = birthDate !== (user.birthDate || "");
  const birthIssue = birthChanged ? birthDateIssue(birthDate) : null;
  const saveDisabled = !!birthIssue;

  const handleSave = async () => {
    if (saveDisabled) return;
    const ok = await onUpdateUser({ name: name.trim() || user.name, email, phone, bio, headline, location, birthDate });
    if (ok) {
      setSaved(true);
      setTimeout(() => setSaved(false), 2200);
    }
  };

  return (
    <div className="w-full h-full flex flex-col md:px-24" style={{ background: COLORS.bg }}>
      <StatusBar />
      <SubScreenHeader title="Profili Düzenle" onBack={onBack} />

      <div className="flex-1 overflow-y-auto px-6 mt-5 pb-10">
        <div className="flex flex-col items-center mb-6">
          <Avatar name={user.name} photo={user.avatar} size={88} fontSize={30} onPick={onPickAvatar} />
          <span className="mt-3" style={{ fontFamily: "Poppins", fontWeight: 600, fontSize: 12, color: COLORS.primary }}>
            Fotoğrafı Değiştir
          </span>
        </div>

        <div className="rounded-2xl p-4 flex flex-col gap-4 border" style={{ background: COLORS.white, borderColor: COLORS.border }}>
          <div>
            <div style={fieldLabelStyle}>Ad Soyad</div>
            <input value={name} onChange={(e) => setName(e.target.value)} style={fieldStyle} />
          </div>
          <div>
            <div style={fieldLabelStyle}>E-posta</div>
            <input value={email} onChange={(e) => setEmail(e.target.value)} style={fieldStyle} />
          </div>
          <div>
            <div style={fieldLabelStyle}>Telefon Numarası</div>
            <input value={phone} onChange={(e) => setPhone(e.target.value)} style={fieldStyle} />
          </div>
          <div>
            <div style={fieldLabelStyle}>Doğum Tarihi</div>
            <input
              type="date"
              value={birthDate}
              onChange={(e) => setBirthDate(e.target.value)}
              min={`${MIN_BIRTH_YEAR}-01-01`}
              max={todayIso()}
              aria-invalid={!!birthIssue}
              style={{ ...fieldStyle, borderColor: birthIssue ? "#F59E0B" : COLORS.border }}
            />
            {birthIssue ? (
              <div role="alert" className="flex items-start gap-1.5 mt-2">
                <ShieldAlert size={13} color="#B45309" className="shrink-0" style={{ marginTop: 2 }} />
                <span style={{ fontFamily: "Poppins", fontWeight: 500, fontSize: 11, color: "#B45309", lineHeight: 1.5 }}>
                  {birthDateIssueMessage(birthIssue)}
                </span>
              </div>
            ) : (
              !user.birthDate && (
                <div className="mt-1.5" style={{ fontFamily: "Poppins", fontWeight: 400, fontSize: 11, color: COLORS.textLight, lineHeight: 1.5 }}>
                  Platform yalnızca 18 yaş ve üzeri kullanıcılar içindir. Kaydedilen doğum tarihi sonradan silinemez.
                </div>
              )
            )}
          </div>
        </div>

        <div className="rounded-2xl p-4 mt-4 flex flex-col gap-4 border" style={{ background: COLORS.white, borderColor: COLORS.border }}>
          <div style={{ fontFamily: "Poppins", fontWeight: 400, fontSize: 11, color: COLORS.textLight, lineHeight: 1.5, marginBottom: -6 }}>
            Bu bilgiler işverenlerin İşçiler listesinde ve profil kartında görünür.
          </div>
          <div>
            <div style={fieldLabelStyle}>Unvan / Kısa Özet</div>
            <input
              value={headline}
              onChange={(e) => setHeadline(e.target.value.slice(0, 80))}
              placeholder="Örn: Deneyimli garson, hafta sonu müsait"
              style={fieldStyle}
            />
          </div>
          <div>
            <div style={fieldLabelStyle}>Konum</div>
            <input
              value={location}
              onChange={(e) => setLocation(e.target.value.slice(0, 80))}
              placeholder="Örn: Kadıköy, İstanbul"
              style={fieldStyle}
            />
          </div>
        </div>

        <div className="rounded-2xl p-4 mt-4 border" style={{ background: COLORS.white, borderColor: COLORS.border }}>
          <div className="flex items-center justify-between mb-1">
            <span style={{ fontFamily: "Poppins", fontWeight: 600, fontSize: 12, color: COLORS.secondary }}>Sektörel Yetenekler</span>
            <span style={{ fontFamily: "Poppins", fontWeight: 500, fontSize: 11, color: COLORS.textLight }}>{skills.length} seçili</span>
          </div>
          <div style={{ fontFamily: "Poppins", fontWeight: 400, fontSize: 11, color: COLORS.textLight, marginBottom: 12, lineHeight: 1.5 }}>
            Sana uyan yetenekleri seçmek için üzerlerine dokun. Tekrar dokunarak kaldırabilirsin.
          </div>
          <div className="flex flex-wrap gap-2">
            {SKILL_POOL.map((skill) => {
              const active = skills.includes(skill);
              return (
                <button
                  key={skill}
                  onClick={() => onToggleSkill(skill)}
                  className="px-3 py-1.5 rounded-full flex items-center gap-1.5 cursor-pointer transition"
                  style={{
                    background: active ? COLORS.primary : "rgba(37,99,235,0.08)",
                    color: active ? "#FFFFFF" : COLORS.primary,
                    fontFamily: "Poppins",
                    fontWeight: 600,
                    fontSize: 11,
                    border: active ? `1px solid ${COLORS.primary}` : "1px solid transparent",
                  }}
                >
                  {active && <CheckCircle2 size={12} color="#FFFFFF" />}
                  {skill}
                </button>
              );
            })}
          </div>
        </div>

        <div className="rounded-2xl p-4 mt-4 border" style={{ background: COLORS.white, borderColor: COLORS.border }}>
          <div style={fieldLabelStyle}>Hakkımda / Mini CV</div>
          <div style={{ fontFamily: "Poppins", fontWeight: 400, fontSize: 11, color: COLORS.textLight, marginBottom: 8, lineHeight: 1.5 }}>
            Deneyimini, çalışma tercihlerini ve kendini işverenlere nasıl tanıtmak istediğini serbestçe yaz.
          </div>
          <textarea
            value={bio}
            onChange={(e) => setBio(e.target.value)}
            rows={7}
            placeholder="Örn: 2 yıldır saha ve müşteri hizmetleri alanında çalışıyorum, hızlı öğrenen ve dakik bir ekip arkadaşıyım..."
            style={{ ...fieldStyle, resize: "none", lineHeight: 1.6, minHeight: 140 }}
          />
        </div>

        <button
          onClick={handleSave}
          disabled={saveDisabled}
          className={`w-full py-3.5 rounded-xl mt-5 ${saveDisabled ? "cursor-not-allowed" : "cursor-pointer"}`}
          style={{ background: COLORS.primary, color: "#FFFFFF", fontFamily: "Poppins", fontWeight: 600, fontSize: 15, opacity: saveDisabled ? 0.5 : 1 }}
        >
          Kaydet
        </button>
        {saved && (
          <div className="flex items-center justify-center gap-1.5 mt-3">
            <CheckCircle2 size={14} color={COLORS.success} />
            <span style={{ fontFamily: "Poppins", fontWeight: 500, fontSize: 12, color: COLORS.success }}>Değişiklikleriniz kaydedildi</span>
          </div>
        )}
      </div>
    </div>
  );
}
