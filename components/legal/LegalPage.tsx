import Link from "next/link";
import { COLORS, FONT_IMPORT } from "@/lib/theme";
import { LEGAL_DOCS, LEGAL_DOC_ORDER, type LegalDocKey } from "@/data/legal";
import { LegalDocumentView } from "@/components/legal/LegalDocumentView";

// Herkese açık web rotalarının kabuğu (mağaza formlarındaki gizlilik/koşul URL'leri).
export function LegalPage({ docKey }: { docKey: LegalDocKey }) {
  return (
    <main className="w-full flex-1" style={{ background: COLORS.bg }}>
      <style>{FONT_IMPORT}</style>
      <div className="max-w-2xl mx-auto px-5 py-10">
        <div style={{ fontFamily: "Poppins", fontWeight: 600, fontSize: 12, color: COLORS.primary, letterSpacing: 0.4, marginBottom: 16 }}>İşimHazır</div>
        <LegalDocumentView doc={LEGAL_DOCS[docKey]} />
        <LegalFooter current={docKey} />
      </div>
    </main>
  );
}

export function LegalFooter({ current }: { current: LegalDocKey | "delete" }) {
  const links = [...LEGAL_DOC_ORDER.map((k) => ({ key: k, href: LEGAL_DOCS[k].path, label: LEGAL_DOCS[k].title })), { key: "delete", href: "/hesap-silme", label: "Hesap Silme" }];
  return (
    <nav aria-label="Yasal metinler" className="mt-10 pt-5 border-t flex flex-wrap gap-x-5 gap-y-2" style={{ borderColor: COLORS.border }}>
      {links
        .filter((l) => l.key !== current)
        .map((l) => (
          <Link key={l.key} href={l.href} style={{ fontFamily: "Poppins", fontWeight: 600, fontSize: 12, color: COLORS.primary }}>
            {l.label}
          </Link>
        ))}
    </nav>
  );
}
