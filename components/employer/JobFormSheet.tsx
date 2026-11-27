import type React from "react";
import { useRef, useState } from "react";
import { Building2, ImagePlus, Loader2, Lock, MapPin, Plus, X } from "lucide-react";
import type { Business, NewJob, ShowToast } from "@/types";
import { COLORS } from "@/lib/theme";
import { JobImageError, removeJobImages, uploadJobImage } from "@/lib/services/jobs";
import { CATEGORIES, DIFFICULTY_LEVELS } from "@/data/categories";
import { WORK_TYPES } from "@/data/jobs";
import { fieldLabelStyle, fieldStyle } from "@/components/settings/styles";
import { BottomSheet, PrimaryButton, font } from "@/components/employer/ui";

const MAX_GALLERY = 6;
const MAX_FILE_MB = 15;

function formatDateLabel(value: string): string {
  const date = new Date(`${value}T00:00:00`);
  const day = date.toLocaleDateString("tr-TR", { day: "numeric", month: "long", year: "numeric" });
  const weekday = date.toLocaleDateString("tr-TR", { weekday: "long" });
  return `${day}, ${weekday}`;
}

function todayIso(): string {
  const d = new Date();
  d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
  return d.toISOString().slice(0, 10);
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <div style={fieldLabelStyle}>{label}</div>
      {children}
    </label>
  );
}

function Thumb({ url, onRemove, large }: { url: string; onRemove: () => void; large?: boolean }) {
  return (
    <div className="relative rounded-2xl overflow-hidden border flex-shrink-0" style={{ borderColor: COLORS.border, width: large ? "100%" : 76, height: large ? 140 : 76 }}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={url} alt="" className="w-full h-full object-cover" />
      <button
        type="button"
        onClick={onRemove}
        aria-label="Görseli kaldır"
        className="absolute top-1.5 right-1.5 w-6 h-6 rounded-full flex items-center justify-center cursor-pointer"
        style={{ background: "rgba(15,23,42,0.7)" }}
      >
        <X size={12} color="#FFFFFF" />
      </button>
    </div>
  );
}

