import type { Job } from "@/types";
import { COLORS } from "@/lib/theme";

const PIN_POSITIONS = [
  { left: "24%", top: "30%" },
  { left: "64%", top: "20%" },
  { left: "42%", top: "64%" },
  { left: "78%", top: "56%" },
];

export function MapView({ jobs, onOpenJob }: { jobs: Job[]; onOpenJob: (job: Job) => void }) {
  const pins = jobs.slice(0, 4);
  return (
    <div className="rounded-2xl relative overflow-hidden border" style={{ height: 340, background: COLORS.bg, borderColor: COLORS.border }}>
      <svg className="absolute inset-0" width="100%" height="100%" viewBox="0 0 320 340" preserveAspectRatio="none">
        <rect width="320" height="340" fill="transparent" />
        <circle cx="270" cy="60" r="42" fill="rgba(16,185,129,0.12)" />
        <circle cx="45" cy="270" r="55" fill="rgba(16,185,129,0.12)" />
        <path d="M-10,110 Q100,90 180,120 T340,95" stroke={COLORS.border} strokeWidth="9" fill="none" />
        <path d="M-10,230 Q120,255 220,220 T340,240" stroke={COLORS.border} strokeWidth="7" fill="none" />
        <path d="M95,-10 L60,350" stroke={COLORS.border} strokeWidth="6" fill="none" />
      </svg>

      <div className="absolute" style={{ left: "50%", top: "46%", transform: "translate(-50%,-50%)" }}>
        <span className="block rounded-full" style={{ width: 14, height: 14, background: COLORS.primary, border: `3px solid ${COLORS.white}`, boxShadow: "0 0 0 6px rgba(37,99,235,0.22)" }} />
      </div>

      {pins.map((job, i) => (
        <button
          key={job.id}
          onClick={() => onOpenJob(job)}
          className="absolute flex flex-col items-center cursor-pointer"
          style={{ left: PIN_POSITIONS[i].left, top: PIN_POSITIONS[i].top, transform: "translate(-50%, -100%)" }}
        >
          <div className="px-2.5 py-1.5 rounded-full" style={{ background: COLORS.primary, boxShadow: "0 6px 14px rgba(0,0,0,0.3)", whiteSpace: "nowrap" }}>
            <span style={{ fontFamily: "Poppins", fontWeight: 700, fontSize: 11, color: "#FFFFFF" }}>{job.pay.split(" ")[0]}₺</span>
          </div>
          <div style={{ width: 0, height: 0, borderLeft: "5px solid transparent", borderRight: "5px solid transparent", borderTop: `7px solid ${COLORS.primary}`, marginTop: -1 }} />
        </button>
      ))}

      {pins.length === 0 && (
        <div className="absolute inset-0 flex items-center justify-center">
          <span style={{ fontFamily: "Poppins", fontSize: 12, color: COLORS.muted, background: COLORS.white, padding: "6px 12px", borderRadius: 999 }}>
            Bu bölgede ilan bulunamadı
          </span>
        </div>
      )}
    </div>
  );
}
