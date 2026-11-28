import { useState } from "react";
import { Briefcase, Star, Heart, CalendarPlus, Mail, Undo2, Loader2, XCircle, ReceiptText } from "lucide-react";
import type { Application, Job, JobAssignment, JobOffer, JobRating } from "@/types";
import { COLORS } from "@/lib/theme";
import { completedAssignments } from "@/lib/services/assignments";
import { BottomNav } from "@/components/ui/BottomNav";
import { StatusBar } from "@/components/ui/StatusBar";
import { JobCard } from "@/components/worker/JobCard";
import { JobOfferCard } from "@/components/worker/JobOfferCard";
import { WorkerAssignmentCard } from "@/components/worker/WorkerAssignmentCard";
import { RatingModal } from "@/components/worker/RatingModal";
import { StatusBadge } from "@/components/worker/StatusBadge";
import { ReceiptSheet } from "@/components/ui/ReceiptSheet";

export type ApplicationsTab = "pending" | "approved" | "history" | "saved" | "offers";

// Geçmiş İşlerim satırı: iş kaydından (job_assignments) türetilir; id iş kaydının id'sidir.
type HistoryItem = { id: number; title: string; company: string; date: string };
type ListItem = Application | HistoryItem;
const isApplication = (item: ListItem): item is Application => "rawStatus" in item;

export interface ApplicationsScreenProps {
  jobs: Job[];
  applications: Application[];
  unreadCount: number;
  messageCount?: number;
  onNavigate: (key: string) => void;
  jobRatings: Record<number, JobRating>;
  onRateJob: (assignmentId: number, rating: JobRating) => Promise<boolean>;
  favorites: Record<number, boolean>;
  onToggleFavorite: (jobId: number) => void;
  onOpenJob: (job: Job) => void;
  onQuickApply?: (job: Job) => void;
  onAddToCalendar: (application: Application) => void;
  tab: ApplicationsTab;
  onTabChange: (tab: ApplicationsTab) => void;
  offers?: JobOffer[];
  offersLoading?: boolean;
  offersError?: string | null;
  busyOfferIds?: Set<number>;
  onOpenOfferJob: (job: Job) => void;
  onAcceptOffer: (offer: JobOffer) => void;
  onDeclineOffer: (offer: JobOffer) => void;
  assignments?: JobAssignment[];
  assignmentsLoading?: boolean;
  busyAssignmentIds?: Set<number>;
  onCheckIn: (assignment: JobAssignment, code: string) => void;
  onCompleteWork: (assignment: JobAssignment) => void;
  onWithdrawApplication?: (application: Application) => void;
  withdrawingIds?: Set<number>;
}

