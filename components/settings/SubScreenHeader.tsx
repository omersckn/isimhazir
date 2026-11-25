import { ArrowLeft } from "lucide-react";
import { COLORS } from "@/lib/theme";

export function SubScreenHeader({ title, onBack }: { title: string; onBack: () => void }) {
  return (
    <div className="px-4 pt-1 flex items-center gap-3">
      <button onClick={onBack} className="w-9 h-9 rounded-full flex items-center justify-center flex-shrink-0 cursor-pointer border" style={{ background: COLORS.white, borderColor: COLORS.border }}>
        <ArrowLeft size={18} color={COLORS.secondary} />
      </button>
      <div style={{ fontFamily: "Poppins", fontWeight: 600, fontSize: 15, color: COLORS.secondary }}>{title}</div>
    </div>
  );
}
