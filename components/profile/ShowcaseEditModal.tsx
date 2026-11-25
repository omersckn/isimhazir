import { Lock, CheckCircle2, X } from "lucide-react";
import type { BadgeView } from "@/types";
import { COLORS } from "@/lib/theme";

export function ShowcaseEditModal({
  badgesView,
  tempShowcase,
  toggleTempBadge,
  saveShowcase,
  setIsEditingShowcase,
  setSelectedBadge,
}: {
  badgesView: BadgeView[];
  tempShowcase: number[];
  toggleTempBadge: (id: number) => void;
  saveShowcase: () => void;
  setIsEditingShowcase: (open: boolean) => void;
  setSelectedBadge: (badge: BadgeView) => void;
}) {
  return (
    <div className="absolute inset-0 flex flex-col justify-end" style={{ background: "rgba(0,0,0,0.6)", zIndex: 70 }} onClick={() => setIsEditingShowcase(false)}>
      <div
        className="max-w-md w-full mx-auto rounded-t-3xl px-5 pt-4 pb-8 border-t flex flex-col"
        style={{ paddingBottom: "calc(2rem + env(safe-area-inset-bottom, 0px))", background: COLORS.white, borderColor: COLORS.border, height: "85%" }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="w-10 h-1.5 rounded-full mx-auto mb-4 flex-shrink-0" style={{ background: COLORS.border }} />
        <div className="flex items-center justify-between mb-2 flex-shrink-0">
          <span style={{ fontFamily: "Poppins", fontWeight: 700, fontSize: 16, color: COLORS.secondary }}>Vitrini Düzenle</span>
          <button onClick={() => setIsEditingShowcase(false)} className="w-7 h-7 rounded-full flex items-center justify-center cursor-pointer" style={{ background: COLORS.bg }}>
            <X size={14} color={COLORS.secondary} />
          </button>
        </div>
        <div className="mb-4 flex-shrink-0" style={{ fontFamily: "Poppins", fontSize: 12, color: COLORS.muted }}>
          Profilinde öne çıkarmak istediğin en fazla 5 kazanılmış rozeti seç. <strong style={{ color: COLORS.primary }}>({tempShowcase.length}/5)</strong>
        </div>
    
        <div className="flex-1 overflow-y-auto no-scrollbar grid grid-cols-3 gap-3 pb-4">
          {badgesView.map((badge) => {
            const Icon = badge.icon;
            const isSelected = tempShowcase.includes(badge.id);
            const isDisabled = badge.unlocked && !isSelected && tempShowcase.length >= 5;
            return (
              <button
                key={badge.id}
                onClick={() => (badge.unlocked ? toggleTempBadge(badge.id) : setSelectedBadge(badge))}
                disabled={isDisabled}
                className="p-3 rounded-2xl flex flex-col items-center gap-2 border text-center cursor-pointer transition relative"
                style={{
                  background: isSelected ? "rgba(37,99,235,0.06)" : COLORS.bg,
                  borderColor: isSelected ? COLORS.primary : COLORS.border,
                  opacity: isDisabled ? 0.4 : 1,
                }}
              >
                {isSelected && (
                  <div className="absolute top-2 right-2 w-5 h-5 rounded-full flex items-center justify-center" style={{ background: COLORS.primary, zIndex: 10 }}>
                    <CheckCircle2 size={12} color="#FFFFFF" />
                  </div>
                )}
                <div className="w-12 h-12 rounded-xl flex items-center justify-center relative" style={{ background: badge.unlocked ? badge.gradient : COLORS.border, opacity: badge.unlocked ? 1 : 0.5 }}>
                  <Icon size={22} color="#FFFFFF" />
                  {!badge.unlocked && (
                    <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full flex items-center justify-center" style={{ background: COLORS.secondary }}>
                      <Lock size={8} color={COLORS.bg} />
                    </span>
                  )}
                </div>
                <span style={{ fontFamily: "Poppins", fontWeight: 600, fontSize: 10, color: COLORS.secondary, lineHeight: 1.2 }}>{badge.title}</span>
              </button>
            );
          })}
        </div>
    
        <button
          onClick={saveShowcase}
          className="w-full py-3.5 rounded-xl mt-4 cursor-pointer flex-shrink-0"
          style={{ background: COLORS.primary, color: "#FFFFFF", fontFamily: "Poppins", fontWeight: 600, fontSize: 15 }}
        >
          Kaydet
        </button>
      </div>
    </div>
  );
}
