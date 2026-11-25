import { useState } from "react";
import { Briefcase, User } from "lucide-react";
import { COLORS } from "@/lib/theme";
import { StatusBar } from "@/components/ui/StatusBar";

export function UserTypeScreen({ onPickWorker }: { onPickWorker: () => void }) {
  const [selected, setSelected] = useState("worker");
  return (
    <div className="w-full h-full flex flex-col overflow-y-auto md:px-40" style={{ background: COLORS.white }}>
      <StatusBar />
      <div className="px-6 pt-4">
        <div style={{ fontFamily: "Poppins", fontWeight: 700, fontSize: 20, color: COLORS.secondary }}>Kullanıcı Tipi Seçimi</div>
        <div style={{ fontFamily: "Poppins", fontWeight: 400, fontSize: 13, color: COLORS.muted, marginTop: 4 }}>Devam etmek için bir seçenek belirleyin</div>
      </div>
      <div className="flex-1 flex flex-col justify-center gap-4 px-6">
        <button
          onClick={() => setSelected("worker")}
          className="rounded-2xl p-5 flex flex-col items-center gap-3 border-2 transition cursor-pointer"
          style={{ background: selected === "worker" ? "rgba(37,99,235,0.06)" : COLORS.bg, borderColor: selected === "worker" ? COLORS.primary : COLORS.border }}
        >
          <div className="w-14 h-14 rounded-full flex items-center justify-center" style={{ background: COLORS.primary }}>
            <User size={26} color="#FFFFFF" />
          </div>
          <div style={{ fontFamily: "Poppins", fontWeight: 600, fontSize: 15, color: COLORS.secondary }}>İşçiyim</div>
          <div style={{ fontFamily: "Poppins", fontWeight: 400, fontSize: 12, color: COLORS.muted }}>İş bulmak istiyorum</div>
        </button>

        <button
          onClick={() => setSelected("employer")}
          className="rounded-2xl p-5 flex flex-col items-center gap-3 border-2 transition cursor-pointer"
          style={{ background: selected === "employer" ? "rgba(249,115,22,0.06)" : COLORS.bg, borderColor: selected === "employer" ? COLORS.accent : COLORS.border }}
        >
          <div className="w-14 h-14 rounded-full flex items-center justify-center" style={{ background: COLORS.accent }}>
            <Briefcase size={26} color="#FFFFFF" />
          </div>
          <div style={{ fontFamily: "Poppins", fontWeight: 600, fontSize: 15, color: COLORS.secondary }}>İşverenim</div>
          <div style={{ fontFamily: "Poppins", fontWeight: 400, fontSize: 12, color: COLORS.muted }}>Çalışan arıyorum</div>
        </button>
      </div>
      <div className="px-6 pb-8">
        <button
          onClick={onPickWorker}
          disabled={selected !== "worker"}
          className="w-full py-3.5 rounded-xl cursor-pointer"
          style={{ background: selected === "worker" ? COLORS.primary : COLORS.border, color: "#FFFFFF", fontFamily: "Poppins", fontWeight: 600, fontSize: 15 }}
        >
          Devam Et
        </button>
        <div className="text-center mt-2" style={{ fontFamily: "Poppins", fontSize: 11, color: COLORS.textLight }}>
          {selected === "employer" ? "İşveren akışı bu prototipte kapsam dışıdır." : "\u00A0"}
        </div>
      </div>
    </div>
  );
}
