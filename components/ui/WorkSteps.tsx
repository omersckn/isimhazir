import { Check } from "lucide-react";
import type { JobAssignment } from "@/types";
import { COLORS } from "@/lib/theme";

// Anlaşma sonrası adımlar: İşe Geliş → Teslim → Onay → Ödeme. İşçi ve işveren kartlarında ortak.
export function WorkSteps({ assignment }: { assignment: JobAssignment }) {
  const a = assignment;
  const steps = [
    { label: "İşe Geliş", done: !!a.checkInVerifiedAt, partial: !!a.checkedInAt && !a.checkInVerifiedAt },
    { label: "Teslim", done: !!a.workCompletedAt, partial: false },
    { label: "Onay", done: !!a.workApprovedAt || a.payoutStatus === "paid", partial: a.payoutStatus === "disputed" },
    { label: "Ödeme", done: a.payoutStatus === "paid", partial: false },
  ];
  const activeIndex = steps.findIndex((s) => !s.done);

  return (
    <div className="flex items-start" role="list" aria-label="İş adımları">
      {steps.map((s, i) => {
        const active = i === activeIndex;
        const disputed = s.label === "Onay" && a.payoutStatus === "disputed";
        const color = s.done ? COLORS.success : disputed ? "#EF4444" : active || s.partial ? COLORS.primary : COLORS.textLight;
        return (
          <div key={s.label} role="listitem" className="flex-1 flex flex-col items-center relative">
            {i > 0 && (
              <span
                className="absolute h-0.5"
                style={{ top: 11, right: "50%", width: "100%", background: steps[i - 1].done ? COLORS.success : COLORS.border }}
              />
            )}
            <span
              className="w-6 h-6 rounded-full flex items-center justify-center relative"
              style={{
                background: s.done ? COLORS.success : COLORS.white,
                border: `2px solid ${s.done ? COLORS.success : color}`,
                zIndex: 1,
              }}
            >
              {s.done ? (
                <Check size={12} color="#FFFFFF" strokeWidth={3} />
              ) : (
                <span style={{ fontFamily: "Poppins", fontWeight: 700, fontSize: 9, color }}>{i + 1}</span>
              )}
            </span>
            <span className="mt-1 text-center" style={{ fontFamily: "Poppins", fontWeight: active || s.done ? 600 : 500, fontSize: 9, color }}>
              {s.label}
              {s.done ? "" : disputed ? " · Sorun" : s.partial ? " · Bekliyor" : ""}
            </span>
          </div>
        );
      })}
    </div>
  );
}
