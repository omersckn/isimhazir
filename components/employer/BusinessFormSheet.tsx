import type React from "react";
import { useRef, useState } from "react";
import { Building2, ImagePlus, Loader2, LocateFixed, Lock, Plus, Save, X } from "lucide-react";
import type { Business, BusinessInput, ShowToast } from "@/types";
import { COLORS } from "@/lib/theme";
import { JobImageError, removeJobImages, uploadJobImage } from "@/lib/services/jobs";
import { MAX_BUSINESS_GALLERY } from "@/lib/services/businesses";
import { type Coords, geocodePlace, requestDeviceLocation } from "@/lib/geo";
import { CATEGORIES } from "@/data/categories";
import { fieldLabelStyle, fieldStyle } from "@/components/settings/styles";
import { BottomSheet, PrimaryButton, font } from "@/components/employer/ui";

const MAX_FILE_MB = 15;
type Slot = "logo" | "cover" | "gallery";

function Field({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <div style={fieldLabelStyle}>{label}</div>
      {children}
      {hint && <div style={{ ...font(400, 10, COLORS.textLight), marginTop: 4, lineHeight: 1.5 }}>{hint}</div>}
    </label>
  );
}

function RemoveButton({ onClick }: { onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label="Görseli kaldır"
      className="absolute top-1.5 right-1.5 w-6 h-6 rounded-full flex items-center justify-center cursor-pointer"
      style={{ background: "rgba(15,23,42,0.7)" }}
    >
      <X size={12} color="#FFFFFF" />
    </button>
  );
}

function UploadInput({ multiple, disabled, onFiles }: { multiple?: boolean; disabled: boolean; onFiles: (files: File[]) => void }) {
  return (
    <input
      type="file"
      accept="image/*"
      multiple={multiple}
      className="sr-only"
      disabled={disabled}
      onChange={(e) => {
        const files = Array.from(e.target.files ?? []);
        e.target.value = "";
        onFiles(files);
      }}
    />
  );
}

