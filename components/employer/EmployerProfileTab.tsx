import { useState } from "react";
import { Building2, MapPin, Navigation, Pencil, Star, X } from "lucide-react";
import type { Business, UserProfile } from "@/types";
import { COLORS } from "@/lib/theme";
import { CATEGORIES } from "@/data/categories";
import { RatingInline, ReviewList, useReviewsFor } from "@/components/reviews/ReviewList";
import { Chip, EmptyState, OutlineButton, PrimaryButton, cardStyle, font } from "@/components/employer/ui";

// İşletme kartı: işveren profilinde ve ilan detayında ortak görünüm.
export function BusinessHeader({ business, onOpenImage }: { business: Business; onOpenImage?: (url: string) => void }) {
  const category = CATEGORIES.find((c) => c.key === business.category);
  const CategoryIcon = category?.icon ?? Building2;
  return (
    <div className="rounded-2xl border overflow-hidden" style={cardStyle}>
      <div className="relative h-32" style={{ background: "linear-gradient(135deg,#1E293B,#0F172A)" }}>
        {business.coverUrl && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={business.coverUrl} alt={`${business.name} kapak fotoğrafı`} className="absolute inset-0 w-full h-full object-cover" />
        )}
      </div>
      <div className="px-4 pb-4">
        <div className="flex items-end gap-3 -mt-8">
          <div
            className="w-16 h-16 rounded-2xl border-2 overflow-hidden flex items-center justify-center flex-shrink-0"
            style={{ borderColor: COLORS.white, background: business.logoUrl ? COLORS.white : "linear-gradient(135deg,#2563EB,#0F172A)" }}
          >
            {business.logoUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={business.logoUrl} alt={`${business.name} logosu`} className="w-full h-full object-cover" />
            ) : (
              <Building2 size={24} color="#FFFFFF" />
            )}
          </div>
        </div>
        <div className="mt-2" style={font(700, 16)}>
          {business.name}
        </div>
        <div className="flex flex-wrap items-center gap-1.5 mt-1.5">
          <Chip tint={category?.tint ?? COLORS.bg} color={category?.color ?? COLORS.muted}>
            <CategoryIcon size={11} /> {category?.label ?? business.category}
          </Chip>
          {business.businessType && (
            <Chip tint={COLORS.bg} color={COLORS.muted}>
              {business.businessType}
            </Chip>
          )}
          <Chip tint={COLORS.bg} color={COLORS.muted}>
            <MapPin size={11} /> {business.location}
          </Chip>
        </div>
        {business.address && (
          <div className="flex items-start gap-1.5 mt-2" style={{ ...font(400, 11, COLORS.muted), lineHeight: 1.5 }}>
            <Navigation size={12} className="flex-shrink-0 mt-0.5" /> {business.address}
          </div>
        )}
        <div style={{ ...font(400, 12, business.description.trim() ? COLORS.muted : COLORS.textLight), lineHeight: 1.7, whiteSpace: "pre-wrap", marginTop: 10 }}>
          {business.description.trim() || "Henüz işletme açıklaması eklenmedi."}
        </div>
        {business.galleryUrls.length > 0 && (
          <div className="mt-3 flex gap-2 overflow-x-auto no-scrollbar">
            {business.galleryUrls.map((url, i) => (
              <button
                key={url}
                type="button"
                onClick={() => onOpenImage?.(url)}
                className="w-24 h-20 rounded-xl overflow-hidden border flex-shrink-0 cursor-pointer"
                style={{ borderColor: COLORS.border }}
                aria-label={`İşletme fotoğrafı ${i + 1}`}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={url} alt="" className="w-full h-full object-cover" />
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export function ImageViewer({ url, onClose }: { url: string; onClose: () => void }) {
  return (
    <div
      className="absolute inset-0 flex items-center justify-center p-4"
      style={{ background: "rgba(0,0,0,0.85)", zIndex: 70 }}
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Görsel"
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={url} alt="" className="max-w-full max-h-full rounded-2xl object-contain" />
      <button
        onClick={onClose}
        aria-label="Kapat"
        className="absolute w-9 h-9 rounded-full flex items-center justify-center cursor-pointer"
        style={{ top: "calc(env(safe-area-inset-top, 0px) + 16px)", right: 16, background: "rgba(255,255,255,0.15)" }}
      >
        <X size={18} color="#FFFFFF" />
      </button>
    </div>
  );
}

// İşveren "Profil" sekmesi: tek işletme profili, düzenleme ve işçilerden gelen tüm değerlendirmeler.
export function EmployerProfileTab({
  user,
  business,
  loading,
  error,
  reviewsReloadKey,
  onEdit,
}: {
  user: UserProfile;
  business: Business | null;
  loading: boolean;
  error: string | null;
  reviewsReloadKey: number;
  onEdit: () => void;
}) {
  const [viewerUrl, setViewerUrl] = useState<string | null>(null);
  const { reviews, loading: reviewsLoading, error: reviewsError } = useReviewsFor(user.id, reviewsReloadKey);

  if (loading) {
    return <div className="h-72 rounded-2xl border motion-safe:animate-pulse" style={{ background: COLORS.white, borderColor: COLORS.border }} />;
  }

  return (
    <div className="flex flex-col gap-4">
      {error && <div style={{ ...font(500, 12, "#EF4444"), lineHeight: 1.5 }}>{error}</div>}
      {business ? (
        <>
          <BusinessHeader business={business} onOpenImage={setViewerUrl} />
          <OutlineButton onClick={onEdit}>
            <Pencil size={14} /> Profili Düzenle
          </OutlineButton>
        </>
      ) : (
        !error && (
          <div className="rounded-2xl border p-4" style={cardStyle}>
            <EmptyState
              icon={Building2}
              title="İşletme profilin henüz yok"
              text="İlan açmadan önce işletmeni tanıt: adı, sektörü, konumu, açıklaması ve fotoğrafları. Tüm ilanların bu işletme adına yayınlanır."
            />
            <div className="mt-4">
              <PrimaryButton onClick={onEdit} tone="success">
                <Building2 size={15} /> İşletme Profilini Oluştur
              </PrimaryButton>
            </div>
          </div>
        )
      )}

      <div>
        <div className="flex items-center justify-between mb-2">
          <span className="flex items-center gap-1.5" style={font(600, 13)}>
            <Star size={14} color={COLORS.accent} fill={COLORS.accent} /> Çalışanlardan Gelen Değerlendirmeler
          </span>
          {!reviewsLoading && reviews.length > 0 && <RatingInline reviews={reviews} />}
        </div>
        <ReviewList
          reviews={reviews}
          loading={reviewsLoading}
          error={reviewsError}
          emptyText="Birlikte çalıştığın işçiler iş bitiminde seni değerlendirdiğinde puan ve yorumlar burada listelenir. İşçiler ilanlarını incelerken bunları görür."
        />
      </div>

      {viewerUrl && <ImageViewer url={viewerUrl} onClose={() => setViewerUrl(null)} />}
    </div>
  );
}
