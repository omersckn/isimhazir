import type { ToastState } from "@/types";
import { COLORS } from "@/lib/theme";

export function Toast({ toast }: { toast: ToastState }) {
  if (!toast) return null;
  return (
    <div className="absolute left-0 right-0 flex justify-center px-6" style={{ top: "calc(env(safe-area-inset-top, 0px) + 16px)", zIndex: 100, pointerEvents: "none" }}>
      <div className="flex items-center gap-2 px-4 py-2.5 rounded-full" style={{ background: COLORS.secondary, boxShadow: "0 8px 20px rgba(0,0,0,0.35)" }}>
        {toast.icon}
        <span style={{ fontFamily: "Poppins", fontWeight: 600, fontSize: 12, color: COLORS.bg }}>{toast.message}</span>
      </div>
    </div>
  );
}
