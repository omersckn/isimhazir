import { useState } from "react";
import { BadgeCheck, MapPin, MessageCircle, Send, UserSearch } from "lucide-react";
import type { Job, PublicWorker } from "@/types";
import { COLORS } from "@/lib/theme";
import { CATEGORIES, CATEGORY_SKILLS } from "@/data/categories";
import { matchesCategory, workerFitScore } from "@/lib/services/invitations";
import { Avatar } from "@/components/ui/Avatar";
import { InviteModal } from "@/components/employer/InviteModal";
import { BadgeStack, WorkerProfileModal } from "@/components/employer/WorkerProfileModal";
import { Chip, EmptyState, OutlineButton, PrimaryButton, cardStyle, font } from "@/components/employer/ui";

// Son 14 günde katılan işçiler "Yeni" etiketiyle öne çıkar.
const NEW_MEMBER_MS = 14 * 24 * 60 * 60 * 1000;
const isNewMember = (w: PublicWorker) => !!w.memberSince && Date.now() - new Date(w.memberSince).getTime() < NEW_MEMBER_MS;

function fitTone(score: number) {
  if (score >= 75) return { label: "Yüksek uygunluk", tint: "rgba(16,185,129,0.15)", color: COLORS.success };
  if (score >= 50) return { label: "Orta uygunluk", tint: "rgba(249,115,22,0.15)", color: COLORS.accent };
  return { label: "Düşük uygunluk", tint: "rgba(148,163,184,0.18)", color: COLORS.muted };
}

// Seçili kategoride işçiyi öne çıkaran kısa açıklama.
function fitReason(worker: PublicWorker, category: string | null): string {
  if (!category) return worker.skills.length > 0 ? worker.skills.slice(0, 3).join(" · ") : "Henüz yetenek eklenmedi";
  const exp = worker.experience[category] ?? 0;
  if (exp > 0) return `${category} alanında ${exp} onaylı iş deneyimi`;
  const related = (CATEGORY_SKILLS[category] ?? []).filter((s) => worker.skills.includes(s));
  if (related.length > 0) return `İlgili beceriler: ${related.slice(0, 3).join(", ")}`;
  return `${category} ilanlarıyla ilgileniyor`;
}

