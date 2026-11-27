import { FileWarning } from "lucide-react";
import { COLORS } from "@/lib/theme";
import { LEGAL_DRAFT_NOTICE, type LegalDoc } from "@/data/legal";

const text = { fontFamily: "Poppins", fontSize: 13, color: COLORS.secondary, lineHeight: 1.7 } as const;

// Taslak uyarısı: her yasal metnin en başında gösterilir.
export function LegalDraftNotice() {
  return (
    <div role="note" className="rounded-2xl border p-3.5 flex items-start gap-2.5" style={{ background: "rgba(249,115,22,0.08)", borderColor: COLORS.accent }}>
      <FileWarning size={16} color={COLORS.accent} className="flex-shrink-0 mt-0.5" />
      <div>
        <div style={{ fontFamily: "Poppins", fontWeight: 700, fontSize: 12, color: COLORS.accent }}>TASLAK METİN</div>
        <div style={{ ...text, fontSize: 12, marginTop: 2 }}>{LEGAL_DRAFT_NOTICE}</div>
      </div>
    </div>
  );
}

// Uygulama içi pencere ile web sayfalarının ortak içerik görünümü (istemci durumu yok).
export function LegalDocumentView({ doc, showTitle = true }: { doc: LegalDoc; showTitle?: boolean }) {
  return (
    <article>
      <LegalDraftNotice />
      {showTitle && <h1 style={{ fontFamily: "Poppins", fontWeight: 800, fontSize: 24, color: COLORS.secondary, marginTop: 20 }}>{doc.title}</h1>}
      <div style={{ fontFamily: "Poppins", fontSize: 11, color: COLORS.muted, marginTop: showTitle ? 4 : 16 }}>
        {doc.version} · Son güncelleme: {doc.updated}
      </div>
      <p style={{ ...text, marginTop: 12 }}>{doc.intro}</p>
      {doc.sections.map((s) => (
        <section key={s.heading} style={{ marginTop: 20 }}>
          <h2 style={{ fontFamily: "Poppins", fontWeight: 700, fontSize: 14, color: COLORS.secondary, marginBottom: 6 }}>{s.heading}</h2>
          {s.body?.map((b) => (
            <p key={b} style={{ ...text, marginBottom: 6 }}>
              {b}
            </p>
          ))}
          {s.list && (
            <ul className="list-disc pl-5">
              {s.list.map((item) => (
                <li key={item} style={{ ...text, marginBottom: 4 }}>
                  {item}
                </li>
              ))}
            </ul>
          )}
        </section>
      ))}
    </article>
  );
}
