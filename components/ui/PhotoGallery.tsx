import { useEffect, useRef, useState } from "react";
import type React from "react";
import { ChevronLeft, ChevronRight, X } from "lucide-react";

// Kapak alanı ve tam ekran galeri: aynı anda tek fotoğraf, kaydırma (dokunmatik), oklar ve nokta göstergesi.

const SWIPE_THRESHOLD = 40;

function useSwipe(onPrev: () => void, onNext: () => void) {
  const startX = useRef<number | null>(null);
  const moved = useRef(false);
  return {
    // Kaydırma sonrası tetiklenen tıklamayı (galeri açma) yutmak için.
    wasSwipe: () => moved.current,
    handlers: {
      onTouchStart: (e: React.TouchEvent) => {
        startX.current = e.touches[0].clientX;
        moved.current = false;
      },
      onTouchEnd: (e: React.TouchEvent) => {
        if (startX.current === null) return;
        const dx = e.changedTouches[0].clientX - startX.current;
        startX.current = null;
        if (Math.abs(dx) < SWIPE_THRESHOLD) return;
        moved.current = true;
        if (dx > 0) onPrev();
        else onNext();
      },
    },
  };
}

function Dots({ count, index, onSelect, light = true }: { count: number; index: number; onSelect: (i: number) => void; light?: boolean }) {
  if (count < 2) return null;
  return (
    <div className="flex items-center justify-center gap-1.5" role="tablist" aria-label="Fotoğraflar">
      {Array.from({ length: count }, (_, i) => {
        const active = i === index;
        return (
          <button
            key={i}
            type="button"
            role="tab"
            aria-selected={active}
            aria-label={`Fotoğraf ${i + 1} / ${count}`}
            onClick={(e) => {
              e.stopPropagation();
              onSelect(i);
            }}
            className="rounded-full cursor-pointer transition-all"
            style={{
              width: active ? 16 : 6,
              height: 6,
              background: active ? "#FFFFFF" : light ? "rgba(255,255,255,0.55)" : "rgba(255,255,255,0.35)",
              boxShadow: "0 0 2px rgba(0,0,0,0.35)",
            }}
          />
        );
      })}
    </div>
  );
}

function NavArrow({ dir, onClick, size = 30 }: { dir: "prev" | "next"; onClick: () => void; size?: number }) {
  const Icon = dir === "prev" ? ChevronLeft : ChevronRight;
  return (
    <button
      type="button"
      aria-label={dir === "prev" ? "Önceki fotoğraf" : "Sonraki fotoğraf"}
      onClick={(e) => {
        e.stopPropagation();
        onClick();
      }}
      className="absolute top-1/2 -translate-y-1/2 rounded-full flex items-center justify-center cursor-pointer"
      style={{ [dir === "prev" ? "left" : "right"]: 8, width: size, height: size, background: "rgba(15,23,42,0.45)", backdropFilter: "blur(4px)" }}
    >
      <Icon size={Math.round(size * 0.55)} color="#FFFFFF" />
    </button>
  );
}

// Kapak alanı: tek fotoğraf; birden fazlaysa noktalar, oklar ve kaydırma. Tıklayınca galeri açılır.
export function CoverCarousel({
  photos,
  alt,
  height = 150,
  onOpen,
}: {
  photos: string[];
  alt: string;
  height?: number;
  onOpen?: (index: number) => void;
}) {
  const [rawIndex, setIndex] = useState(0);
  const count = photos.length;
  // Fotoğraf listesi kısalırsa (düzenleme sonrası) dizin taşmasın.
  const index = count ? Math.min(rawIndex, count - 1) : 0;
  const go = (delta: number) => setIndex((i) => (count ? (Math.min(i, count - 1) + delta + count) % count : 0));
  const swipe = useSwipe(() => go(-1), () => go(1));

  return (
    <div
      className="relative w-full overflow-hidden select-none"
      style={{ height, background: "linear-gradient(135deg,#1E293B,#0F172A)" }}
      {...(count > 1 ? swipe.handlers : {})}
    >
      {count > 0 && (
        <button
          type="button"
          onClick={() => {
            if (swipe.wasSwipe()) return;
            onOpen?.(index);
          }}
          className="absolute inset-0 w-full h-full cursor-zoom-in"
          aria-label={count > 1 ? `Fotoğrafları büyüt (${index + 1} / ${count})` : "Fotoğrafı büyüt"}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img key={photos[index]} src={photos[index]} alt={alt} className="w-full h-full object-cover" draggable={false} />
        </button>
      )}
      {/* Alt kısımda noktaların okunması için hafif karartma */}
      {count > 1 && (
        <>
          <div className="absolute inset-x-0 bottom-0 h-12 pointer-events-none" style={{ background: "linear-gradient(180deg,transparent,rgba(15,23,42,0.45))" }} />
          <NavArrow dir="prev" onClick={() => go(-1)} size={28} />
          <NavArrow dir="next" onClick={() => go(1)} size={28} />
          <div className="absolute inset-x-0 bottom-2.5">
            <Dots count={count} index={index} onSelect={setIndex} />
          </div>
        </>
      )}
    </div>
  );
}

