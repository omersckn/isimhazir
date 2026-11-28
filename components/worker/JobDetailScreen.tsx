import type React from "react";
import { useEffect, useState } from "react";
import { ArrowLeft, Ban, MapPin, Clock, Star, Calendar, TrendingUp, ShieldCheck, CheckCircle2, Lock, EyeOff } from "lucide-react";
import type { Business, Job } from "@/types";
import { getBusinessByOwner } from "@/lib/services/businesses";
import { formatRating, summarizeReviews } from "@/lib/services/reviews";
import { ReviewList, useReviewsFor } from "@/components/reviews/ReviewList";
import { BusinessHeader } from "@/components/employer/EmployerProfileTab";
import { GalleryLightbox } from "@/components/ui/PhotoGallery";
import { COLORS } from "@/lib/theme";
import { parsePay } from "@/lib/utils";
import { AVG_MARKET_PAY } from "@/data/jobs";
import { DifficultyBadge } from "@/components/ui/DifficultyBadge";
import { StatusBar } from "@/components/ui/StatusBar";
import { ReportButton } from "@/components/reports/ReportSheet";
import { BlockUserButton } from "@/components/blocks/BlockUserButton";
import { isHiddenUser, useBlocks } from "@/lib/services/blocks";

export function JobDetailScreen({
  job,
  onBack,
  onApply,
  onMessage,
  onBlocked,
  applied = false,
  isOwnJob = false,
}: {
  job: Job;
  onBack: () => void;
  onApply: () => void;
  onMessage: () => void;
  // İlan sahibi engellenince çağrılır.
  onBlocked: () => void;
  applied?: boolean;
  isOwnJob?: boolean;
}) {
  // Başvur butonu durumu: kendi ilanı / zaten başvurulmuş / yayında değil / engelli → kilitli ve etiketli.
  const isActive = job.isActive;
  const blocks = useBlocks();
  const blocked = !isOwnJob && isHiddenUser(blocks, job.ownerId);
  const applyState: { label: string; icon: React.ReactNode | null; disabled: boolean } = isOwnJob
    ? { label: "Kendi İlanın", icon: <Lock size={15} />, disabled: true }
    : blocked
      ? { label: "Kullanılamıyor", icon: <Ban size={15} />, disabled: true }
      : applied
      ? { label: "Başvuruldu", icon: <CheckCircle2 size={16} />, disabled: true }
      : !isActive
        ? { label: "Yayında Değil", icon: <EyeOff size={15} />, disabled: true }
        : { label: "Başvur", icon: null, disabled: false };
  const [viewer, setViewer] = useState<{ photos: string[]; index: number } | null>(null);
  // İlanın bağlı olduğu işletme ve işverenin çalışanlardan aldığı değerlendirmeler (0012).
  const ownerId = job.ownerId;
  const [business, setBusiness] = useState<{ ownerId: string; value: Business | null } | null>(null);
  const { reviews, loading: reviewsLoading, error: reviewsError } = useReviewsFor(ownerId);
  const summary = summarizeReviews(reviews);
  const currentBusiness = business && business.ownerId === ownerId ? business.value : null;

  useEffect(() => {
    if (!ownerId) return;
    let cancelled = false;
    getBusinessByOwner(ownerId)
      .then((value) => {
        if (!cancelled) setBusiness({ ownerId, value });
      })
      .catch(() => {
        // İşletme bölümü gösterilmez.
      });
    return () => {
      cancelled = true;
    };
  }, [ownerId]);
  const gallery: string[] = Array.isArray(job.galleryUrls) ? job.galleryUrls : [];
  const payVal = parsePay(job.pay);
  const payDiff = Math.round(((payVal - AVG_MARKET_PAY) / AVG_MARKET_PAY) * 100);
  const payAnalysisText = payDiff > 0 ? `Piyasa ortalamasının %${payDiff} üzerinde` : payDiff < 0 ? `Piyasa ortalamasının %${Math.abs(payDiff)} altında` : "Piyasa ortalaması seviyesinde";

  return (
    <div className="w-full h-full flex flex-col" style={{ background: COLORS.white }}>
      <div className="relative h-44 flex-shrink-0 overflow-hidden" style={{ background: "linear-gradient(135deg,#1E293B,#0F172A)" }}>
        {job.coverImageUrl && (
          <>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={job.coverImageUrl} alt={`${job.title} kapak fotoğrafı`} className="absolute inset-0 w-full h-full object-cover" />
            <div className="absolute inset-0" style={{ background: "linear-gradient(180deg,rgba(15,23,42,0.45),rgba(15,23,42,0.1) 45%,rgba(15,23,42,0.35))" }} />
          </>
        )}
        <StatusBar />
        <button
          onClick={onBack}
          className="absolute left-4 w-9 h-9 rounded-full flex items-center justify-center cursor-pointer"
          style={{ top: "calc(env(safe-area-inset-top, 0px) + 16px)", background: "rgba(255,255,255,0.15)" }}
        >
          <ArrowLeft size={18} color="#FFFFFF" />
        </button>
        {!isOwnJob && job.id != null && (
          <div className="absolute right-4" style={{ top: "calc(env(safe-area-inset-top, 0px) + 16px)" }}>
            <ReportButton targetType="job" targetId={job.id} ownerId={ownerId} subject={`${job.title} · ${job.company}`} variant="overlay" />
          </div>
        )}
      </div>

      <div className="flex-1 overflow-y-auto px-6 pt-5 pb-28">
        <div className="flex items-start justify-between">
          <div>
            <div style={{ fontFamily: "Poppins", fontWeight: 700, fontSize: 20, color: COLORS.secondary }}>{job.title}</div>
            <div style={{ fontFamily: "Poppins", fontWeight: 400, fontSize: 13, color: COLORS.muted, marginTop: 2 }}>{job.company}</div>
          </div>
          <div className="flex items-center gap-1">
            <Star size={14} color={COLORS.accent} fill={COLORS.accent} />
            <span style={{ fontFamily: "Poppins", fontSize: 13, color: COLORS.secondary, fontWeight: 600 }}>
              {summary.count ? `${formatRating(summary.average)} (${summary.count})` : ownerId && !reviewsLoading ? "Yeni" : `${job.rating} (${job.reviews})`}
            </span>
          </div>
        </div>

        <div className="mt-3 flex items-center gap-2">
          <span className="px-3 py-1 rounded-full" style={{ background: "rgba(16,185,129,0.15)", color: COLORS.success, fontFamily: "Poppins", fontWeight: 600, fontSize: 13 }}>
            {job.pay}
          </span>
          {job.difficulty && <DifficultyBadge level={job.difficulty} />}
        </div>

        <div className="mt-2 flex items-center gap-1.5">
          <TrendingUp size={14} color={payDiff >= 0 ? COLORS.success : "#EF4444"} />
          <span style={{ fontFamily: "Poppins", fontSize: 11, color: payDiff >= 0 ? COLORS.success : "#EF4444", fontWeight: 500 }}>
            {payAnalysisText}
          </span>
        </div>

        <div className="mt-6 flex flex-col gap-4">
          <div className="flex items-center gap-3">
            <Clock size={17} color={COLORS.primary} />
            <div>
              <div style={{ fontFamily: "Poppins", fontWeight: 600, fontSize: 13, color: COLORS.secondary }}>Çalışma Saatleri</div>
              <div style={{ fontFamily: "Poppins", fontWeight: 400, fontSize: 12, color: COLORS.muted }}>{job.hours}</div>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <Calendar size={17} color={COLORS.primary} />
            <div>
              <div style={{ fontFamily: "Poppins", fontWeight: 600, fontSize: 13, color: COLORS.secondary }}>Tarih</div>
              <div style={{ fontFamily: "Poppins", fontWeight: 400, fontSize: 12, color: COLORS.muted }}>{job.date}</div>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <MapPin size={17} color={COLORS.primary} />
            <div>
              <div style={{ fontFamily: "Poppins", fontWeight: 600, fontSize: 13, color: COLORS.secondary }}>Konum</div>
              <div style={{ fontFamily: "Poppins", fontWeight: 400, fontSize: 12, color: COLORS.muted }}>{job.location}</div>
            </div>
          </div>
        </div>

        <div className="mt-6 rounded-2xl p-4 border" style={{ background: COLORS.bg, borderColor: COLORS.border }}>
          <div className="flex items-center gap-2 mb-3">
            <ShieldCheck size={18} color={COLORS.primary} />
            <span style={{ fontFamily: "Poppins", fontWeight: 700, fontSize: 13, color: COLORS.secondary }}>İşveren Profili</span>
          </div>
          <div className="flex flex-col gap-2.5">
            <div className="flex items-center justify-between">
              <span style={{ fontFamily: "Poppins", fontSize: 12, color: COLORS.muted }}>Çalışan Memnuniyeti</span>
              <span style={{ fontFamily: "Poppins", fontWeight: 600, fontSize: 12, color: COLORS.primary }}>
                {reviewsLoading ? "…" : summary.count ? `${formatRating(summary.average)} / 5` : "Henüz değerlendirilmedi"}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span style={{ fontFamily: "Poppins", fontSize: 12, color: COLORS.muted }}>Çalışan Yorumu</span>
              <span style={{ fontFamily: "Poppins", fontWeight: 600, fontSize: 12, color: COLORS.secondary }}>{reviewsLoading ? "…" : summary.count}</span>
            </div>
            {currentBusiness?.businessType && (
              <div className="flex items-center justify-between">
                <span style={{ fontFamily: "Poppins", fontSize: 12, color: COLORS.muted }}>İşletme Türü</span>
                <span style={{ fontFamily: "Poppins", fontWeight: 600, fontSize: 12, color: COLORS.secondary }}>{currentBusiness.businessType}</span>
              </div>
            )}
          </div>
          {ownerId && !isOwnJob && (
            <div className="mt-2 flex flex-wrap items-center justify-end gap-x-4">
              <ReportButton targetType="profile" targetId={ownerId} ownerId={ownerId} subject={job.company} label="İşvereni şikayet et" />
              <BlockUserButton userId={ownerId} name={job.company} label="İşvereni engelle" onBlocked={onBlocked} />
            </div>
          )}
        </div>

        <div className="mt-6">
          <div style={{ fontFamily: "Poppins", fontWeight: 600, fontSize: 13, color: COLORS.secondary }}>Açıklama</div>
          <div style={{ fontFamily: "Poppins", fontWeight: 400, fontSize: 12, color: COLORS.muted, marginTop: 4, lineHeight: 1.7 }}>{job.description}</div>
        </div>

        {gallery.length > 0 && (
          <div className="mt-6">
            <div style={{ fontFamily: "Poppins", fontWeight: 600, fontSize: 13, color: COLORS.secondary }}>İşyerinden Görseller</div>
            <div className="mt-2 flex gap-2 overflow-x-auto no-scrollbar">
              {gallery.map((url, i) => (
                <button
                  key={url}
                  onClick={() => setViewer({ photos: gallery, index: i })}
                  className="w-28 h-24 rounded-2xl overflow-hidden border flex-shrink-0 cursor-pointer"
                  style={{ borderColor: COLORS.border }}
                  aria-label={`Görsel ${i + 1}`}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={url} alt="" className="w-full h-full object-cover" />
                </button>
              ))}
            </div>
          </div>
        )}

        {currentBusiness && (
          <div className="mt-6">
            <div style={{ fontFamily: "Poppins", fontWeight: 600, fontSize: 13, color: COLORS.secondary, marginBottom: 8 }}>İşletme Hakkında</div>
            <BusinessHeader
              business={currentBusiness}
              rating={summary}
              ratingLoading={reviewsLoading}
              onOpenGallery={(photos, index) => setViewer({ photos, index })}
            />
          </div>
        )}

        {ownerId && (
          <div className="mt-6">
            <div style={{ fontFamily: "Poppins", fontWeight: 600, fontSize: 13, color: COLORS.secondary, marginBottom: 8 }}>Çalışanların Değerlendirmeleri</div>
            <ReviewList
              reviews={reviews}
              loading={reviewsLoading}
              error={reviewsError}
              emptyText="Bu işverenle çalışan kimse henüz değerlendirme yapmadı."
            />
          </div>
        )}
      </div>

      <div className="absolute bottom-0 left-0 right-0 px-6 py-4 border-t flex gap-3" style={{ paddingBottom: "calc(1rem + env(safe-area-inset-bottom, 0px))", background: COLORS.white, borderColor: COLORS.border }}>
        {!isOwnJob && !blocked && (
        <button
          onClick={onMessage}
          className="flex-1 py-3.5 rounded-xl border-2 cursor-pointer"
          style={{ background: COLORS.white, borderColor: COLORS.secondary, color: COLORS.secondary, fontFamily: "Poppins", fontWeight: 600, fontSize: 13 }}
        >
          İşverene Mesaj Gönder
        </button>
        )}
        <button
          onClick={applyState.disabled ? undefined : onApply}
          disabled={applyState.disabled}
          aria-disabled={applyState.disabled}
          className="flex-1 py-3.5 rounded-xl cursor-pointer disabled:cursor-not-allowed flex items-center justify-center gap-1.5"
          style={{
            background: applyState.disabled ? (applied ? "rgba(16,185,129,0.15)" : COLORS.bg) : COLORS.primary,
            color: applyState.disabled ? (applied ? COLORS.success : COLORS.muted) : "#FFFFFF",
            border: applyState.disabled && !applied ? `1px solid ${COLORS.border}` : "none",
            fontFamily: "Poppins",
            fontWeight: 600,
            fontSize: applyState.disabled ? 14 : 15,
          }}
        >
          {applyState.icon}
          {applyState.label}
        </button>
      </div>

      {viewer && <GalleryLightbox photos={viewer.photos} initialIndex={viewer.index} onClose={() => setViewer(null)} />}
    </div>
  );
}
