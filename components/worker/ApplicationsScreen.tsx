import { useState } from "react";
import { Briefcase, Star, Heart, CalendarPlus } from "lucide-react";
import { COLORS } from "@/lib/theme";
import { PAST_JOBS } from "@/data/jobs";
import { BottomNav } from "@/components/ui/BottomNav";
import { StatusBar } from "@/components/ui/StatusBar";
import { JobCard } from "@/components/worker/JobCard";
import { RatingModal } from "@/components/worker/RatingModal";
import { StatusBadge } from "@/components/worker/StatusBadge";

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
  isNewUser,
}: any) {
  const [tab, setTab] = useState("pending");
  const [ratingTarget, setRatingTarget] = useState<any>(null);
  const list: any[] = tab === "pending" ? applications : isNewUser ? [] : PAST_JOBS;
  const savedJobs = jobs.filter((j: any) => favorites[j.id]);

  return (
    <div className="w-full h-full flex flex-col relative" style={{ background: COLORS.bg }}>
      <StatusBar />
      <div className="px-6 pt-3">
        <div style={{ fontFamily: "Poppins", fontWeight: 700, fontSize: 20, color: COLORS.secondary }}>Başvurularım</div>
      </div>

      <div className="px-6 mt-4 flex gap-1.5">
        <button
          onClick={() => setTab("pending")}
          className="flex-1 py-2.5 rounded-xl cursor-pointer"
          style={{ background: tab === "pending" ? COLORS.primary : COLORS.white, color: tab === "pending" ? "#FFFFFF" : COLORS.muted, fontFamily: "Poppins", fontWeight: 600, fontSize: 11 }}
        >
          Bekleyen ({applications.length})
        </button>
        <button
          onClick={() => setTab("history")}
          className="flex-1 py-2.5 rounded-xl cursor-pointer"
          style={{ background: tab === "history" ? COLORS.primary : COLORS.white, color: tab === "history" ? "#FFFFFF" : COLORS.muted, fontFamily: "Poppins", fontWeight: 600, fontSize: 11 }}
        >
          Geçmiş İşlerim
        </button>
        <button
          onClick={() => setTab("saved")}
          className="flex-1 py-2.5 rounded-xl cursor-pointer"
          style={{ background: tab === "saved" ? COLORS.primary : COLORS.white, color: tab === "saved" ? "#FFFFFF" : COLORS.muted, fontFamily: "Poppins", fontWeight: 600, fontSize: 11 }}
        >
          Kaydedilenler
        </button>
      </div>

      <div className="flex-1 overflow-y-auto px-6 mt-4 pb-24">
        {tab === "saved" ? (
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
            <div className="grid grid-cols-1 md:grid-cols-2 md:gap-x-3 items-start">
            {savedJobs.map((job: any) => (
              <JobCard key={job.id} job={job} isFavorite={true} onToggleFavorite={onToggleFavorite} onOpen={() => onOpenJob(job)} onQuickApply={onQuickApply} />
            ))}
            </div>
          )
        ) : list.length === 0 ? (
          <div className="flex flex-col items-center text-center mt-8 px-4">
            <div className="w-14 h-14 rounded-full flex items-center justify-center mb-3 border" style={{ background: COLORS.white, borderColor: COLORS.border }}>
              <Briefcase size={22} color={COLORS.textLight} />
            </div>
            <div style={{ fontFamily: "Poppins", fontWeight: 600, fontSize: 13, color: COLORS.secondary }}>
              {tab === "pending" ? "Henüz aktif başvurun yok" : "Henüz tamamlanan işin yok"}
            </div>
            <div style={{ fontFamily: "Poppins", fontWeight: 400, fontSize: 12, color: COLORS.textLight, marginTop: 4, lineHeight: 1.5 }}>
              {tab === "pending" ? "Ana sayfadaki ilanlara başvurduğunda burada listelenecek." : "Tamamladığın işler ve verdiğin puanlar burada listelenecek."}
            </div>
          </div>
        ) : (
          list.map((item: any) => (
            <div key={item.id} className="w-full rounded-2xl p-4 flex flex-col gap-1.5 mb-3 border" style={{ background: COLORS.white, borderColor: COLORS.border }}>
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div style={{ fontFamily: "Poppins", fontWeight: 600, fontSize: 14, color: COLORS.secondary }}>{item.title}</div>
                  <div style={{ fontFamily: "Poppins", fontWeight: 400, fontSize: 12, color: COLORS.muted }}>{item.company}</div>
                </div>
                <StatusBadge status={tab === "pending" ? item.status : "Tamamlandı"} />
              </div>
              <div className="flex items-center justify-between mt-1">
                <span style={{ fontFamily: "Poppins", fontSize: 11, color: COLORS.textLight }}>{item.date}</span>
              </div>

              {tab === "pending" && item.status === "Kabul Edildi" && (
                <button
                  onClick={() => onAddToCalendar(item)}
                  className="mt-2 w-full flex items-center justify-center gap-2 py-2.5 rounded-xl cursor-pointer"
                  style={{ background: "rgba(37,99,235,0.1)", color: COLORS.primary, fontFamily: "Poppins", fontWeight: 600, fontSize: 12 }}
                >
                  <CalendarPlus size={16} /> İş Gününü Takvime Ekle
                </button>
              )}

              {tab === "history" &&
                (jobRatings[item.id] ? (
                  <div className="flex items-center gap-1.5 mt-2 pt-2" style={{ borderTop: `1px solid ${COLORS.border}` }}>
                    <Star size={14} color={COLORS.accent} fill={COLORS.accent} />
                    <span style={{ fontFamily: "Poppins", fontWeight: 600, fontSize: 12, color: COLORS.secondary }}>{jobRatings[item.id].rating}.0</span>
                    <span style={{ fontFamily: "Poppins", fontWeight: 400, fontSize: 11, color: COLORS.textLight }}>verdiğiniz puan</span>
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
          ))
        )}
      </div>

      <BottomNav active="jobs" onNavigate={onNavigate} unreadCount={unreadCount} messageCount={messageCount} />

      {ratingTarget && (
        <RatingModal
          job={ratingTarget}
          onClose={() => setRatingTarget(null)}
          onSubmit={(stars: number, review: string) => {
            onRateJob(ratingTarget.id, { rating: stars, review });
            setRatingTarget(null);
          }}
        />
      )}
    </div>
  );
}
