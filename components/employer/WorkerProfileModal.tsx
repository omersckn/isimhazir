import type React from "react";
import { BadgeCheck, Award, Briefcase, Sparkle } from "lucide-react";
import type { PublicWorker } from "@/types";
import { COLORS } from "@/lib/theme";
import { Avatar } from "@/components/ui/Avatar";
import { BottomSheet, Chip, font } from "@/components/employer/ui";

function Stat({ icon: Icon, value, label, color }: { icon: React.ElementType; value: string; label: string; color: string }) {
  return (
    <div className="flex-1 rounded-2xl border p-3 flex flex-col items-center gap-1" style={{ background: COLORS.bg, borderColor: COLORS.border }}>
      <Icon size={16} color={color} />
      <div style={font(700, 15)}>{value}</div>
      <div style={font(500, 10, COLORS.muted)}>{label}</div>
    </div>
  );
}

// Başvurular ve İşçiler sekmelerinde ortak işçi profil detayı. Yalnızca herkese açık bilgiler gösterilir.
export function WorkerProfileModal({
  worker,
  fitScore,
  context,
  onClose,
  actions,
}: {
  worker: PublicWorker;
  fitScore?: number;
  context?: string;
  onClose: () => void;
  actions?: React.ReactNode;
}) {
  const experienceEntries = Object.entries(worker.experience).sort((a, b) => b[1] - a[1]);

  return (
    <BottomSheet title="İşçi Profili" subtitle={context} onClose={onClose} footer={actions} height="88%">
      <div className="flex flex-col items-center text-center">
        <Avatar name={worker.name} photo={worker.avatar} size={84} fontSize={28} />
        <div className="mt-3 flex items-center gap-1.5">
          <span style={font(700, 17)}>{worker.name}</span>
          {worker.verified && <BadgeCheck size={17} color={COLORS.primary} aria-label="Doğrulanmış hesap" />}
        </div>
        <div style={{ ...font(400, 12, COLORS.muted), marginTop: 2 }}>{worker.verified ? "Kimliği doğrulanmış çalışan" : "Çalışan"}</div>
      </div>

      <div className="flex gap-2 mt-4">
        <Stat icon={Briefcase} value={String(worker.completedJobs)} label="Onaylı İş" color={COLORS.primary} />
        <Stat icon={Award} value={String(worker.badgeCount)} label="Rozet" color={COLORS.accent} />
        {fitScore !== undefined && <Stat icon={Sparkle} value={`%${fitScore}`} label="Uygunluk" color={COLORS.success} />}
      </div>

      <div className="mt-4">
        <div style={{ ...font(600, 13), marginBottom: 4 }}>Hakkında</div>
        <div style={{ ...font(400, 12, worker.bio.trim() ? COLORS.muted : COLORS.textLight), lineHeight: 1.7 }}>
          {worker.bio.trim() || "Bu çalışan henüz kendini tanıtan bir yazı eklemedi."}
        </div>
      </div>

      <div className="mt-4">
        <div style={{ ...font(600, 13), marginBottom: 6 }}>Yetenekler</div>
        {worker.skills.length === 0 ? (
          <div style={font(400, 12, COLORS.textLight)}>Henüz yetenek eklenmedi.</div>
        ) : (
          <div className="flex flex-wrap gap-1.5">
            {worker.skills.map((s) => (
              <Chip key={s} tint="rgba(37,99,235,0.1)" color={COLORS.primary}>
                {s}
              </Chip>
            ))}
          </div>
        )}
      </div>

      {experienceEntries.length > 0 && (
        <div className="mt-4 mb-1">
          <div style={{ ...font(600, 13), marginBottom: 6 }}>Sektör Deneyimi</div>
          <div className="flex flex-wrap gap-1.5">
            {experienceEntries.map(([category, count]) => (
              <Chip key={category} tint="rgba(16,185,129,0.12)" color={COLORS.success}>
                {category} · {count} iş
              </Chip>
            ))}
          </div>
        </div>
      )}
    </BottomSheet>
  );
}
