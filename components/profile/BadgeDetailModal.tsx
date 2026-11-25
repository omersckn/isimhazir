import React from "react";
import { Lock, X } from "lucide-react";
import type { BadgeView } from "@/types";
import { COLORS } from "@/lib/theme";

export function BadgeDetailModal({
  selectedBadge,
  setSelectedBadge,
}: {
  selectedBadge: BadgeView;
  setSelectedBadge: (badge: BadgeView | null) => void;
}) {
  return (
    <div className="absolute inset-0 flex items-center justify-center px-6" style={{ background: "rgba(0,0,0,0.65)", zIndex: 80 }} onClick={() => setSelectedBadge(null)}>
      <div
        className="w-full max-w-sm rounded-3xl p-6 border text-center relative"
        style={{ background: COLORS.white, borderColor: COLORS.border, boxShadow: "0 20px 40px rgba(0,0,0,0.3)" }}
        onClick={(e) => e.stopPropagation()}
      >
        <button onClick={() => setSelectedBadge(null)} className="absolute top-4 right-4 w-7 h-7 rounded-full flex items-center justify-center cursor-pointer" style={{ background: COLORS.bg }}>
          <X size={14} color={COLORS.secondary} />
        </button>
    
        <div
          className="w-20 h-20 rounded-3xl mx-auto flex items-center justify-center mb-4 relative"
          style={{ background: selectedBadge.unlocked ? selectedBadge.gradient : COLORS.border, boxShadow: "0 8px 20px rgba(0,0,0,0.15)" }}
        >
          {React.createElement(selectedBadge.icon, { size: 36, color: "#FFFFFF", strokeWidth: 2 })}
          {!selectedBadge.unlocked && (
            <span className="absolute -top-1 -right-1 w-6 h-6 rounded-full flex items-center justify-center" style={{ background: COLORS.secondary }}>
              <Lock size={12} color={COLORS.bg} />
            </span>
          )}
        </div>
    
        <div style={{ fontFamily: "Poppins", fontWeight: 700, fontSize: 18, color: COLORS.secondary }}>{selectedBadge.title}</div>
        <div
          className="inline-block px-3 py-1 rounded-full my-2"
          style={{ background: selectedBadge.unlocked ? "rgba(16,185,129,0.15)" : "rgba(239,68,68,0.15)", color: selectedBadge.unlocked ? COLORS.success : "#EF4444", fontFamily: "Poppins", fontWeight: 600, fontSize: 11 }}
        >
          {selectedBadge.unlocked ? "✓ Kazanıldı (Aktif)" : "🔒 Kilitli Rozet"}
        </div>
        <div style={{ fontFamily: "Poppins", fontWeight: 400, fontSize: 13, color: COLORS.muted, lineHeight: 1.6, marginTop: 4 }}>
          {selectedBadge.desc}
        </div>
      </div>
    </div>
  );
}
