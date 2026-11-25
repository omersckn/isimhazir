import { COLORS } from "@/lib/theme";

export function StatusBar({ dark }: { dark?: boolean }) {
  return (
    <div
      className="flex items-center justify-between px-6 pt-3 pb-1 text-[13px] font-semibold"
      style={{ color: dark ? "#FFFFFF" : COLORS.secondary, fontFamily: "Poppins" }}
    >
      <span>9:41</span>
      <div className="flex items-center gap-1">
        <span>●●●</span>
        <span>📶</span>
        <span>🔋</span>
      </div>
    </div>
  );
}
