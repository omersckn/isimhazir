import { useState } from "react";
import { Check, Loader2, Send } from "lucide-react";
import type { Job, PublicWorker } from "@/types";
import { COLORS } from "@/lib/theme";
import { fieldLabelStyle, fieldStyle } from "@/components/settings/styles";
import { Avatar } from "@/components/ui/Avatar";
import { BottomSheet, PrimaryButton, font } from "@/components/employer/ui";

export function InviteModal({
  worker,
  jobs,
  invitedJobIds,
  preferredCategory,
  onClose,
  onSend,
}: {
  worker: PublicWorker;
  // Yalnızca işverenin aktif ilanları
  jobs: Job[];
  invitedJobIds: Set<number>;
  preferredCategory: string | null;
  onClose: () => void;
  onSend: (job: Job, message: string) => Promise<boolean>;
}) {
  const available = jobs.filter((j) => !invitedJobIds.has(j.id));
  const initial = available.find((j) => j.category === preferredCategory) ?? available[0] ?? null;
  const [jobId, setJobId] = useState<number | null>(initial?.id ?? null);
  const [message, setMessage] = useState(
    `Merhaba ${worker.name.split(" ")[0]}, profilini inceledik ve ilanımız için seninle çalışmak isteriz. Uygunsan başvurunu bekliyoruz!`,
  );
  const [sending, setSending] = useState(false);

  const selectedJob = jobs.find((j) => j.id === jobId) ?? null;

  const send = async () => {
    if (!selectedJob || sending) return;
    setSending(true);
    const ok = await onSend(selectedJob, message);
    setSending(false);
    if (ok) onClose();
  };

  return (
    <BottomSheet
      title="İş Daveti Gönder"
      subtitle="Davet, işçinin Bildirimler sekmesine düşer."
      onClose={onClose}
      height="85%"
      footer={
        <PrimaryButton onClick={send} disabled={!selectedJob || sending}>
          {sending ? <Loader2 size={16} className="motion-safe:animate-spin" /> : <Send size={15} />}
          {sending ? "Gönderiliyor…" : "Daveti Gönder"}
        </PrimaryButton>
      }
    >
      <div className="flex items-center gap-3 rounded-2xl border p-3" style={{ background: COLORS.bg, borderColor: COLORS.border }}>
        <Avatar name={worker.name} photo={worker.avatar} size={44} fontSize={15} />
        <div className="min-w-0">
          <div className="truncate" style={font(600, 14)}>
            {worker.name}
          </div>
          <div style={font(400, 11, COLORS.muted)}>
            {worker.completedJobs} onaylı iş · {worker.badgeCount} rozet
          </div>
        </div>
      </div>

      <div className="mt-4" style={fieldLabelStyle}>
        Hangi ilana davet edilsin?
      </div>
      {jobs.length === 0 ? (
        <div style={font(400, 12, COLORS.textLight)}>Davet göndermek için önce yayında bir ilanın olmalı.</div>
      ) : (
        <div className="flex flex-col gap-2" role="radiogroup">
          {jobs.map((job) => {
            const invited = invitedJobIds.has(job.id);
            const active = job.id === jobId;
            return (
              <button
                key={job.id}
                role="radio"
                aria-checked={active}
                disabled={invited}
                onClick={() => setJobId(job.id)}
                className="w-full rounded-2xl border p-3 flex items-center gap-3 text-left cursor-pointer disabled:cursor-not-allowed"
                style={{
                  background: active ? "rgba(37,99,235,0.06)" : COLORS.white,
                  borderColor: active ? COLORS.primary : COLORS.border,
                  opacity: invited ? 0.55 : 1,
                }}
              >
                <span
                  className="w-5 h-5 rounded-full border-2 flex items-center justify-center flex-shrink-0"
                  style={{ borderColor: active ? COLORS.primary : COLORS.border, background: active ? COLORS.primary : "transparent" }}
                >
                  {active && <Check size={11} color="#FFFFFF" strokeWidth={3} />}
                </span>
                <div className="min-w-0 flex-1">
                  <div className="truncate" style={font(600, 13)}>
                    {job.title}
                  </div>
                  <div className="truncate" style={font(400, 11, COLORS.muted)}>
                    {job.category} · {job.location} · {job.pay}
                  </div>
                </div>
                {invited && <span style={font(600, 10, COLORS.success)}>Davet edildi</span>}
              </button>
            );
          })}
        </div>
      )}

      <label className="block mt-4 mb-1">
        <div style={fieldLabelStyle}>Mesajın</div>
        <textarea value={message} onChange={(e) => setMessage(e.target.value)} rows={4} maxLength={1000} style={{ ...fieldStyle, resize: "none" }} />
      </label>
    </BottomSheet>
  );
}
