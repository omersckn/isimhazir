import { ChevronRight, LifeBuoy, Mail } from "lucide-react";
import { COLORS } from "@/lib/theme";
import { SUPPORT_EMAIL } from "@/lib/config";
import { SubScreenHeader } from "@/components/settings/SubScreenHeader";
import { StatusBar } from "@/components/ui/StatusBar";

// Destek kanalı şimdilik yalnızca e-posta. (Uygulama içi talep formu back-end aşamasında eklenecek.)
export function SupportCenterScreen({ onBack }: { onBack: () => void }) {
  return (
    <div className="w-full h-full flex flex-col md:px-24" style={{ background: COLORS.bg }}>
      <StatusBar />
      <SubScreenHeader title="Destek Merkezi" onBack={onBack} />
      <div className="flex-1 overflow-y-auto px-6 mt-5 pb-10">
        <div className="flex flex-col items-center text-center mt-4 mb-6">
          <div className="w-16 h-16 rounded-full flex items-center justify-center mb-3" style={{ background: "rgba(37,99,235,0.12)" }}>
            <LifeBuoy size={28} color={COLORS.primary} />
          </div>
          <div style={{ fontFamily: "Poppins", fontWeight: 700, fontSize: 15, color: COLORS.secondary }}>Size nasıl yardımcı olabiliriz?</div>
          <div style={{ fontFamily: "Poppins", fontWeight: 400, fontSize: 12, color: COLORS.muted, marginTop: 4, lineHeight: 1.6 }}>
            Sorularınız, kimlik doğrulama talepleriniz ve sorun bildirimleriniz için bize e-postayla ulaşabilirsiniz.
          </div>
        </div>

        <a
          href={`mailto:${SUPPORT_EMAIL}`}
          className="rounded-2xl border flex items-center gap-3 px-4 py-3.5"
          style={{ background: COLORS.white, borderColor: COLORS.border }}
        >
          <Mail size={16} color={COLORS.primary} />
          <span className="flex-1" style={{ fontFamily: "Poppins", fontWeight: 500, fontSize: 13, color: COLORS.secondary }}>
            {SUPPORT_EMAIL}
          </span>
          <ChevronRight size={16} color={COLORS.border} />
        </a>
      </div>
    </div>
  );
}
