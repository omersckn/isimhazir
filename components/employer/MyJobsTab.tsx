import { useState } from "react";
import { Briefcase, Calendar, Clock, ImageIcon, Lock, MapPin, Pencil, Plus, Trash2, Users } from "lucide-react";
import type { IncomingApplication, Job } from "@/types";
import { COLORS } from "@/lib/theme";
import { DifficultyBadge } from "@/components/ui/DifficultyBadge";
import { ToggleSwitch } from "@/components/ui/ToggleSwitch";
import { JobListSkeleton } from "@/components/worker/JobCardSkeleton";
import { Chip, EmptyState, cardStyle, font } from "@/components/employer/ui";

function StatCard({ value, label, color }: { value: number; label: string; color: string }) {
  return (
    <div className="flex-1 rounded-2xl border p-3" style={cardStyle}>
      <div style={font(700, 20, color)}>{value}</div>
      <div style={font(500, 11, COLORS.muted)}>{label}</div>
    </div>
  );
}

export function MyJobsTab({
  jobs,
  applications,
  loading,
  onCreate,
  onToggleActive,
  onDelete,
  onEdit,
  historyJobIds = new Set<number>(),
  onOpenApplications,
}: {
  jobs: Job[];
  applications: IncomingApplication[];
  loading: boolean;
  onCreate: () => void;
  onToggleActive: (job: Job, active: boolean) => void;
  onDelete: (job: Job) => void;
  onEdit?: (job: Job) => void;
  // İş kaydı (onaylanmış başvuru / ödeme geçmişi) olan ilanlar silinemez, yalnızca yayından kaldırılır (0013).
  historyJobIds?: Set<number>;
  onOpenApplications: () => void;
}) {
  // Silme iki adımlı: ilk dokunuş onay ister.
  const [confirmDeleteId, setConfirmDeleteId] = useState<number | null>(null);

  const activeCount = jobs.filter((j) => j.isActive).length;
  const pendingCount = applications.filter((a) => a.status === "İnceleniyor").length;
  const countFor = (jobId: number) => applications.filter((a) => a.jobId === jobId).length;

  return (
    <div className="flex flex-col">
      <div className="flex gap-2.5">
        <StatCard value={activeCount} label="Aktif İlan" color={COLORS.primary} />
        <button onClick={onOpenApplications} className="flex-1 text-left cursor-pointer">
          <StatCard value={pendingCount} label="Bekleyen Başvuru" color={COLORS.accent} />
        </button>
      </div>

      <button
        onClick={onCreate}
        className="mt-3 w-full py-3.5 rounded-2xl flex items-center justify-center gap-2 cursor-pointer"
        style={{ background: COLORS.primary, boxShadow: "0 4px 14px rgba(37,99,235,0.25)", ...font(600, 14, "#FFFFFF") }}
      >
        <Plus size={18} /> Yeni İlan Aç
      </button>

      <div className="mt-5 mb-2.5" style={font(600, 14)}>
        İlanlarım
      </div>

      {loading ? (
        <JobListSkeleton count={2} />
      ) : jobs.length === 0 ? (
        <EmptyState icon={Briefcase} title="Henüz ilan açmadın" text="İlk ilanını oluştur; başvurular ayrı sekmede listelenecek." />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 md:gap-x-3 items-start">
          {jobs.map((job) => {
            const count = countFor(job.id);
            const confirming = confirmDeleteId === job.id;
            return (
              <div key={job.id} className="w-full rounded-2xl mb-3 border overflow-hidden" style={{ ...cardStyle, opacity: job.isActive ? 1 : 0.75 }}>
                <div className="relative h-24" style={{ background: "linear-gradient(135deg,#1E293B,#0F172A)" }}>
                  {job.coverImageUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={job.coverImageUrl} alt="" className="w-full h-full object-cover" />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center">
                      <ImageIcon size={22} color="rgba(255,255,255,0.35)" />
                    </div>
                  )}
                  <div className="absolute top-2.5 left-2.5">
                    <Chip tint={job.isActive ? "rgba(16,185,129,0.9)" : "rgba(100,116,139,0.9)"} color="#FFFFFF">
                      {job.isActive ? "Yayında" : "Pasif"}
                    </Chip>
                  </div>
                  {job.galleryUrls.length > 0 && (
                    <div className="absolute bottom-2.5 right-2.5">
                      <Chip tint="rgba(15,23,42,0.7)" color="#FFFFFF">
                        <ImageIcon size={10} /> +{job.galleryUrls.length}
                      </Chip>
                    </div>
                  )}
                </div>

                <div className="p-4 flex flex-col gap-2">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="truncate" style={font(600, 15)}>
                        {job.title}
                      </div>
                      <div className="truncate" style={font(400, 12, COLORS.muted)}>
                        {job.company} · {job.category}
                      </div>
                    </div>
                    <span className="flex-shrink-0" style={font(700, 13, COLORS.primary)}>
                      {job.pay}
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1" style={{ color: COLORS.muted }}>
                    <span className="flex items-center gap-1" style={font(400, 11, COLORS.muted)}>
                      <MapPin size={12} /> {job.location}
                    </span>
                    <span className="flex items-center gap-1" style={font(400, 11, COLORS.muted)}>
                      <Calendar size={12} /> {job.date}
                    </span>
                    <span className="flex items-center gap-1" style={font(400, 11, COLORS.muted)}>
                      <Clock size={12} /> {job.hours}
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    <DifficultyBadge level={job.difficulty} />
                    <Chip tint="rgba(37,99,235,0.1)" color={COLORS.primary}>
                      <Users size={10} /> {count} başvuru
                    </Chip>
                    {(() => {
                      // Kontenjan doluluğu (0015): onaylanan / kişi sayısı
                      const approved = applications.filter((a) => a.jobId === job.id && a.status === "approved").length;
                      const full = approved >= job.capacity;
                      return (
                        <Chip tint={full ? "rgba(245,158,11,0.15)" : COLORS.bg} color={full ? "#B45309" : COLORS.muted}>
                          {approved}/{job.capacity} kişi{full ? " · dolu" : ""}
                        </Chip>
                      );
                    })()}
                  </div>

                  <div className="flex items-center justify-between mt-1 pt-2.5" style={{ borderTop: `1px solid ${COLORS.border}` }}>
                    <div className="flex items-center gap-2">
                      <ToggleSwitch checked={job.isActive} onChange={(v) => onToggleActive(job, v)} />
                      <span style={font(500, 11, COLORS.muted)}>{job.isActive ? "Yayında" : "Yayından kaldırıldı"}</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                    {onEdit && (
                      <button
                        onClick={() => onEdit(job)}
                        className="h-8 px-2.5 rounded-lg flex items-center gap-1.5 cursor-pointer"
                        style={{ background: "rgba(37,99,235,0.1)", ...font(600, 11, COLORS.primary) }}
                      >
                        <Pencil size={12} /> Düzenle
                      </button>
                    )}
                    {historyJobIds.has(job.id) ? (
                      <span
                        className="h-8 px-2.5 rounded-lg flex items-center gap-1.5"
                        title="Bu ilanda iş ve ödeme geçmişi var; kayıtlar korunur. İlanı yayından kaldırabilirsin."
                        style={{ background: COLORS.bg, ...font(600, 10, COLORS.muted) }}
                      >
                        <Lock size={12} /> Silinemez
                      </span>
                    ) : (
                    <button
                      onClick={() => {
                        if (confirming) {
                          setConfirmDeleteId(null);
                          onDelete(job);
                        } else {
                          setConfirmDeleteId(job.id);
                        }
                      }}
                      onBlur={() => setConfirmDeleteId(null)}
                      className="h-8 px-2.5 rounded-lg flex items-center gap-1.5 cursor-pointer"
                      style={{ background: "rgba(239,68,68,0.1)", color: "#EF4444", ...font(600, 11, "#EF4444") }}
                    >
                      <Trash2 size={13} /> {confirming ? "Silmeyi onayla" : "Sil"}
                    </button>
                    )}
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
