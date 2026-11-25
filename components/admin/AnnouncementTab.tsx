import { Send } from "lucide-react";
import type { UserRecord } from "@/types";
import { COLORS } from "@/lib/theme";

export function AnnouncementTab({
  allUsers,
  annTarget,
  setAnnTarget,
  annTitle,
  setAnnTitle,
  annDesc,
  setAnnDesc,
  handlePublishAnnouncement,
}: {
  allUsers: UserRecord[];
  annTarget: string;
  setAnnTarget: (value: string) => void;
  annTitle: string;
  setAnnTitle: (value: string) => void;
  annDesc: string;
  setAnnDesc: (value: string) => void;
  handlePublishAnnouncement: () => void;
}) {
  return (
    <div className="flex flex-col gap-3">
      <div className="p-3.5 rounded-2xl border flex flex-col gap-3" style={{ background: COLORS.bg, borderColor: COLORS.border }}>
        <div style={{ fontFamily: "Poppins", fontWeight: 700, fontSize: 13, color: COLORS.secondary }}>
          Gerçek Bildirim / Sistem Duyurusu Gönder
        </div>
        <div style={{ fontFamily: "Poppins", fontSize: 11, color: COLORS.muted, lineHeight: 1.4 }}>
          Buradan gönderdiğiniz mesajlar kullanıcıların <strong>Bildirimler</strong> sekmesine anında düşer ve zil ikonunda kırmızı bildirim sayacını artırır.
        </div>
    
        <div>
          <div style={{ fontFamily: "Poppins", fontWeight: 600, fontSize: 11, color: COLORS.secondary, marginBottom: 4 }}>Hedef Kitle</div>
          <select
            value={annTarget}
            onChange={(e) => setAnnTarget(e.target.value)}
            style={{
              width: "100%",
              fontFamily: "Poppins",
              fontSize: 12,
              color: COLORS.secondary,
              background: COLORS.white,
              border: `1px solid ${COLORS.border}`,
              borderRadius: 10,
              padding: "9px 12px",
              outline: "none",
            }}
          >
            <option value="all">Tüm Kullanıcılar (Genel Sistem Duyurusu)</option>
            {allUsers.map((u) => (
              <option key={u.email} value={u.email.toLowerCase()}>
                Sadece: {u.name} ({u.email})
              </option>
            ))}
          </select>
        </div>
    
        <div>
          <div style={{ fontFamily: "Poppins", fontWeight: 600, fontSize: 11, color: COLORS.secondary, marginBottom: 4 }}>Bildirim Başlığı</div>
          <input
            value={annTitle}
            onChange={(e) => setAnnTitle(e.target.value)}
            placeholder="Örn: Sistem Duyurusu / Tebrikler!"
            style={{
              width: "100%",
              fontFamily: "Poppins",
              fontSize: 12,
              color: COLORS.secondary,
              background: COLORS.white,
              border: `1px solid ${COLORS.border}`,
              borderRadius: 10,
              padding: "9px 12px",
              outline: "none",
            }}
          />
        </div>
    
        <div>
          <div style={{ fontFamily: "Poppins", fontWeight: 600, fontSize: 11, color: COLORS.secondary, marginBottom: 4 }}>Mesaj İçeriği</div>
          <textarea
            value={annDesc}
            onChange={(e) => setAnnDesc(e.target.value)}
            rows={3}
            placeholder="Duyuru veya bildirim metnini yazın..."
            style={{
              width: "100%",
              fontFamily: "Poppins",
              fontSize: 12,
              color: COLORS.secondary,
              background: COLORS.white,
              border: `1px solid ${COLORS.border}`,
              borderRadius: 10,
              padding: "9px 12px",
              outline: "none",
              resize: "none",
            }}
          />
        </div>
    
        <button
          onClick={handlePublishAnnouncement}
          className="w-full py-3 rounded-xl flex items-center justify-center gap-2 cursor-pointer"
          style={{ background: COLORS.primary, color: "#FFFFFF", fontFamily: "Poppins", fontWeight: 600, fontSize: 13 }}
        >
          <Send size={15} /> Bildirimi Şimdi Yayınla
        </button>
      </div>
    </div>
  );
}