// İşverenin tek işletme profili: oluşturma ve düzenleme. İlanlar firma adı, sektör ve konumu buradan alır.
export function BusinessFormSheet({
  ownerId,
  business,
  defaultName,
  categoryLocked,
  onClose,
  onSave,
  showToast,
}: {
  ownerId: string;
  business: Business | null;
  defaultName: string;
  // İlan açılmış işletmenin sektörü değiştirilemez (veritabanı da engeller).
  categoryLocked: boolean;
  onClose: () => void;
  onSave: (input: BusinessInput) => Promise<boolean>;
  showToast: ShowToast;
}) {
  const [name, setName] = useState(business?.name ?? defaultName);
  const [businessType, setBusinessType] = useState(business?.businessType ?? "");
  const [category, setCategory] = useState(business?.category ?? "Garson");
  const [location, setLocation] = useState(business?.location ?? "");
  const [address, setAddress] = useState(business?.address ?? "");
  const [description, setDescription] = useState(business?.description ?? "");
  const [logo, setLogo] = useState<string | null>(business?.logoUrl ?? null);
  const [cover, setCover] = useState<string | null>(business?.coverUrl ?? null);
  const [gallery, setGallery] = useState<string[]>(business?.galleryUrls ?? []);
  // Kesin konum (cihazdan). Yoksa kayıtta konum metninden il/ilçe koordinatı çıkarılır (lib/geo.ts).
  const [deviceCoords, setDeviceCoords] = useState<Coords | null>(null);
  const [locating, setLocating] = useState(false);
  const [uploading, setUploading] = useState<Slot | null>(null);
  const [saving, setSaving] = useState(false);
  // Bu oturumda yüklenen ama kaydedilmeyen görseller kapanışta silinir.
  // Daha önce kaydedilmiş görseller silinmez: yayındaki ilanlar onları kapak olarak kullanıyor olabilir.
  const uploaded = useRef<string[]>([]);
  const saved = useRef(false);

  const errorIcon = <X size={14} color="#FFFFFF" />;

  const discardIfNew = (urls: (string | null)[]) => {
    const fresh = urls.filter((u): u is string => !!u && uploaded.current.includes(u));
    if (fresh.length === 0) return;
    uploaded.current = uploaded.current.filter((u) => !fresh.includes(u));
    removeJobImages(fresh).catch(() => {
      // En iyi çaba.
    });
  };

  const upload = async (files: File[], slot: Slot) => {
    const valid = files.filter((f) => f.type.startsWith("image/") && f.size <= MAX_FILE_MB * 1024 * 1024);
    if (valid.length < files.length) showToast(`Yalnızca ${MAX_FILE_MB} MB altındaki görseller yüklenebilir`, errorIcon);
    if (valid.length === 0) return;
    setUploading(slot);
    try {
      if (slot === "gallery") {
        const room = MAX_BUSINESS_GALLERY - gallery.length;
        const urls: string[] = [];
        for (const file of valid.slice(0, room)) {
          const url = await uploadJobImage(ownerId, file);
          uploaded.current.push(url);
          urls.push(url);
        }
        setGallery((prev) => [...prev, ...urls].slice(0, MAX_BUSINESS_GALLERY));
        if (valid.length > room) showToast(`En fazla ${MAX_BUSINESS_GALLERY} fotoğraf eklenebilir`, errorIcon);
      } else {
        const url = await uploadJobImage(ownerId, valid[0]);
        uploaded.current.push(url);
        if (slot === "logo") {
          discardIfNew([logo]);
          setLogo(url);
        } else {
          discardIfNew([cover]);
          setCover(url);
        }
      }
    } catch (err) {
      showToast(err instanceof JobImageError ? err.message : "Görsel yüklenemedi, tekrar deneyin", errorIcon);
    } finally {
      setUploading(null);
    }
  };

  const close = () => {
    if (!saved.current) discardIfNew([...uploaded.current]);
    onClose();
  };

  const submit = async () => {
    if (saving || uploading) return;
    if (name.trim().length < 2) {
      showToast("İşletme adını girin", errorIcon);
      return;
    }
    if (location.trim().length < 2) {
      showToast("İşletmenin konumunu girin (ör. Kadıköy, İstanbul)", errorIcon);
      return;
    }
    setSaving(true);
    // Koordinat önceliği: bu oturumda alınan cihaz konumu → konum değişmediyse kayıtlı koordinat → il/ilçe eşleşmesi.
    const locationChanged = location.trim() !== (business?.location ?? "").trim();
    const kept = !locationChanged && business?.latitude != null && business?.longitude != null ? { lat: business.latitude, lng: business.longitude } : null;
    const coords = deviceCoords ?? kept ?? geocodePlace(location);
    const ok = await onSave({
      name,
      businessType,
      category,
      location,
      address,
      description,
      logoUrl: logo,
      coverUrl: cover,
      galleryUrls: gallery,
      latitude: coords?.lat ?? null,
      longitude: coords?.lng ?? null,
    });
    setSaving(false);
    if (ok) {
      saved.current = true;
      // Kaydedilen hâlde artık kullanılmayan yeni yüklemeler temizlenir.
      const kept = new Set([logo, cover, ...gallery]);
      discardIfNew(uploaded.current.filter((u) => !kept.has(u)));
      onClose();
    }
  };

  const busy = uploading !== null;

  return (
    <BottomSheet
      title={business ? "İşletme Profilini Düzenle" : "İşletme Profilini Oluştur"}
      subtitle="Her işveren hesabının tek bir işletmesi olur; tüm ilanların bu işletme adına açılır."
      onClose={close}
      footer={
        <PrimaryButton onClick={submit} disabled={saving || busy} tone="success">
          {saving ? <Loader2 size={16} className="motion-safe:animate-spin" /> : <Save size={16} />}
          {saving ? "Kaydediliyor…" : "Kaydet"}
        </PrimaryButton>
      }
    >
      <div className="flex flex-col gap-3.5 pb-2">
        {/* Kapak + logo */}
        <div>
          <div style={fieldLabelStyle}>Kapak Fotoğrafı ve Logo</div>
          <div className="relative">
            {cover ? (
              <div className="relative w-full h-36 rounded-2xl overflow-hidden border" style={{ borderColor: COLORS.border }}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={cover} alt="İşletme kapak fotoğrafı" className="w-full h-full object-cover" />
                <RemoveButton
                  onClick={() => {
                    discardIfNew([cover]);
                    setCover(null);
                  }}
                />
              </div>
            ) : (
              <label
                className="w-full h-36 rounded-2xl border-2 border-dashed flex flex-col items-center justify-center gap-1.5 cursor-pointer"
                style={{ borderColor: COLORS.border, background: COLORS.bg }}
              >
                {uploading === "cover" ? <Loader2 size={22} color={COLORS.primary} className="motion-safe:animate-spin" /> : <ImagePlus size={22} color={COLORS.primary} />}
                <span style={font(600, 12, COLORS.primary)}>{uploading === "cover" ? "Yükleniyor…" : "Kapak fotoğrafı ekle"}</span>
                <span style={font(400, 10, COLORS.textLight)}>Mekânın dışı, salon veya çalışma alanı</span>
                <UploadInput disabled={busy} onFiles={(f) => upload(f, "cover")} />
              </label>
            )}
            {/* Logo, kapağın sol alt köşesinde */}
            <div className="absolute -bottom-6 left-4">
              {logo ? (
                <div className="relative w-16 h-16 rounded-2xl overflow-hidden border-2" style={{ borderColor: COLORS.white, background: COLORS.white }}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={logo} alt="İşletme logosu" className="w-full h-full object-cover" />
                  <button
                    type="button"
                    onClick={() => {
                      discardIfNew([logo]);
                      setLogo(null);
                    }}
                    aria-label="Logoyu kaldır"
                    className="absolute top-0.5 right-0.5 w-5 h-5 rounded-full flex items-center justify-center cursor-pointer"
                    style={{ background: "rgba(15,23,42,0.7)" }}
                  >
                    <X size={10} color="#FFFFFF" />
                  </button>
                </div>
              ) : (
                <label
                  className="w-16 h-16 rounded-2xl border-2 flex flex-col items-center justify-center cursor-pointer"
                  style={{ borderColor: COLORS.white, background: COLORS.bg, boxShadow: "0 1px 3px rgba(0,0,0,0.12)" }}
                  aria-label="Logo ekle"
                >
                  {uploading === "logo" ? <Loader2 size={16} color={COLORS.primary} className="motion-safe:animate-spin" /> : <Building2 size={18} color={COLORS.primary} />}
                  <span style={font(600, 9, COLORS.primary)}>Logo</span>
                  <UploadInput disabled={busy} onFiles={(f) => upload(f, "logo")} />
                </label>
              )}
            </div>
          </div>
        </div>

        <div className="mt-6">
          <Field label="İşletme / Mekân Adı">
            <input value={name} onChange={(e) => setName(e.target.value.slice(0, 120))} placeholder="Örn: Kahve Durağı Kafe & Mutfak" style={fieldStyle} />
          </Field>
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          <Field label="İşletme Türü">
            <input value={businessType} onChange={(e) => setBusinessType(e.target.value.slice(0, 60))} placeholder="Örn: Kafe, Depo, Catering" style={fieldStyle} />
          </Field>
          <Field label="Sektör / Tema">
            <div className="relative">
              <select value={category} onChange={(e) => setCategory(e.target.value)} disabled={categoryLocked} style={{ ...fieldStyle, opacity: categoryLocked ? 0.7 : 1 }}>
                {CATEGORIES.filter((c) => c.key !== "all").map((c) => (
                  <option key={c.key} value={c.key}>
                    {c.label}
                  </option>
                ))}
              </select>
            </div>
          </Field>
        </div>
        {categoryLocked && (
          <div className="flex items-start gap-1.5 -mt-2" style={{ ...font(400, 10, COLORS.textLight), lineHeight: 1.5 }}>
            <Lock size={11} className="flex-shrink-0 mt-0.5" /> İlan açılmış işletmenin sektörü değiştirilemez; geçmiş ilanlar ve işçi deneyimleri tutarlı kalır.
          </div>
        )}

        <Field
          label="Konum"
          hint={
            deviceCoords
              ? "Cihaz konumu kaydedilecek; işçilere mesafe buna göre gösterilir."
              : geocodePlace(location)
                ? "İlanların bu konumla yayınlanır; mesafe ilçe/il merkezine göre yaklaşık hesaplanır."
                : "İlçe ve il yaz (ör. Kadıköy, İstanbul) ki işçiler mesafeyi görebilsin."
          }
        >
          <input
            value={location}
            onChange={(e) => {
              setLocation(e.target.value.slice(0, 120));
            }}
            placeholder="Örn: Moda, Kadıköy, İstanbul"
            style={fieldStyle}
          />
        </Field>
        <button
          type="button"
          disabled={locating}
          onClick={async () => {
            setLocating(true);
            try {
              const point = await requestDeviceLocation();
              setDeviceCoords({ lat: point.lat, lng: point.lng });
              showToast("Konum alındı; kaydettiğinde işletmene işlenecek");
            } catch (err) {
              showToast(err instanceof Error ? err.message : "Konum alınamadı", errorIcon);
            } finally {
              setLocating(false);
            }
          }}
          className="-mt-2 self-start flex items-center gap-1.5 cursor-pointer disabled:cursor-wait"
          style={font(600, 11, deviceCoords ? COLORS.success : COLORS.primary)}
        >
          {locating ? <Loader2 size={13} className="motion-safe:animate-spin" /> : <LocateFixed size={13} />}
          {deviceCoords ? "Cihaz konumu alındı" : "Mevcut konumumu kullan (işletmedeysen)"}
        </button>
        <Field label="Adres / Tarif (isteğe bağlı)">
          <input value={address} onChange={(e) => setAddress(e.target.value.slice(0, 200))} placeholder="Örn: Moda Cad. No: 12, iskeleye 5 dk" style={fieldStyle} />
        </Field>

        <Field label="İşletme Açıklaması">
          <textarea
            value={description}
            onChange={(e) => setDescription(e.target.value.slice(0, 4000))}
            rows={5}
            placeholder="İşletmeni tanıt: ne iş yapıyorsunuz, çalışma ortamı, sağlanan olanaklar (yemek, servis, ekipman)…"
            style={{ ...fieldStyle, resize: "none", lineHeight: 1.6 }}
          />
        </Field>

        <div>
          <div style={fieldLabelStyle}>
            İşletme Fotoğrafları{" "}
            <span style={font(400, 11, COLORS.textLight)}>
              ({gallery.length}/{MAX_BUSINESS_GALLERY})
            </span>
          </div>
          <div className="flex gap-2 overflow-x-auto no-scrollbar">
            {gallery.map((url) => (
              <div key={url} className="relative w-[76px] h-[76px] rounded-2xl overflow-hidden border flex-shrink-0" style={{ borderColor: COLORS.border }}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={url} alt="" className="w-full h-full object-cover" />
                <RemoveButton
                  onClick={() => {
                    discardIfNew([url]);
                    setGallery((prev) => prev.filter((u) => u !== url));
                  }}
                />
              </div>
            ))}
            {gallery.length < MAX_BUSINESS_GALLERY && (
              <label
                className="w-[76px] h-[76px] rounded-2xl border-2 border-dashed flex items-center justify-center cursor-pointer flex-shrink-0"
                style={{ borderColor: COLORS.border, background: COLORS.bg }}
                aria-label="Fotoğraf ekle"
              >
                {uploading === "gallery" ? <Loader2 size={18} color={COLORS.primary} className="motion-safe:animate-spin" /> : <Plus size={18} color={COLORS.primary} />}
                <UploadInput multiple disabled={busy} onFiles={(f) => upload(f, "gallery")} />
              </label>
            )}
          </div>
          <div style={{ ...font(400, 10, COLORS.textLight), marginTop: 4, lineHeight: 1.5 }}>
            Bu fotoğraflar ilan detayında &quot;İşletmeden Görseller&quot; olarak işçilere gösterilir.
          </div>
        </div>
      </div>
    </BottomSheet>
  );
}
