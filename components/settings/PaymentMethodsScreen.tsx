import { useState } from "react";
import { CreditCard, Plus } from "lucide-react";
import { COLORS } from "@/lib/theme";
import { fieldLabelStyle, fieldStyle } from "@/components/settings/styles";
import { SubScreenHeader } from "@/components/settings/SubScreenHeader";
import { StatusBar } from "@/components/ui/StatusBar";

export function PaymentMethodsScreen({ onBack }: { onBack: () => void }) {
  const [ibans, setIbans] = useState([{ id: 1, bank: "Ziraat Bankası", masked: "TR33 •••• •••• •••• 8413" }]);
  const [adding, setAdding] = useState(false);
  const [draft, setDraft] = useState("");

  const addIban = () => {
    const digits = draft.replace(/\D/g, "");
    if (digits.length < 4) return;
    const last4 = digits.slice(-4);
    setIbans((prev) => [...prev, { id: prev.length + 1, bank: "Yeni Hesap", masked: `TR•• •••• •••• •••• ${last4}` }]);
    setDraft("");
    setAdding(false);
  };

  return (
    <div className="w-full h-full flex flex-col md:px-24" style={{ background: COLORS.bg }}>
      <StatusBar />
      <SubScreenHeader title="Ödeme Yöntemleri" onBack={onBack} />

      <div className="flex-1 overflow-y-auto px-6 mt-5 pb-10">
        <div className="flex flex-col gap-3">
          {ibans.map((iban, i) => (
            <div key={iban.id} className="rounded-2xl p-4 flex items-center gap-3 border" style={{ background: COLORS.white, borderColor: COLORS.border }}>
              <div className="w-11 h-11 rounded-full flex items-center justify-center flex-shrink-0" style={{ background: "rgba(37,99,235,0.12)" }}>
                <CreditCard size={18} color={COLORS.primary} />
              </div>
              <div className="flex-1 min-w-0">
                <div style={{ fontFamily: "Poppins", fontWeight: 600, fontSize: 13, color: COLORS.secondary }}>{iban.bank}</div>
                <div style={{ fontFamily: "Poppins", fontWeight: 400, fontSize: 12, color: COLORS.muted, marginTop: 2 }}>{iban.masked}</div>
              </div>
              {i === 0 && (
                <span className="px-2 py-1 rounded-full flex-shrink-0" style={{ background: "rgba(37,99,235,0.12)", color: COLORS.primary, fontFamily: "Poppins", fontWeight: 600, fontSize: 10 }}>
                  Varsayılan
                </span>
              )}
            </div>
          ))}
        </div>

        {adding ? (
          <div className="rounded-2xl p-4 mt-3 border" style={{ background: COLORS.white, borderColor: COLORS.border }}>
            <div style={fieldLabelStyle}>IBAN Numarası</div>
            <input value={draft} onChange={(e) => setDraft(e.target.value)} placeholder="TR__ ____ ____ ____ ____ ____ __" style={fieldStyle} />
            <div className="flex gap-2 mt-3">
              <button
                onClick={() => {
                  setAdding(false);
                  setDraft("");
                }}
                className="flex-1 py-2.5 rounded-xl cursor-pointer"
                style={{ background: COLORS.bg, color: COLORS.secondary, fontFamily: "Poppins", fontWeight: 600, fontSize: 13 }}
              >
                Vazgeç
              </button>
              <button
                onClick={addIban}
                className="flex-1 py-2.5 rounded-xl cursor-pointer"
                style={{ background: COLORS.primary, color: "#FFFFFF", fontFamily: "Poppins", fontWeight: 600, fontSize: 13 }}
              >
                Ekle
              </button>
            </div>
          </div>
        ) : (
          <button
            onClick={() => setAdding(true)}
            className="w-full py-3.5 rounded-xl mt-3 flex items-center justify-center gap-2 border-2 cursor-pointer"
            style={{ borderColor: COLORS.primary, borderStyle: "dashed", color: COLORS.primary, fontFamily: "Poppins", fontWeight: 600, fontSize: 13 }}
          >
            <Plus size={16} /> Yeni İban Ekle
          </button>
        )}
      </div>
    </div>
  );
}
