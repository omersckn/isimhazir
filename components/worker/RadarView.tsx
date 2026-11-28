import { MapPin, Radar } from "lucide-react";
import type { Job } from "@/types";
import { COLORS } from "@/lib/theme";

const RADAR_PIN_POSITIONS = [
  { top: "25%", left: "30%" },
  { top: "70%", left: "65%" },
  { top: "40%", left: "78%" },
  { top: "80%", left: "35%" },
  { top: "15%", left: "60%" },
];

export function RadarView({ jobs, onOpenJob }: { jobs: Job[]; onOpenJob: (job: Job) => void }) {
  const pins = jobs.slice(0, 5);
  return (
    <div className="rounded-2xl relative overflow-hidden flex items-center justify-center border" style={{ height: 340, background: "#064E3B", borderColor: COLORS.border }}>
      <div
        className="absolute w-72 h-72 rounded-full radar-sweep"
        style={{ background: "conic-gradient(from 0deg, transparent 70%, rgba(16,185,129,0.55) 100%)" }}
      />
      <div className="absolute w-64 h-64 rounded-full" style={{ border: "1px solid rgba(16,185,129,0.2)" }} />
      <div className="absolute w-40 h-40 rounded-full" style={{ border: "1px solid rgba(16,185,129,0.3)" }} />
      <div className="absolute w-16 h-16 rounded-full" style={{ border: "1px solid rgba(16,185,129,0.5)" }} />
      <MapPin size={24} color="#10B981" fill="#10B981" className="absolute z-10" />

      {pins.map((job, i) => (
        <button
          key={job.id}
          onClick={() => onOpenJob(job)}
          className="absolute flex items-center justify-center cursor-pointer"
          style={{ top: RADAR_PIN_POSITIONS[i % 5].top, left: RADAR_PIN_POSITIONS[i % 5].left }}
          title={job.title}
        >
          <span className="w-3 h-3 rounded-full absolute animate-ping" style={{ background: "#4ADE80" }} />
          <span className="w-3 h-3 rounded-full relative" style={{ background: "#10B981", boxShadow: "0 0 10px #34D399" }} />
        </button>
      ))}

      {pins.length === 0 && (
        <span style={{ position: "absolute", fontFamily: "Poppins", fontSize: 12, color: "#A7F3D0" }}>Bu bölgede ilan bulunamadı</span>
      )}

      <div className="absolute bottom-4 px-4 py-2 rounded-full flex items-center gap-2" style={{ background: "rgba(0,0,0,0.5)", backdropFilter: "blur(4px)" }}>
        <Radar size={14} color="#34D399" className="animate-pulse" />
        <span style={{ fontFamily: "Poppins", fontSize: 11, fontWeight: 500, color: "#34D399" }}>Yakındaki işler taranıyor...</span>
      </div>
    </div>
  );
}