// İlan yalnızca işverenin tek işletmesi adına açılır: firma adı, sektör ve konum işletmeden gelir
// (veritabanı tetikleyicisi de istemcinin gönderdiği değerleri işletmeninkiyle değiştirir, bkz. 0012).
export function JobFormSheet({
  ownerId,
  business,
  onClose,
  onSubmit,
  showToast,
}: {
  ownerId: string;
  business: Business;
  onClose: () => void;
  onSubmit: (job: NewJob) => Promise<boolean>;
  showToast: ShowToast;
}) {
  const company = business.name;
  const category = business.category;
  const location = business.location;
  const categoryInfo = CATEGORIES.find((c) => c.key === category);
  const [title, setTitle] = useState("");
  const [pay, setPay] = useState("");
  const [workType, setWorkType] = useState(WORK_TYPES[1]);
  const [date, setDate] = useState(todayIso());
  const [startTime, setStartTime] = useState("09:00");
  const [endTime, setEndTime] = useState("18:00");
  const [difficulty, setDifficulty] = useState("Orta");
  const [description, setDescription] = useState("");
  const [cover, setCover] = useState<string | null>(null);
  const [gallery, setGallery] = useState<string[]>([]);
  const [uploading, setUploading] = useState<"cover" | "gallery" | null>(null);
  const [submitting, setSubmitting] = useState(false);
  // Form kaydedilmeden kapanırsa yüklenen görseller silinir.
  const uploaded = useRef<string[]>([]);
  const submitted = useRef(false);

  const errorIcon = <X size={14} color="#FFFFFF" />;

  const upload = async (files: File[], target: "cover" | "gallery") => {
    const valid = files.filter((f) => f.type.startsWith("image/") && f.size <= MAX_FILE_MB * 1024 * 1024);
    if (valid.length < files.length) showToast(`Yalnızca ${MAX_FILE_MB} MB altındaki görseller yüklenebilir`, errorIcon);
    if (valid.length === 0) return;
    setUploading(target);
    try {
      if (target === "cover") {
        const url = await uploadJobImage(ownerId, valid[0]);
        uploaded.current.push(url);
        if (cover) discard([cover]);
        setCover(url);
      } else {
        const room = MAX_GALLERY - gallery.length;
        const urls: string[] = [];
        for (const file of valid.slice(0, room)) {
          const url = await uploadJobImage(ownerId, file);
          uploaded.current.push(url);
          urls.push(url);
        }
        setGallery((prev) => [...prev, ...urls].slice(0, MAX_GALLERY));
        if (valid.length > room) showToast(`En fazla ${MAX_GALLERY} ek görsel eklenebilir`, errorIcon);
      }
    } catch (err) {
      showToast(err instanceof JobImageError ? err.message : "Görsel yüklenemedi, tekrar deneyin", errorIcon);
    } finally {
      setUploading(null);
    }
  };

  const discard = (urls: string[]) => {
    uploaded.current = uploaded.current.filter((u) => !urls.includes(u));
    removeJobImages(urls).catch(() => {
      // En iyi çaba; kalan dosya ilanı etkilemez.
    });
  };

  const close = () => {
    if (!submitted.current && uploaded.current.length > 0) discard([...uploaded.current]);
    onClose();
  };

  const submit = async () => {
    if (submitting || uploading) return;
    const payNumber = parseInt(pay.replace(/\D/g, ""), 10);
    if (!title.trim()) {
      showToast("İlan başlığı zorunludur", errorIcon);
      return;
    }
    if (!payNumber) {
      showToast("Günlük ücret girin", errorIcon);
      return;
    }
    if (!date) {
      showToast("Çalışma tarihini seçin", errorIcon);
      return;
    }
    setSubmitting(true);
    const ok = await onSubmit({
      title: title.trim().slice(0, 120),
      company: company.trim().slice(0, 120),
      location: location.trim().slice(0, 120),
      pay: `${payNumber.toLocaleString("tr-TR")} ₺ / Günlük`,
      rating: 5,
      reviews: 0,
      category,
      workType,
      distanceKm: 0,
      hours: `${startTime} - ${endTime}`,
      date: formatDateLabel(date),
      difficulty,
      description: description.trim().slice(0, 4000) || `${company.trim()} bünyesinde görev alacak çalışma arkadaşı arıyoruz.`,
      // Kapak seçilmezse işletmenin kapak fotoğrafı kullanılır.
      coverImageUrl: cover ?? business.coverUrl,
      galleryUrls: gallery,
    });
    setSubmitting(false);
    if (ok) {
      submitted.current = true;
      onClose();
    }
  };

  return (
    <BottomSheet
      title="Yeni İlan Aç"
      subtitle="İlan yayına alındığında işçilerin akışında görünür."
      onClose={close}
      footer={
        <PrimaryButton onClick={submit} disabled={submitting || uploading !== null} tone="success">
          {submitting ? <Loader2 size={16} className="motion-safe:animate-spin" /> : <Plus size={16} />}
          {submitting ? "Yayınlanıyor…" : "İlanı Yayına Al"}
        </PrimaryButton>
      }
    >
      <div className="flex flex-col gap-3.5 pb-2">
        {/* İlanın açılacağı işletme (değiştirilemez) */}
        <div className="rounded-2xl border p-3 flex items-center gap-3" style={{ background: COLORS.bg, borderColor: COLORS.border }}>
          <div
            className="w-11 h-11 rounded-xl overflow-hidden flex items-center justify-center flex-shrink-0"
            style={{ background: business.logoUrl ? COLORS.white : "linear-gradient(135deg,#2563EB,#0F172A)" }}
          >
            {business.logoUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={business.logoUrl} alt="" className="w-full h-full object-cover" />
            ) : (
              <Building2 size={18} color="#FFFFFF" />
            )}
          </div>
          <div className="flex-1 min-w-0">
            <div className="truncate" style={font(600, 13)}>
              {company}
            </div>
            <div className="flex items-center gap-1 truncate" style={font(400, 11, COLORS.muted)}>
              {categoryInfo?.label ?? category} · <MapPin size={10} /> {location}
            </div>
          </div>
          <Lock size={14} color={COLORS.textLight} aria-label="İşletme bilgileri profilinden gelir" />
        </div>
        <div style={{ ...font(400, 10, COLORS.textLight), lineHeight: 1.5, marginTop: -8 }}>
          İlan bu işletme adına, bu sektör ve konumla yayınlanır. Değiştirmek için Profil sekmesinden işletmeni düzenle.
        </div>

        {/* Kapak fotoğrafı */}
        <div>
          <div style={fieldLabelStyle}>
            Kapak Fotoğrafı{" "}
            {!cover && business.coverUrl && <span style={font(400, 11, COLORS.textLight)}>(seçilmezse işletme kapağı kullanılır)</span>}
          </div>
          {cover ? (
            <Thumb
              url={cover}
              large
              onRemove={() => {
                discard([cover]);
                setCover(null);
              }}
            />
          ) : (
            <label
              className="w-full h-32 rounded-2xl border-2 border-dashed flex flex-col items-center justify-center gap-1.5 cursor-pointer"
              style={{ borderColor: COLORS.border, background: COLORS.bg }}
            >
              {uploading === "cover" ? <Loader2 size={22} color={COLORS.primary} className="motion-safe:animate-spin" /> : <ImagePlus size={22} color={COLORS.primary} />}
              <span style={font(600, 12, COLORS.primary)}>{uploading === "cover" ? "Yükleniyor…" : "Kapak fotoğrafı ekle"}</span>
              <span style={font(400, 10, COLORS.textLight)}>JPG, PNG veya WEBP</span>
              <input
                type="file"
                accept="image/*"
                className="sr-only"
                disabled={uploading !== null}
                onChange={(e) => {
                  const files = Array.from(e.target.files ?? []);
                  e.target.value = "";
                  upload(files, "cover");
                }}
              />
            </label>
          )}
        </div>

        {/* Ek görseller */}
        <div>
          <div style={fieldLabelStyle}>
            Ek Görseller{" "}
            <span style={font(400, 11, COLORS.textLight)}>
              ({gallery.length}/{MAX_GALLERY})
            </span>
          </div>
          <div className="flex gap-2 overflow-x-auto no-scrollbar">
            {gallery.map((url) => (
              <Thumb
                key={url}
                url={url}
                onRemove={() => {
                  discard([url]);
                  setGallery((prev) => prev.filter((u) => u !== url));
                }}
              />
            ))}
            {gallery.length < MAX_GALLERY && (
              <label
                className="w-[76px] h-[76px] rounded-2xl border-2 border-dashed flex items-center justify-center cursor-pointer flex-shrink-0"
                style={{ borderColor: COLORS.border, background: COLORS.bg }}
                aria-label="Ek görsel ekle"
              >
                {uploading === "gallery" ? <Loader2 size={18} color={COLORS.primary} className="motion-safe:animate-spin" /> : <Plus size={18} color={COLORS.primary} />}
                <input
                  type="file"
                  accept="image/*"
                  multiple
                  className="sr-only"
                  disabled={uploading !== null}
                  onChange={(e) => {
                    const files = Array.from(e.target.files ?? []);
                    e.target.value = "";
                    upload(files, "gallery");
                  }}
                />
              </label>
            )}
          </div>
        </div>

        <Field label="İlan Başlığı">
          <input value={title} onChange={(e) => setTitle(e.target.value)} maxLength={120} placeholder="Örn: Hafta Sonu Garson" style={fieldStyle} />
        </Field>
        <div className="grid grid-cols-2 gap-2.5">
          <Field label="Çalışma Türü">
            <select value={workType} onChange={(e) => setWorkType(e.target.value)} style={fieldStyle}>
              {WORK_TYPES.map((w) => (
                <option key={w} value={w}>
                  {w}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Günlük Ücret (₺)">
            <input value={pay} onChange={(e) => setPay(e.target.value)} inputMode="numeric" placeholder="1.000" style={fieldStyle} />
          </Field>
        </div>

        <Field label="Çalışma Tarihi">
          <input type="date" value={date} min={todayIso()} onChange={(e) => setDate(e.target.value)} style={fieldStyle} />
        </Field>
        <div className="grid grid-cols-2 gap-2.5">
          <Field label="Başlangıç Saati">
            <input type="time" value={startTime} onChange={(e) => setStartTime(e.target.value)} style={fieldStyle} />
          </Field>
          <Field label="Bitiş Saati">
            <input type="time" value={endTime} onChange={(e) => setEndTime(e.target.value)} style={fieldStyle} />
          </Field>
        </div>

        <Field label="Zorluk">
          <select value={difficulty} onChange={(e) => setDifficulty(e.target.value)} style={fieldStyle}>
            {DIFFICULTY_LEVELS.map((d) => (
              <option key={d} value={d}>
                {d}
              </option>
            ))}
          </select>
        </Field>

        <Field label="Açıklama">
          <textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            rows={4}
            maxLength={4000}
            placeholder="İşin içeriği, beklentiler ve sağlanan olanaklar…"
            style={{ ...fieldStyle, resize: "none" }}
          />
        </Field>
      </div>
    </BottomSheet>
  );
}
