import { useState } from "react";
import { Briefcase, Check, User } from "lucide-react";
import type { AccountType } from "@/types";
import { COLORS } from "@/lib/theme";
import { StatusBar } from "@/components/ui/StatusBar";

const OPTIONS: { key: AccountType; title: string; text: string; icon: typeof User; color: string; tint: string }[] = [
  { key: "worker", title: "İşçi", text: "İş bulmak ve ilanlara başvurmak istiyorum", icon: User, color: COLORS.primary, tint: "rgba(37,99,235,0.06)" },
  { key: "employer", title: "İşveren", text: "İlan açmak ve çalışan bulmak istiyorum", icon: Briefcase, color: COLORS.accent, tint: "rgba(249,115,22,0.06)" },
];

// Giriş/kayıt formundan önce hesap tipi sorulur; formdan geri dönülünce son seçim korunur.
export function UserTypeScreen({ initial = "worker", onPick }: { initial?: AccountType; onPick: (type: AccountType) => void }) {
  const [selected, setSelected] = useState<AccountType>(initial);
  const current = OPTIONS.find((o) => o.key === selected)!;

  return (
    <div className="w-full h-full flex flex-col overflow-y-auto md:px-40" style={{ background: COLORS.white }}>
      <StatusBar />
      <div className="px-6 pt-4">
        <div style={{ fontFamily: "Poppins", fontWeight: 700, fontSize: 20, color: COLORS.secondary, lineHeight: 1.35 }}>
          İşveren olarak mı yoksa işçi olarak mı oturum açmak istersin?
        </div>
        <div style={{ fontFamily: "Poppins", fontWeight: 400, fontSize: 13, color: COLORS.muted, marginTop: 6 }}>
          Seçimine göre sana özel giriş ve kayıt ekranı açılır.
        </div>
      </div>

      <div className="flex-1 flex flex-col justify-center gap-4 px-6 py-6" role="radiogroup" aria-label="Hesap tipi">
        {OPTIONS.map((o) => {
          const active = selected === o.key;
          const Icon = o.icon;
          return (
            <button
              key={o.key}
              role="radio"
              aria-checked={active}
              onClick={() => setSelected(o.key)}
              onDoubleClick={() => onPick(o.key)}
              className="relative rounded-2xl p-5 flex flex-col items-center gap-3 border-2 transition cursor-pointer"
              style={{ background: active ? o.tint : COLORS.bg, borderColor: active ? o.color : COLORS.border }}
            >
              {active && (
                <span className="absolute top-3 right-3 w-6 h-6 rounded-full flex items-center justify-center" style={{ background: o.color }}>
                  <Check size={14} color="#FFFFFF" strokeWidth={3} />
                </span>
              )}
              <div className="w-14 h-14 rounded-full flex items-center justify-center" style={{ background: o.color }}>
                <Icon size={26} color="#FFFFFF" />
              </div>
              <div style={{ fontFamily: "Poppins", fontWeight: 600, fontSize: 15, color: COLORS.secondary }}>{o.title}</div>
              <div style={{ fontFamily: "Poppins", fontWeight: 400, fontSize: 12, color: COLORS.muted }}>{o.text}</div>
            </button>
          );
        })}
      </div>

      <div className="px-6 pb-8">
        <button
          onClick={() => onPick(selected)}
          className="w-full py-3.5 rounded-xl cursor-pointer"
          style={{ background: current.color, color: "#FFFFFF", fontFamily: "Poppins", fontWeight: 600, fontSize: 15 }}
        >
          {current.title} olarak devam et
        </button>
      </div>
    </div>
  );
}
