import type { Metadata } from "next";
import { LEGAL_DOCS } from "@/data/legal";
import { LegalPage } from "@/components/legal/LegalPage";

export const metadata: Metadata = {
  title: `${LEGAL_DOCS.kvkk.title} | İşimHazır`,
  description: "İşimHazır KVKK aydınlatma metni (taslak).",
};

export default function Page() {
  return <LegalPage docKey="kvkk" />;
}
