import { FlaskConical } from "lucide-react";
import { IS_PAYMENT_SIMULATION, PAYMENT_SIMULATION_NOTICE } from "@/lib/config";

// Ödeme/cüzdan ekranlarında gösterilen tek tip "test modu" uyarısı. Gerçek ödeme bağlanınca (PAYMENT_MODE = "live") görünmez.
export function SimulationNotice({ text = PAYMENT_SIMULATION_NOTICE, compact = false }: { text?: string; compact?: boolean }) {
  if (!IS_PAYMENT_SIMULATION) return null;
  return (
    <div
      role="note"
      className="flex items-start gap-2 rounded-xl border"
      style={{
        background: "rgba(245,158,11,0.12)",
        borderColor: "rgba(245,158,11,0.45)",
        padding: compact ? "8px 10px" : "10px 12px",
      }}
    >
      <FlaskConical size={compact ? 13 : 15} color="#B45309" className="flex-shrink-0" style={{ marginTop: 1 }} />
      <div style={{ fontFamily: "Poppins", fontSize: compact ? 10 : 11, lineHeight: 1.5, color: "#92400E" }}>
        <span style={{ fontWeight: 700 }}>Test modu · </span>
        {text}
      </div>
    </div>
  );
}

// Buton/başlık metinlerine eklenen kısa etiket.
export const simLabel = (label: string) => (IS_PAYMENT_SIMULATION ? `${label} (Test)` : label);