export function ApplicationsScreen({
  jobs,
  applications,
  unreadCount,
  messageCount = 0,
  onNavigate,
  jobRatings,
  onRateJob,
  favorites,
  onToggleFavorite,
  onOpenJob,
  onQuickApply,
  onAddToCalendar,
  // Sekme üst bileşende tutulur: bildirimden "Gelen Teklifler"e gelinebilsin, ilan detayından dönünce korunsun.
  tab,
  onTabChange: setTab,
  offers = [],
  offersLoading = false,
  offersError = null,
  busyOfferIds,
  onOpenOfferJob,
  onAcceptOffer,
  onDeclineOffer,
  // Onaylanan işlerin anlaşma sonrası takibi (0011).
  assignments = [],
  assignmentsLoading = false,
  busyAssignmentIds,
  onCheckIn,
  onCompleteWork,
  // Bekleyen başvuruyu geri çekme (0014).
  onWithdrawApplication,
  withdrawingIds,
}: ApplicationsScreenProps) {
  const assignmentByApp = new Map<number, JobAssignment>(assignments.map((a) => [a.applicationId, a]));
  const pendingOfferCount = offers.filter((o) => o.status === "pending" && o.job?.isActive).length;
  const appliedJobIds = new Set<number>(applications.map((a) => a.jobId));
  const [ratingTarget, setRatingTarget] = useState<HistoryItem | null>(null);
  const [receiptTarget, setReceiptTarget] = useState<JobAssignment | null>(null);
  // Geçmiş işler gerçek iş kayıtlarından (job_assignments) gelir; değerlendirme anahtarı iş kaydının id'sidir.
  const history: HistoryItem[] = completedAssignments(assignments).map((a) => ({
    id: a.id,
    title: a.jobTitle,
    company: a.jobCompany,
    date: a.jobDate,
  }));
  // Sekmeler: Bekleyen (yalnızca 'İnceleniyor') · Onaylanan (süren işler) · Geçmiş İşlerim (tamamlanan + sonuçlanmayan).
  const apps = applications;
  const completedAppIds = new Set(completedAssignments(assignments).map((a) => a.applicationId));
  const pendingApps = apps.filter((a) => a.rawStatus === "İnceleniyor");
  const approvedApps = apps.filter((a) => a.rawStatus === "approved" && !completedAppIds.has(a.id));
  const rejectedApps = apps.filter((a) => a.rawStatus === "rejected");
  const [confirmWithdrawId, setConfirmWithdrawId] = useState<number | null>(null);
  const list: ListItem[] = tab === "pending" ? pendingApps : tab === "approved" ? approvedApps : history;
  const showRejected = tab === "history" && rejectedApps.length > 0;
  const savedJobs = jobs.filter((j) => favorites[j.id]);

  return (
    <div className="w-full h-full flex flex-col relative" style={{ background: COLORS.bg }}>
      <StatusBar />
      <div className="px-6 pt-3">
        <div style={{ fontFamily: "Poppins", fontWeight: 700, fontSize: 20, color: COLORS.secondary }}>Başvurularım</div>
      </div>

      <div className="px-6 mt-4 flex gap-1.5 overflow-x-auto no-scrollbar">
        {(
          [
          { key: "pending", label: `Bekleyen (${pendingApps.length})` },
          { key: "approved", label: `Onaylanan (${approvedApps.length})` },
          { key: "history", label: "Geçmiş İşlerim" },
          { key: "saved", label: "Kaydedilenler" },
          { key: "offers", label: "Gelen Teklifler", badge: pendingOfferCount },
          ] satisfies { key: ApplicationsTab; label: string; badge?: number }[]
        ).map((t) => {
          const active = tab === t.key;
          return (
            <button
              key={t.key}
              onClick={() => setTab(t.key)}
              aria-current={active ? "page" : undefined}
              className="flex-1 min-w-fit px-3 py-2.5 rounded-xl cursor-pointer whitespace-nowrap flex items-center justify-center gap-1.5"
              style={{ background: active ? COLORS.primary : COLORS.white, color: active ? "#FFFFFF" : COLORS.muted, fontFamily: "Poppins", fontWeight: 600, fontSize: 11 }}
            >
              {t.label}
              {"badge" in t && t.badge ? (
                <span
                  className="min-w-[16px] h-[16px] px-1 rounded-full flex items-center justify-center"
                  style={{ background: active ? "#FFFFFF" : "#EF4444", color: active ? COLORS.primary : "#FFFFFF", fontFamily: "Poppins", fontWeight: 700, fontSize: 9 }}
                >
                  {t.badge > 9 ? "9+" : t.badge}
                </span>
              ) : null}
            </button>
          );
        })}
      </div>

      <div className="flex-1 overflow-y-auto px-6 mt-4 pb-24">
        {tab === "offers" ? (
          offersLoading ? (
            <div className="flex flex-col gap-3" role="status" aria-busy="true">
              <span className="sr-only">Teklifler yükleniyor…</span>
              {[0, 1].map((i) => (
                <div key={i} className="h-48 rounded-2xl border motion-safe:animate-pulse" style={{ background: COLORS.white, borderColor: COLORS.border }} />
              ))}
            </div>
          ) : offers.length === 0 ? (
            <div className="flex flex-col items-center text-center mt-8 px-4">
              <div className="w-14 h-14 rounded-full flex items-center justify-center mb-3" style={{ background: "rgba(249,115,22,0.12)" }}>
                <Mail size={22} color={COLORS.accent} />
              </div>
              <div style={{ fontFamily: "Poppins", fontWeight: 600, fontSize: 13, color: COLORS.secondary }}>
                {offersError ? "Teklifler yüklenemedi" : "Henüz gelen teklif yok"}
              </div>
              <div style={{ fontFamily: "Poppins", fontWeight: 400, fontSize: 12, color: offersError ? "#EF4444" : COLORS.textLight, marginTop: 4, lineHeight: 1.5 }}>
                {offersError || "İşverenler profilini beğenip seni bir ilana davet ettiğinde teklifler burada listelenir."}
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 md:gap-x-3 items-start">
              {offers.map((offer) => (
                <JobOfferCard
                  key={offer.id}
                  offer={offer}
                  applied={appliedJobIds.has(offer.jobId)}
                  busy={!!busyOfferIds?.has(offer.id)}
                  onOpenJob={() => offer.job && onOpenOfferJob(offer.job)}
                  onAccept={() => onAcceptOffer(offer)}
                  onDecline={() => onDeclineOffer(offer)}
                />
              ))}
            </div>
          )
        ) : tab === "saved" ? (
          savedJobs.length === 0 ? (
            <div className="flex flex-col items-center text-center mt-8 px-4">
              <div className="w-14 h-14 rounded-full flex items-center justify-center mb-3" style={{ background: "rgba(239,68,68,0.12)" }}>
                <Heart size={22} color="#F87171" />
              </div>
              <div style={{ fontFamily: "Poppins", fontWeight: 600, fontSize: 13, color: COLORS.secondary }}>Henüz kaydedilen ilan yok</div>
              <div style={{ fontFamily: "Poppins", fontWeight: 400, fontSize: 12, color: COLORS.textLight, marginTop: 4 }}>
                Beğendiğin ilanların kalp ikonuna dokunarak buraya kaydedebilirsin.
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-y-3 md:gap-x-3 items-stretch">
            {savedJobs.map((job) => (
              <JobCard key={job.id} job={job} applied={appliedJobIds.has(job.id)} isFavorite={true} onToggleFavorite={onToggleFavorite} onOpen={() => onOpenJob(job)} onQuickApply={onQuickApply} />
            ))}
            </div>
          )
        ) : tab === "history" && assignmentsLoading && list.length === 0 ? (
          <div className="flex flex-col gap-3" role="status" aria-busy="true">
            <span className="sr-only">Geçmiş işler yükleniyor…</span>
            {[0, 1].map((i) => (
              <div key={i} className="h-24 rounded-2xl border motion-safe:animate-pulse" style={{ background: COLORS.white, borderColor: COLORS.border }} />
            ))}
          </div>
        ) : list.length === 0 && !showRejected ? (
          <div className="flex flex-col items-center text-center mt-8 px-4">
            <div className="w-14 h-14 rounded-full flex items-center justify-center mb-3 border" style={{ background: COLORS.white, borderColor: COLORS.border }}>
              <Briefcase size={22} color={COLORS.textLight} />
            </div>
            <div style={{ fontFamily: "Poppins", fontWeight: 600, fontSize: 13, color: COLORS.secondary }}>
              {tab === "pending" ? "Bekleyen başvurun yok" : tab === "approved" ? "Onaylanmış, süren işin yok" : "Henüz tamamlanan işin yok"}
            </div>
            <div style={{ fontFamily: "Poppins", fontWeight: 400, fontSize: 12, color: COLORS.textLight, marginTop: 4, lineHeight: 1.5 }}>
              {tab === "pending"
                ? "Ana sayfadaki ilanlara başvurduğunda, işveren karar verene kadar burada listelenir."
                : tab === "approved"
                  ? "İşveren başvurunu onayladığında işe geliş kodu ve iş takibi burada görünür."
                  : "Tamamladığın işler ve verdiğin puanlar burada listelenecek."}
            </div>
          </div>
        ) : (
          <>
          {list.map((item) =>
            tab === "approved" && assignmentByApp.has(item.id) ? (
              <WorkerAssignmentCard
                key={item.id}
                assignment={assignmentByApp.get(item.id)!}
                busy={!!busyAssignmentIds?.has(assignmentByApp.get(item.id)!.id)}
                onCheckIn={(code: string) => onCheckIn(assignmentByApp.get(item.id)!, code)}
                onComplete={() => onCompleteWork(assignmentByApp.get(item.id)!)}
              />
            ) : (
            <div key={item.id} className="w-full rounded-2xl p-4 flex flex-col gap-1.5 mb-3 border" style={{ background: COLORS.white, borderColor: COLORS.border }}>
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div style={{ fontFamily: "Poppins", fontWeight: 600, fontSize: 14, color: COLORS.secondary }}>{item.title}</div>
                  <div style={{ fontFamily: "Poppins", fontWeight: 400, fontSize: 12, color: COLORS.muted }}>{item.company}</div>
                </div>
                <StatusBadge status={isApplication(item) ? item.status : "Tamamlandı"} />
              </div>
              <div className="flex items-center justify-between mt-1">
                <span style={{ fontFamily: "Poppins", fontSize: 11, color: COLORS.textLight }}>{item.date}</span>
              </div>

              {tab === "pending" && onWithdrawApplication && isApplication(item) && (
                <button
                  onClick={() => {
                    if (confirmWithdrawId === item.id) {
                      setConfirmWithdrawId(null);
                      onWithdrawApplication(item);
                    } else {
                      setConfirmWithdrawId(item.id);
                    }
                  }}
                  onBlur={() => setConfirmWithdrawId(null)}
                  disabled={!!withdrawingIds?.has(item.id)}
                  className="mt-2 w-full flex items-center justify-center gap-2 py-2.5 rounded-xl cursor-pointer disabled:cursor-not-allowed"
                  style={{
                    background: confirmWithdrawId === item.id ? "#EF4444" : "rgba(239,68,68,0.08)",
                    color: confirmWithdrawId === item.id ? "#FFFFFF" : "#EF4444",
                    fontFamily: "Poppins",
                    fontWeight: 600,
                    fontSize: 12,
                    opacity: withdrawingIds?.has(item.id) ? 0.6 : 1,
                  }}
                >
                  {withdrawingIds?.has(item.id) ? <Loader2 size={15} className="motion-safe:animate-spin" /> : <Undo2 size={15} />}
                  {confirmWithdrawId === item.id ? "Geri çekmeyi onayla" : "Başvuruyu Geri Çek"}
                </button>
              )}

              {tab === "approved" && isApplication(item) && item.rawStatus === "approved" && (
                <button
                  onClick={() => onAddToCalendar(item)}
                  className="mt-2 w-full flex items-center justify-center gap-2 py-2.5 rounded-xl cursor-pointer"
                  style={{ background: "rgba(37,99,235,0.1)", color: COLORS.primary, fontFamily: "Poppins", fontWeight: 600, fontSize: 12 }}
                >
                  <CalendarPlus size={16} /> İş Gününü Takvime Ekle
                </button>
              )}

              {tab === "history" && (() => {
                const assignment = assignments.find((a) => a.id === item.id);
                return assignment ? (
                  <button
                    onClick={() => setReceiptTarget(assignment)}
                    className="mt-1 self-start flex items-center gap-1.5 cursor-pointer"
                    style={{ fontFamily: "Poppins", fontWeight: 600, fontSize: 11, color: COLORS.primary }}
                  >
                    <ReceiptText size={13} /> İş Özeti / Dekont
                  </button>
                ) : null;
              })()}

              {tab === "history" &&
                !isApplication(item) &&
                (jobRatings[item.id] ? (
                  <div className="flex items-center gap-1.5 mt-2 pt-2" style={{ borderTop: `1px solid ${COLORS.border}` }}>
                    <Star size={14} color={COLORS.accent} fill={COLORS.accent} />
                    <span style={{ fontFamily: "Poppins", fontWeight: 600, fontSize: 12, color: COLORS.secondary }}>{jobRatings[item.id].rating}.0</span>
                    <span style={{ fontFamily: "Poppins", fontWeight: 400, fontSize: 11, color: COLORS.textLight }}>verdiğin puan</span>
                    <button
                      onClick={() => setRatingTarget(item)}
                      className="ml-auto cursor-pointer"
                      style={{ fontFamily: "Poppins", fontWeight: 600, fontSize: 11, color: COLORS.primary }}
                    >
                      Düzenle
                    </button>
                  </div>
                ) : (
                  <button
                    onClick={() => setRatingTarget(item)}
                    className="mt-2 py-2 rounded-xl border-2 cursor-pointer"
                    style={{ borderColor: COLORS.accent, color: COLORS.accent, background: COLORS.white, fontFamily: "Poppins", fontWeight: 600, fontSize: 12 }}
                  >
                    İşi Değerlendir
                  </button>
                ))}
            </div>
            ),
          )}
          {showRejected && (
            <div className="mt-4">
              <div style={{ fontFamily: "Poppins", fontWeight: 600, fontSize: 12, color: COLORS.muted, marginBottom: 8 }}>
                Sonuçlanmayan başvurular ({rejectedApps.length})
              </div>
              {rejectedApps.map((item) => (
                <div key={item.id} className="w-full rounded-2xl p-3 flex items-center gap-3 mb-2 border" style={{ background: COLORS.white, borderColor: COLORS.border, opacity: 0.85 }}>
                  <XCircle size={16} color={COLORS.textLight} className="flex-shrink-0" />
                  <div className="flex-1 min-w-0">
                    <div className="truncate" style={{ fontFamily: "Poppins", fontWeight: 600, fontSize: 12, color: COLORS.secondary }}>{item.title}</div>
                    <div className="truncate" style={{ fontFamily: "Poppins", fontSize: 11, color: COLORS.textLight }}>
                      {item.company} · {item.date}
                    </div>
                  </div>
                  <StatusBadge status={item.status} />
                </div>
              ))}
            </div>
          )}
          </>
        )}
      </div>

      <BottomNav active="jobs" onNavigate={onNavigate} unreadCount={unreadCount} messageCount={messageCount} />

      {receiptTarget && <ReceiptSheet assignment={receiptTarget} onClose={() => setReceiptTarget(null)} />}

      {ratingTarget && (
        <RatingModal
          job={ratingTarget}
          onClose={() => setRatingTarget(null)}
          title={`${ratingTarget.company} işletmesini değerlendir`}
          subtitle={ratingTarget.title}
          initial={jobRatings[ratingTarget.id]}
          onSubmit={async (stars, review) => {
            if (await onRateJob(ratingTarget.id, { rating: stars, review })) setRatingTarget(null);
          }}
        />
      )}
    </div>
  );
}
