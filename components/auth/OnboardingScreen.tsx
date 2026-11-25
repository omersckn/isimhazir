import { Briefcase } from "lucide-react";
import { COLORS } from "@/lib/theme";
import { StatusBar } from "@/components/ui/StatusBar";

export function OnboardingScreen({ onStart }: { onStart: () => void }) {
  return (
    <div className="w-full h-full flex flex-col overflow-y-auto md:px-40" style={{ background: COLORS.white }}>
      <StatusBar />
      <div className="flex-1 flex flex-col items-center justify-center px-8">
        <div className="w-44 h-44 rounded-3xl flex items-center justify-center mb-8" style={{ background: "rgba(37,99,235,0.1)" }}>
          <Briefcase size={64} color={COLORS.primary} strokeWidth={1.5} />
        </div>
        <div className="text-center" style={{ fontFamily: "Poppins", fontWeight: 700, fontSize: 21, color: COLORS.secondary, lineHeight: 1.4 }}>
          İş Bulmak Hiç Bu Kadar Kolay Olmamıştı
        </div>
        <div className="text-center mt-3" style={{ fontFamily: "Poppins", fontWeight: 400, fontSize: 13, color: COLORS.muted, lineHeight: 1.6 }}>
          Binlerce iş fırsatına kolayca ulaşın, hemen başvurun.
        </div>
      </div>
      <div className="px-6 pb-8">
        <div className="flex justify-center gap-1.5 mb-6">
          <span className="w-6 h-1.5 rounded-full" style={{ background: COLORS.primary }} />
          <span className="w-1.5 h-1.5 rounded-full" style={{ background: COLORS.border }} />
          <span className="w-1.5 h-1.5 rounded-full" style={{ background: COLORS.border }} />
        </div>
        <button
          onClick={onStart}
          className="w-full py-3.5 rounded-xl cursor-pointer"
          style={{ background: COLORS.primary, color: "#FFFFFF", fontFamily: "Poppins", fontWeight: 600, fontSize: 15 }}
        >
          Başla
        </button>
      </div>
    </div>
  );
}