// Tam ekran galeri (lightbox): oklar, kaydırma, klavye (← → Esc) ve nokta göstergesi.
export function GalleryLightbox({
  photos,
  initialIndex = 0,
  onClose,
}: {
  photos: string[];
  initialIndex?: number;
  onClose: () => void;
}) {
  const count = photos.length;
  const [index, setIndex] = useState(() => Math.min(Math.max(0, initialIndex), Math.max(0, count - 1)));
  const go = (delta: number) => setIndex((i) => (count ? (i + delta + count) % count : 0));
  const swipe = useSwipe(() => go(-1), () => go(1));

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      else if (e.key === "ArrowLeft") setIndex((i) => (count ? (i - 1 + count) % count : 0));
      else if (e.key === "ArrowRight") setIndex((i) => (count ? (i + 1) % count : 0));
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [count, onClose]);

  if (count === 0) return null;

  return (
    <div
      className="absolute inset-0 flex flex-col"
      style={{ background: "rgba(0,0,0,0.92)", zIndex: 70 }}
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Fotoğraf galerisi"
    >
      <div className="flex items-center justify-between px-4" style={{ paddingTop: "calc(env(safe-area-inset-top, 0px) + 16px)" }}>
        <span style={{ fontFamily: "Poppins", fontWeight: 600, fontSize: 13, color: "#FFFFFF" }}>
          {count > 1 ? `${index + 1} / ${count}` : ""}
        </span>
        <button
          type="button"
          onClick={onClose}
          aria-label="Kapat"
          className="w-9 h-9 rounded-full flex items-center justify-center cursor-pointer"
          style={{ background: "rgba(255,255,255,0.15)" }}
        >
          <X size={18} color="#FFFFFF" />
        </button>
      </div>

      <div className="relative flex-1 min-h-0 flex items-center justify-center p-4" {...(count > 1 ? swipe.handlers : {})}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          key={photos[index]}
          src={photos[index]}
          alt={`Fotoğraf ${index + 1}`}
          className="max-w-full max-h-full rounded-2xl object-contain select-none"
          draggable={false}
          onClick={(e) => e.stopPropagation()}
        />
        {count > 1 && (
          <>
            <NavArrow dir="prev" onClick={() => go(-1)} size={38} />
            <NavArrow dir="next" onClick={() => go(1)} size={38} />
          </>
        )}
      </div>

      {count > 1 && (
        <div className="pb-4" onClick={(e) => e.stopPropagation()}>
          <div className="mb-3">
            <Dots count={count} index={index} onSelect={setIndex} light={false} />
          </div>
          <div className="flex gap-2 overflow-x-auto no-scrollbar px-4 justify-center" style={{ paddingBottom: "env(safe-area-inset-bottom, 0px)" }}>
            {photos.map((url, i) => (
              <button
                key={url}
                type="button"
                onClick={() => setIndex(i)}
                aria-label={`Fotoğraf ${i + 1}`}
                className="w-12 h-12 rounded-lg overflow-hidden flex-shrink-0 cursor-pointer"
                style={{ outline: i === index ? "2px solid #FFFFFF" : "none", opacity: i === index ? 1 : 0.55 }}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={url} alt="" className="w-full h-full object-cover" />
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
