import { useEffect, useRef, useState } from "react";
import { ArrowLeft } from "lucide-react";
import { COLORS } from "@/lib/theme";
import { LEGAL_DOCS, LEGAL_DOC_ORDER, type LegalDocKey } from "@/data/legal";
import { StatusBar } from "@/components/ui/StatusBar";
import { LegalDocumentView } from "@/components/legal/LegalDocumentView";

// Uygulama içi yasal metinler: tam ekran katman. Sayfa değişmediği için kayıt formundaki bilgiler kaybolmaz.
export function LegalSheet({ initial = "terms", onClose }: { initial?: LegalDocKey; onClose: () => void }) {
  const [active, setActive] = useState<LegalDocKey>(initial);
  const scrollRef = useRef<HTMLDivElement>(null);
  const doc = LEGAL_DOCS[active];

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: 0 });
  }, [active]);

  return (
    <div role="dialog" aria-modal="true" aria-label={doc.title} className="absolute inset-0 flex flex-col" style={{ background: COLORS.bg, zIndex: 70 }}>
      <StatusBar />
      <div className="px-4 pt-1 flex items-center gap-3 md:px-24">
        <button onClick={onClose} aria-label="Kapat" className="w-9 h-9 rounded-full flex items-center justify-center flex-shrink-0 cursor-pointer border" style={{ background: COLORS.white, borderColor: COLORS.border }}>
          <ArrowLeft size={18} color={COLORS.secondary} />
        </button>
        <div style={{ fontFamily: "Poppins", fontWeight: 600, fontSize: 15, color: COLORS.secondary }}>{doc.title}</div>
      </div>

      <div className="px-4 mt-3 md:px-24">
        <div role="tablist" className="flex rounded-xl p-1 border" style={{ background: COLORS.white, borderColor: COLORS.border }}>
          {LEGAL_DOC_ORDER.map((key) => (
            <button
              key={key}
              role="tab"
              aria-selected={active === key}
              onClick={() => setActive(key)}
              className="flex-1 py-2 rounded-lg cursor-pointer"
              style={{
                background: active === key ? COLORS.bg : "transparent",
                fontFamily: "Poppins",
                fontWeight: 600,
                fontSize: 12,
                color: active === key ? COLORS.primary : COLORS.textLight,
              }}
            >
              {LEGAL_DOCS[key].shortTitle}
            </button>
          ))}
        </div>
      </div>

      <div ref={scrollRef} className="flex-1 overflow-y-auto px-5 pt-4 md:px-24" style={{ paddingBottom: "calc(2rem + env(safe-area-inset-bottom, 0px))" }}>
        <LegalDocumentView doc={doc} showTitle={false} />
      </div>
    </div>
  );
}
