import type { Metadata } from "next";
import { LEGAL_DOCS } from "@/data/legal";
import { LegalPage } from "@/components/legal/LegalPage";

export const metadata: Metadata = {
  title: `${LEGAL_DOCS.privacy.title} | İşimHazır`,
  description: "İşimHazır gizlilik politikası (taslak).",
};

export default function Page() {
  return <LegalPage docKey="privacy" />;
}
