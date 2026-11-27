import { useState } from "react";
import { Loader2, Star, X } from "lucide-react";
import { COLORS } from "@/lib/theme";

// İşçi işvereni, işveren işçiyi puanlar. Değerlendirme kalıcıdır (0012); tekrar açılırsa düzenlenir.
export function RatingModal({
  job,
  title,
  subtitle,
  initial,
  onClose,
  onSubmit,
}: {
  job?: { company?: string };
  title?: string;
  subtitle?: string;
  initial?: { rating: number; review: string };
  onClose: () => void;
  // Kayıt başarılıysa pencereyi üst bileşen kapatır.
  onSubmit: (stars: number, review: string) => void | Promise<unknown>;
}) {
  const [stars, setStars] = useState(initial?.rating ?? 0);
  const [hoverStars, setHoverStars] = useState(0);
  const [review, setReview] = useState(initial?.review ?? "");
  const [sending, setSending] = useState(false);
  const displayStars = hoverStars || stars;

  return (
    <div className="absolute inset-0 flex items-center justify-center px-6" style={{ background: "rgba(0,0,0,0.6)", zIndex: 50 }}>
      <div className="w-full max-w-sm max-h-[90%] overflow-y-auto rounded-2xl p-5 border" style={{ background: COLORS.white, borderColor: COLORS.border }}>
        <div className="flex items-start justify-between mb-1">
          <div style={{ fontFamily: "Poppins", fontWeight: 700, fontSize: 15, color: COLORS.secondary, maxWidth: 230 }}>
            {title ?? `${job?.company ?? "İşvereni"} değerlendirin`}
            {subtitle && <div style={{ fontWeight: 400, fontSize: 11, color: COLORS.muted, marginTop: 2 }}>{subtitle}</div>}
          </div>
          <button onClick={onClose} className="w-7 h-7 rounded-full flex items-center justify-center flex-shrink-0 cursor-pointer" style={{ background: COLORS.bg }}>
            <X size={14} color={COLORS.secondary} />
          </button>
        </div>

        <div className="flex items-center justify-center gap-2 my-4" onMouseLeave={() => setHoverStars(0)}>
          {[1, 2, 3, 4, 5].map((n) => (
            <button key={n} onClick={() => setStars(n)} onMouseEnter={() => setHoverStars(n)} className="cursor-pointer">
              <Star size={30} color={COLORS.accent} fill={n <= displayStars ? COLORS.accent : "none"} strokeWidth={1.6} />
            </button>
          ))}
        </div>

        <div style={{ fontFamily: "Poppins", fontWeight: 600, fontSize: 12, color: COLORS.secondary, marginBottom: 6 }}>Yorumunuz</div>
        <textarea
          value={review}
          onChange={(e) => setReview(e.target.value.slice(0, 1000))}
          rows={3}
          placeholder="Deneyiminizi paylaşın..."
          style={{
            width: "100%",
            fontFamily: "Poppins",
            fontSize: 13,
            color: COLORS.secondary,
            background: COLORS.bg,
            border: `1px solid ${COLORS.border}`,
            borderRadius: 12,
            padding: "11px 14px",
            outline: "none",
            resize: "none",
          }}
        />

        <div style={{ fontFamily: "Poppins", fontSize: 10, color: COLORS.textLight, marginTop: 6, lineHeight: 1.5 }}>
          Puanın ve yorumun karşı tarafın profilinde herkese açık görünür.
        </div>

        <button
          onClick={async () => {
            if (stars === 0 || sending) return;
            setSending(true);
            try {
              await onSubmit(stars, review);
            } finally {
              setSending(false);
            }
          }}
          disabled={stars === 0 || sending}
          className="w-full py-3 rounded-xl mt-4 cursor-pointer flex items-center justify-center gap-2"
          style={{ background: stars > 0 ? COLORS.primary : COLORS.border, color: "#FFFFFF", fontFamily: "Poppins", fontWeight: 600, fontSize: 14 }}
        >
          {sending && <Loader2 size={15} className="motion-safe:animate-spin" />}
          {initial ? "Güncelle" : "Gönder"}
        </button>
      </div>
    </div>
  );
}
