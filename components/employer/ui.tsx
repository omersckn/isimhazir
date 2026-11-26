import type React from "react";
import { X } from "lucide-react";
import { COLORS } from "@/lib/theme";

// İşveren ekranlarında tekrar eden küçük parçalar; mevcut kart/tipografi diliyle aynı ölçüler.

export const font = (weight: number, size: number, color: string = COLORS.secondary): React.CSSProperties => ({
  fontFamily: "Poppins",
  fontWeight: weight,
  fontSize: size,
  color,
});

export const cardStyle: React.CSSProperties = {
  background: COLORS.white,
  borderColor: COLORS.border,
  boxShadow: "0 1px 3px rgba(0,0,0,0.06)",
};

export function Chip({ children, tint, color }: { children: React.ReactNode; tint: string; color: string }) {
  return (
    <span className="px-2 py-0.5 rounded-full flex-shrink-0 inline-flex items-center gap-1" style={{ background: tint, ...font(600, 10, color) }}>
      {children}
    </span>
  );
}

export function EmptyState({ icon: Icon, title, text }: { icon: React.ElementType; title: string; text: string }) {
  return (
    <div className="flex flex-col items-center text-center mt-8 px-4">
      <div className="w-14 h-14 rounded-full flex items-center justify-center mb-3 border" style={{ background: COLORS.white, borderColor: COLORS.border }}>
        <Icon size={22} color={COLORS.textLight} />
      </div>
      <div style={font(600, 13)}>{title}</div>
      <div style={{ ...font(400, 12, COLORS.textLight), marginTop: 4, lineHeight: 1.5 }}>{text}</div>
    </div>
  );
}

// Moderatör panelindeki alttan açılan sayfa ile aynı görünüm.
export function BottomSheet({
  title,
  subtitle,
  onClose,
  children,
  footer,
  height = "90%",
}: {
  title: string;
  subtitle?: string;
  onClose: () => void;
  children: React.ReactNode;
  footer?: React.ReactNode;
  height?: string;
}) {
  return (
    <div className="absolute inset-0 flex flex-col justify-end" style={{ background: "rgba(0,0,0,0.6)", zIndex: 60 }} onClick={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className="w-full max-w-xl mx-auto rounded-t-3xl px-5 pt-3 border-t flex flex-col"
        style={{ background: COLORS.white, borderColor: COLORS.border, maxHeight: height, paddingBottom: "calc(1.25rem + env(safe-area-inset-bottom, 0px))" }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="w-10 h-1.5 rounded-full mx-auto mb-3 flex-shrink-0" style={{ background: COLORS.border }} />
        <div className="flex items-start justify-between mb-3 flex-shrink-0 gap-3">
          <div className="min-w-0">
            <div style={font(700, 16)}>{title}</div>
            {subtitle && <div style={{ ...font(400, 11, COLORS.muted), marginTop: 2 }}>{subtitle}</div>}
          </div>
          <button onClick={onClose} aria-label="Kapat" className="w-8 h-8 rounded-full flex items-center justify-center cursor-pointer flex-shrink-0" style={{ background: COLORS.bg }}>
            <X size={15} color={COLORS.secondary} />
          </button>
        </div>
        <div className="flex-1 min-h-0 overflow-y-auto no-scrollbar">{children}</div>
        {footer && <div className="pt-3 flex-shrink-0">{footer}</div>}
      </div>
    </div>
  );
}

// İlan detayındaki "İşverene Mesaj Gönder" ile aynı çerçeveli ikincil buton.
export function OutlineButton({
  children,
  onClick,
  disabled,
  className = "w-full",
}: {
  children: React.ReactNode;
  onClick: () => void;
  disabled?: boolean;
  className?: string;
}) {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      className={`${className} py-3 rounded-xl border-2 flex items-center justify-center gap-2 cursor-pointer disabled:cursor-not-allowed`}
      style={{ background: COLORS.white, borderColor: COLORS.border, opacity: disabled ? 0.6 : 1, ...font(600, 13) }}
    >
      {children}
    </button>
  );
}

export function PrimaryButton({
  children,
  onClick,
  disabled,
  tone = "primary",
}: {
  children: React.ReactNode;
  onClick: () => void;
  disabled?: boolean;
  tone?: "primary" | "success" | "danger";
}) {
  const bg = tone === "success" ? COLORS.success : tone === "danger" ? "#EF4444" : COLORS.primary;
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      className="w-full py-3 rounded-xl flex items-center justify-center gap-2 cursor-pointer disabled:cursor-not-allowed"
      style={{ background: bg, color: "#FFFFFF", opacity: disabled ? 0.6 : 1, ...font(600, 13, "#FFFFFF") }}
    >
      {children}
    </button>
  );
}
