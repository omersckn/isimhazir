import { COLORS } from "@/lib/theme";

export function StatusBadge({ status }: { status: string }) {
  const map: Record<string, { bg: string; color: string }> = {
    "İnceleniyor": { bg: "rgba(245,158,11,0.18)", color: "#B45309" },
    "Görüşmeye Çağrıldı": { bg: "rgba(37,99,235,0.15)", color: COLORS.primary },
    "Kabul Edildi": { bg: "rgba(16,185,129,0.15)", color: COLORS.success },
    "Reddedildi": { bg: "rgba(239,68,68,0.12)", color: "#EF4444" },
    "Tamamlandı": { bg: "rgba(148,163,184,0.18)", color: COLORS.muted },
  };
  const s = map[status] || map["İnceleniyor"];
  return (
    <span className="px-2.5 py-1 rounded-full flex-shrink-0" style={{ background: s.bg, color: s.color, fontFamily: "Poppins", fontWeight: 600, fontSize: 10 }}>
      {status}
    </span>
  );
}
