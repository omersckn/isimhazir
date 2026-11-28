import type React from "react";
import { useState } from "react";
import { Ban, Building2, CheckCircle2, ChevronRight, FileText, LogOut, MapPin, Navigation, Pencil, Star, Trash2, X } from "lucide-react";
import type { Business, ShowToast, UserProfile } from "@/types";
import { COLORS } from "@/lib/theme";
import { CATEGORIES } from "@/data/categories";
import { RatingInline, ReviewList, useReviewsFor } from "@/components/reviews/ReviewList";
import { formatRating, summarizeReviews } from "@/lib/services/reviews";
import { CoverCarousel, GalleryLightbox } from "@/components/ui/PhotoGallery";
import { BottomSheet, EmptyState, PrimaryButton, cardStyle, font } from "@/components/employer/ui";
import { BlockedUsersList } from "@/components/blocks/BlockedUsersList";

// İşletmenin kapak alanında gezilen fotoğrafları: kapak önce, ardından galeri (tekrarsız).
export function businessPhotos(business: Business): string[] {
  return [...new Set([business.coverUrl, ...business.galleryUrls].filter((u): u is string => !!u))];
}

// İşletme profili üst alanı (Twitter/X düzeni): tek kapak fotoğrafı + nokta göstergesi, kapağın alt
// kenarından taşan çerçeveli logo, altında ad / kategori / konum / puan. İşveren profilinde ve ilan
// detayında ortak görünüm.
export function BusinessHeader({
  business,
  rating,
  ratingLoading = false,
  action,
  onOpenGallery,
}: {
  business: Business;
  // Çalışanlardan gelen ortalama puan (reviews); yoksa "Yeni" gösterilir.
  rating?: { average: number; count: number } | null;
  ratingLoading?: boolean;
  // Logonun sağında, kapağın hemen altında duran buton (ör. "Profili Düzenle").
  action?: React.ReactNode;
  onOpenGallery?: (photos: string[], index: number) => void;
}) {
  const category = CATEGORIES.find((c) => c.key === business.category);
  const CategoryIcon = category?.icon ?? Building2;
  const photos = businessPhotos(business);
  return (
    <div className="rounded-2xl border overflow-hidden" style={cardStyle}>
      <CoverCarousel photos={photos} alt={`${business.name} fotoğrafı`} height={150} onOpen={(i) => onOpenGallery?.(photos, i)} />
      <div className="px-4 pb-4">
        <div className="flex items-end justify-between gap-3">
          <div
            className="relative w-20 h-20 -mt-10 rounded-2xl overflow-hidden flex items-center justify-center flex-shrink-0"
            style={{
              zIndex: 1,
              border: `4px solid ${COLORS.white}`,
              boxShadow: "0 4px 12px rgba(15,23,42,0.18)",
              background: business.logoUrl ? COLORS.white : "linear-gradient(135deg,#2563EB,#0F172A)",
            }}
          >
            {business.logoUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={business.logoUrl} alt={`${business.name} logosu`} className="w-full h-full object-cover" />
            ) : (
              <Building2 size={28} color="#FFFFFF" />
            )}
          </div>
          {action && <div className="pt-2.5 flex-shrink-0">{action}</div>}
        </div>

        <div className="mt-2.5" style={{ ...font(700, 18), lineHeight: 1.25 }}>
          {business.name}
        </div>
        <div className="flex items-center gap-1.5 mt-1 min-w-0" style={font(500, 12, COLORS.muted)}>
          <CategoryIcon size={13} color={category?.color ?? COLORS.muted} className="flex-shrink-0" />
          <span className="truncate">
            {category?.label ?? business.category}
            {business.businessType ? ` · ${business.businessType}` : ""}
          </span>
        </div>
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 mt-1.5" style={font(500, 12, COLORS.muted)}>
          <span className="inline-flex items-center gap-1 min-w-0">
            <MapPin size={13} className="flex-shrink-0" />
            <span className="truncate">{business.location}</span>
          </span>
          <span className="inline-flex items-center gap-1">
            <Star size={13} color={COLORS.accent} fill={COLORS.accent} />
            {ratingLoading ? (
              <span>…</span>
            ) : rating && rating.count > 0 ? (
              <>
                <span style={font(700, 12)}>{formatRating(rating.average)}</span>
                <span>({rating.count} değerlendirme)</span>
              </>
            ) : (
              <span>Yeni işletme</span>
            )}
          </span>
        </div>

        {business.address && (
          <div className="flex items-start gap-1.5 mt-2" style={{ ...font(400, 11, COLORS.textLight), lineHeight: 1.5 }}>
            <Navigation size={12} className="flex-shrink-0 mt-0.5" /> {business.address}
          </div>
        )}
        <div style={{ ...font(400, 12, business.description.trim() ? COLORS.muted : COLORS.textLight), lineHeight: 1.7, whiteSpace: "pre-wrap", marginTop: 10 }}>
          {business.description.trim() || "Henüz işletme açıklaması eklenmedi."}
        </div>
      </div>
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
  onLogout,
  onDeleteAccount,
  onOpenLegal,
  showToast,
}: {
  user: UserProfile;
  business: Business | null;
  loading: boolean;
  error: string | null;
  reviewsReloadKey: number;
  onEdit: () => void;
  onLogout: () => void;
  onDeleteAccount: () => void;
  onOpenLegal: () => void;
  showToast?: ShowToast;
}) {
  const [showBlocked, setShowBlocked] = useState(false);
  const [gallery, setGallery] = useState<{ photos: string[]; index: number } | null>(null);
  const { reviews, loading: reviewsLoading, error: reviewsError } = useReviewsFor(user.id, reviewsReloadKey);
  const summary = summarizeReviews(reviews);

  if (loading) {
    return <div className="h-72 rounded-2xl border motion-safe:animate-pulse" style={{ background: COLORS.white, borderColor: COLORS.border }} />;
  }

  return (
    <div className="flex flex-col gap-4">
      {error && <div style={{ ...font(500, 12, "#EF4444"), lineHeight: 1.5 }}>{error}</div>}
      {business ? (
        <BusinessHeader
          business={business}
          rating={summary}
          ratingLoading={reviewsLoading}
          onOpenGallery={(photos, index) => setGallery({ photos, index })}
          action={
            <button
              type="button"
              onClick={onEdit}
              className="px-3.5 py-1.5 rounded-full border inline-flex items-center gap-1.5 cursor-pointer"
              style={{ background: COLORS.white, borderColor: COLORS.border, ...font(600, 12) }}
            >
              <Pencil size={13} /> Profili Düzenle
            </button>
          }
        />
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

      <div className="rounded-2xl border overflow-hidden" style={cardStyle}>
        <button onClick={() => setShowBlocked(true)} className="w-full flex items-center gap-3 px-4 py-3.5 cursor-pointer border-b text-left" style={{ borderColor: COLORS.border }}>
          <Ban size={16} color={COLORS.primary} />
          <span className="flex-1">
            <span className="block" style={font(600, 13)}>Engellenen Kullanıcılar</span>
            <span className="block" style={font(400, 11, COLORS.muted)}>Engellediğin kişileri gör, engeli kaldır</span>
          </span>
          <ChevronRight size={16} color={COLORS.border} />
        </button>
        <button onClick={onOpenLegal} className="w-full flex items-center gap-3 px-4 py-3.5 cursor-pointer border-b" style={{ borderColor: COLORS.border }}>
          <FileText size={16} color={COLORS.primary} />
          <span style={font(600, 13)}>Kullanım Koşulları ve Gizlilik</span>
        </button>
        <button onClick={onLogout} className="w-full flex items-center gap-3 px-4 py-3.5 cursor-pointer border-b" style={{ borderColor: COLORS.border }}>
          <LogOut size={16} color="#EF4444" />
          <span style={font(600, 13, "#EF4444")}>Çıkış Yap</span>
        </button>
        <button onClick={onDeleteAccount} className="w-full flex items-center gap-3 px-4 py-3.5 cursor-pointer text-left">
          <Trash2 size={16} color="#EF4444" />
          <span className="flex-1">
            <span className="block" style={font(600, 13, "#EF4444")}>Hesabımı Sil</span>
            <span className="block" style={font(400, 11, COLORS.muted)}>Hesabını, işletmeni ve tüm ilanlarını kalıcı olarak siler</span>
          </span>
        </button>
      </div>

      {gallery && <GalleryLightbox photos={gallery.photos} initialIndex={gallery.index} onClose={() => setGallery(null)} />}

      {showBlocked && (
        <BottomSheet
          title="Engellenen Kullanıcılar"
          subtitle="Engellediğin kişiler sana mesaj gönderemez, başvuru yapamaz ve davet alamaz"
          onClose={() => setShowBlocked(false)}
          height="80%"
        >
          <BlockedUsersList
            onToast={(msg, ok) =>
              showToast?.(msg, ok ? <CheckCircle2 size={14} color="#FFFFFF" /> : <X size={14} color="#FFFFFF" />)
            }
          />
        </BottomSheet>
      )}
    </div>
  );
}
