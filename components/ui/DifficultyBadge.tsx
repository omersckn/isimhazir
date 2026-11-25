import { COLORS } from "@/lib/theme";

const DIFFICULTY_STYLES: Record<string, { bg: string; color: string }> = {
  "Kolay": { bg: "rgba(16,185,129,0.15)", color: COLORS.success },
  "Orta": { bg: "rgba(249,115,22,0.15)", color: COLORS.accent },
  "Zor / Fiziksel Güç Gerektirir": { bg: "rgba(239,68,68,0.15)", color: "#EF4444" },
};

export function DifficultyBadge({ level }: { level: string }) {
  const s = DIFFICULTY_STYLES[level] || DIFFICULTY_STYLES["Orta"];
  return (
    <span
      className="px-2 py-1 rounded-full flex-shrink-0"
      style={{ background: s.bg, color: s.color, fontFamily: "Poppins", fontWeight: 600, fontSize: 10 }}
    >
      {level}
    </span>
  );
}
