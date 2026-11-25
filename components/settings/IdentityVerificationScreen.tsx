import { CheckCircle2, Shield } from "lucide-react";
import { COLORS } from "@/lib/theme";
import { SubScreenHeader } from "@/components/settings/SubScreenHeader";
import { StatusBar } from "@/components/ui/StatusBar";

export function IdentityVerificationScreen({ verified, onBack }: { verified: boolean; onBack: () => void }) {
  return (
    <div className="w-full h-full flex flex-col md:px-24" style={{ background: COLORS.bg }}>
      <StatusBar />
      <SubScreenHeader title="Kimlik Doğrulama" onBack={onBack} />
      <div className="flex-1 flex flex-col items-center justify-center px-10" style={{ marginTop: -40 }}>
        <div className="w-24 h-24 rounded-full flex items-center justify-center mb-6" style={{ background: verified ? "rgba(16,185,129,0.15)" : "rgba(148,163,184,0.15)" }}>
          {verified ? (
            <CheckCircle2 size={56} color={COLORS.success} strokeWidth={1.6} />
          ) : (
            <Shield size={56} color={COLORS.muted} strokeWidth={1.6} />
          )}
        </div>
        <div className="text-center" style={{ fontFamily: "Poppins", fontWeight: 500, fontSize: 14, color: COLORS.secondary, lineHeight: 1.7 }}>
          {verified
            ? "Kimliğiniz başarıyla doğrulanmıştır. Platformda güvenle işlem yapabilirsiniz."
            : "Kimliğiniz henüz doğrulanmamıştır."}
        </div>
      </div>
    </div>
  );
}
