import { useState } from "react";
import { Globe } from "lucide-react";
import { COLORS } from "@/lib/theme";
import { SubScreenHeader } from "@/components/settings/SubScreenHeader";
import { StatusBar } from "@/components/ui/StatusBar";
import { ToggleSwitch } from "@/components/ui/ToggleSwitch";

export function LanguageNotificationScreen({ onBack }: { onBack: () => void }) {
  const [notifJobs, setNotifJobs] = useState(true);
  const [notifMessages, setNotifMessages] = useState(true);
  const [notifStatus, setNotifStatus] = useState(false);

  const rows = [
    { key: "jobs", label: "Yeni iş ilanları", value: notifJobs, set: setNotifJobs },
    { key: "messages", label: "Mesaj bildirimleri", value: notifMessages, set: setNotifMessages },
    { key: "status", label: "Başvuru durumu güncellemeleri", value: notifStatus, set: setNotifStatus },
  ];

  return (
    <div className="w-full h-full flex flex-col md:px-24" style={{ background: COLORS.bg }}>
      <StatusBar />
      <SubScreenHeader title="Dil & Bildirim Ayarları" onBack={onBack} />

      <div className="flex-1 overflow-y-auto px-6 mt-5 pb-10">
        <div style={{ fontFamily: "Poppins", fontWeight: 600, fontSize: 11, color: COLORS.textLight, marginBottom: 8 }}>DİL</div>
        <div className="rounded-2xl p-4 flex items-center justify-between mb-6 border" style={{ background: COLORS.white, borderColor: COLORS.border }}>
          <div className="flex items-center gap-3">
            <Globe size={18} color={COLORS.primary} />
            <span style={{ fontFamily: "Poppins", fontWeight: 500, fontSize: 13, color: COLORS.secondary }}>Uygulama Dili</span>
          </div>
          <span style={{ fontFamily: "Poppins", fontWeight: 600, fontSize: 13, color: COLORS.textLight }}>Türkçe</span>
        </div>

        <div style={{ fontFamily: "Poppins", fontWeight: 600, fontSize: 11, color: COLORS.textLight, marginBottom: 8 }}>BİLDİRİMLER</div>
        <div className="rounded-2xl overflow-hidden border" style={{ background: COLORS.white, borderColor: COLORS.border }}>
          {rows.map((r, i) => (
            <div key={r.key} className="flex items-center justify-between px-4 py-3.5" style={{ borderBottom: i < rows.length - 1 ? `1px solid ${COLORS.border}` : "none" }}>
              <span style={{ fontFamily: "Poppins", fontWeight: 500, fontSize: 13, color: COLORS.secondary }}>{r.label}</span>
              <ToggleSwitch checked={r.value} onChange={r.set} />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
