import { COLORS } from "@/lib/theme";

export function ToggleSwitch({ checked, onChange }: { checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <button
      onClick={() => onChange(!checked)}
      className="relative flex-shrink-0 cursor-pointer"
      style={{ width: 44, height: 26, borderRadius: 999, background: checked ? COLORS.primary : COLORS.border, transition: "background 0.2s ease" }}
    >
      <span
        className="absolute rounded-full"
        style={{ width: 20, height: 20, top: 3, left: checked ? 21 : 3, background: "#FFFFFF", boxShadow: "0 1px 3px rgba(0,0,0,0.25)", transition: "left 0.2s ease" }}
      />
    </button>
  );
}