export function WorkersTab({
  workers,
  loading,
  activeJobs,
  invitations,
  onInvite,
  onMessage,
}: {
  workers: PublicWorker[];
  loading: boolean;
  activeJobs: Job[];
  // "jobId:workerId" anahtarları
  invitations: Set<string>;
  onInvite: (job: Job, worker: PublicWorker, message: string) => Promise<boolean>;
  // İlandan bağımsız sohbet açar.
  onMessage: (worker: PublicWorker) => void;
}) {
  const [category, setCategory] = useState<string | null>(null);
  const [profileId, setProfileId] = useState<string | null>(null);
  const [inviteId, setInviteId] = useState<string | null>(null);

  const visible = workers
    .filter((w) => matchesCategory(w, category))
    .map((w) => ({ worker: w, score: workerFitScore(w, category) }))
    .sort((a, b) => b.score - a.score);

  const invitedJobIdsFor = (workerId: string) => new Set(activeJobs.filter((j) => invitations.has(`${j.id}:${workerId}`)).map((j) => j.id));
  const profile = visible.find((v) => v.worker.id === profileId) ?? null;
  const inviteTarget = workers.find((w) => w.id === inviteId) ?? null;

  return (
    <div className="flex flex-col">
      <div className="flex gap-2 overflow-x-auto no-scrollbar -mx-1 px-1 pb-1">
        {CATEGORIES.map((c) => {
          const key = c.key === "all" ? null : c.key;
          const active = category === key;
          const Icon = c.icon;
          return (
            <button
              key={c.key}
              onClick={() => setCategory(key)}
              className="px-3 py-2 rounded-full border flex items-center gap-1.5 flex-shrink-0 cursor-pointer"
              style={{
                background: active ? COLORS.primary : COLORS.white,
                borderColor: active ? COLORS.primary : COLORS.border,
                ...font(600, 11, active ? "#FFFFFF" : COLORS.secondary),
              }}
            >
              <Icon size={13} color={active ? "#FFFFFF" : c.color} /> {c.label}
            </button>
          );
        })}
      </div>

      {activeJobs.length === 0 && !loading && (
        <div className="mt-3 rounded-2xl border p-3" style={{ background: "rgba(249,115,22,0.08)", borderColor: "rgba(249,115,22,0.3)", ...font(500, 11, COLORS.accent) }}>
          Davet gönderebilmek için yayında en az bir ilanın olmalı.
        </div>
      )}

      <div className="mt-3.5">
        {loading ? (
          <div className="flex flex-col gap-3" role="status" aria-busy="true">
            <span className="sr-only">İşçiler yükleniyor…</span>
            {[0, 1, 2].map((i) => (
              <div key={i} className="h-32 rounded-2xl border motion-safe:animate-pulse" style={cardStyle} />
            ))}
          </div>
        ) : visible.length === 0 ? (
          <EmptyState
            icon={UserSearch}
            title={category ? "Bu sektörde işçi bulunamadı" : "Henüz işçi hesabı yok"}
            text={
              category
                ? "İlgili becerisi, deneyimi veya bu alana başvurusu olan işçiler burada listelenir. Tümü'ne geçerek profili boş yeni işçileri de görebilirsin."
                : "İşçi hesabıyla kayıt olan herkes, profili boş olsa bile burada listelenir."
            }
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 md:gap-x-3 items-start">
            {visible.map(({ worker, score }) => {
              const tone = fitTone(score);
              const invitedCount = invitedJobIdsFor(worker.id).size;
              const allInvited = activeJobs.length > 0 && invitedCount === activeJobs.length;
              return (
                <div key={worker.id} className="w-full rounded-2xl p-4 mb-3 border flex flex-col gap-3" style={cardStyle}>
                  <button onClick={() => setProfileId(worker.id)} className="flex items-center gap-3 text-left cursor-pointer w-full">
                    <Avatar name={worker.name} photo={worker.avatar} size={52} fontSize={17} />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1">
                        <span className="truncate" style={font(600, 14)}>
                          {worker.name}
                        </span>
                        {worker.verified && <BadgeCheck size={14} color={COLORS.primary} className="flex-shrink-0" />}
                      </div>
                      <div className="truncate" style={font(500, 11, worker.headline ? COLORS.secondary : COLORS.textLight)}>
                        {worker.headline || "Henüz unvan eklenmedi"}
                      </div>
                      <div className="flex items-center gap-1 min-w-0" style={font(500, 10, COLORS.textLight)}>
                        {worker.location && (
                          <>
                            <MapPin size={10} className="flex-shrink-0" />
                            <span className="truncate">{worker.location}</span>
                            <span className="flex-shrink-0">·</span>
                          </>
                        )}
                        <span className="flex-shrink-0">
                          {worker.completedJobs} onaylı iş · {worker.badgeCount} rozet
                        </span>
                      </div>
                    </div>
                    <div className="flex flex-col items-end gap-1 flex-shrink-0">
                      <span style={font(700, 16, tone.color)}>%{score}</span>
                      <Chip tint={tone.tint} color={tone.color}>
                        {tone.label}
                      </Chip>
                    </div>
                  </button>

                  <div className="flex items-center gap-2 min-w-0">
                    <div className="flex flex-wrap gap-1.5 flex-1 min-w-0">
                      {isNewMember(worker) && (
                        <Chip tint="rgba(249,115,22,0.14)" color={COLORS.accent}>
                          Yeni üye
                        </Chip>
                      )}
                      {worker.skills.slice(0, 3).map((s) => (
                        <Chip key={s} tint="rgba(37,99,235,0.1)" color={COLORS.primary}>
                          {s}
                        </Chip>
                      ))}
                      {worker.skills.length > 3 && (
                        <Chip tint={COLORS.bg} color={COLORS.muted}>
                          +{worker.skills.length - 3}
                        </Chip>
                      )}
                      {worker.skills.length === 0 && !isNewMember(worker) && (
                        <Chip tint={COLORS.bg} color={COLORS.muted}>
                          Yetenek eklenmedi
                        </Chip>
                      )}
                    </div>
                    <BadgeStack worker={worker} />
                  </div>

                  <div className="truncate" style={font(400, 11, COLORS.muted)}>
                    {fitReason(worker, category)}
                  </div>

                  <div className="flex gap-2">
                    <OutlineButton className="flex-shrink-0 px-4" onClick={() => onMessage(worker)}>
                      <MessageCircle size={14} /> Mesaj
                    </OutlineButton>
                    <div className="flex-1 min-w-0">
                      <PrimaryButton onClick={() => setInviteId(worker.id)} disabled={activeJobs.length === 0 || allInvited}>
                        <Send size={14} />
                        <span className="truncate">
                          {allInvited ? "Tüm ilanlara davet edildi" : invitedCount > 0 ? `Davet Gönder (${invitedCount} ilana gönderildi)` : "Davet Gönder"}
                        </span>
                      </PrimaryButton>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {profile && (
        <WorkerProfileModal
          worker={profile.worker}
          fitScore={profile.score}
          context={category ? `${category} sektörüne göre uygunluk` : "Genel uygunluk"}
          onClose={() => setProfileId(null)}
          actions={
            <div className="flex gap-2">
              <OutlineButton
                className="flex-1"
                onClick={() => {
                  setProfileId(null);
                  onMessage(profile.worker);
                }}
              >
                <MessageCircle size={14} /> Mesaj Gönder
              </OutlineButton>
              <div className="flex-1">
                <PrimaryButton
                  onClick={() => {
                    setProfileId(null);
                    setInviteId(profile.worker.id);
                  }}
                  disabled={activeJobs.length === 0}
                >
                  <Send size={14} /> Davet Gönder
                </PrimaryButton>
              </div>
            </div>
          }
        />
      )}

      {inviteTarget && (
        <InviteModal
          worker={inviteTarget}
          jobs={activeJobs}
          invitedJobIds={invitedJobIdsFor(inviteTarget.id)}
          preferredCategory={category}
          onClose={() => setInviteId(null)}
          onSend={(job, message) => onInvite(job, inviteTarget, message)}
        />
      )}
    </div>
  );
}
