import { CheckCircle2, Mail, Shield } from "lucide-react";
import { COLORS } from "@/lib/theme";
import { SUPPORT_EMAIL } from "@/lib/config";
import { SubScreenHeader } from "@/components/settings/SubScreenHeader";
import { StatusBar } from "@/components/ui/StatusBar";

// Doğrulama şu an ekip tarafından elle yapılır (yönetici "verified" alanını işaretler).
// Otomatik belge/e-Devlet doğrulaması back-end aşamasında bu ekrana bağlanacak.
export function IdentityVerificationScreen({ verified, onBack }: { verified: boolean; onBack: () => void }) {
  return (
    <div className="w-full h-full flex flex-col md:px-24" style={{ background: COLORS.bg }}>
      <StatusBar />
      <SubScreenHeader title="Kimlik Doğrulama" onBack={onBack} />
      {/* Optik ortalama için negatif üst margin yerine alt boşluk: negatif margin içeriği başlığın üstüne bindirip geri butonunun tıklamasını yutuyordu. */}
      <div className="flex-1 flex flex-col items-center justify-center px-10 pb-10">
        <div className="w-24 h-24 rounded-full flex items-center justify-center mb-6" style={{ background: verified ? "rgba(16,185,129,0.15)" : "rgba(148,163,184,0.15)" }}>
          {verified ? (
            <CheckCircle2 size={56} color={COLORS.success} strokeWidth={1.6} />
          ) : (
            <Shield size={56} color={COLORS.muted} strokeWidth={1.6} />
          )}
        </div>
        <div className="text-center" style={{ fontFamily: "Poppins", fontWeight: 500, fontSize: 14, color: COLORS.secondary, lineHeight: 1.7 }}>
          {verified ? "Hesabın ekibimiz tarafından doğrulandı. Profilinde doğrulanmış rozeti görünür." : "Hesabın henüz doğrulanmadı."}
        </div>
        {!verified && (
          <>
            <div className="text-center mt-2" style={{ fontFamily: "Poppins", fontSize: 12, color: COLORS.muted, lineHeight: 1.6 }}>
              Kimlik doğrulama şu an ekibimiz tarafından elle yapılıyor. Doğrulama talebi için bize e-posta gönder.
            </div>
            <a
              href={`mailto:${SUPPORT_EMAIL}?subject=${encodeURIComponent("Kimlik doğrulama talebi")}`}
              className="mt-5 px-4 py-2.5 rounded-xl flex items-center gap-2"
              style={{ background: COLORS.primary, color: "#FFFFFF", fontFamily: "Poppins", fontWeight: 600, fontSize: 13 }}
            >
              <Mail size={15} /> Doğrulama Talep Et
            </a>
          </>
        )}
      </div>
    </div>
  );
}
