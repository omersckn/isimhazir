import { COLORS } from "@/lib/theme";
import { DISTANCE_OPTIONS, WORK_TYPES } from "@/data/jobs";

export function FilterModal({ minPay, setMinPay, workTypes, toggleWorkType, maxDistance, setMaxDistance, onReset, onClose, resultCount }: any) {
  return (
    <div className="absolute inset-0 flex flex-col justify-end" style={{ background: "rgba(0,0,0,0.55)", zIndex: 50 }} onClick={onClose}>
      <div
        className="max-w-md w-full mx-auto rounded-t-3xl px-5 pt-3 pb-8 border-t"
        style={{ paddingBottom: "calc(2rem + env(safe-area-inset-bottom, 0px))", background: COLORS.white, borderColor: COLORS.border, maxHeight: "80%", overflowY: "auto" }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="w-10 h-1.5 rounded-full mx-auto mb-4" style={{ background: COLORS.border }} />
        <div className="flex items-center justify-between mb-5">
          <span style={{ fontFamily: "Poppins", fontWeight: 700, fontSize: 16, color: COLORS.secondary }}>Filtrele</span>
          <button onClick={onReset} className="cursor-pointer" style={{ fontFamily: "Poppins", fontWeight: 600, fontSize: 12, color: COLORS.primary }}>
            Temizle
          </button>
        </div>

        <div className="mb-6">
          <div style={{ fontFamily: "Poppins", fontWeight: 600, fontSize: 12, color: COLORS.secondary, marginBottom: 10 }}>Maaş Aralığı</div>
          <div className="flex items-center justify-between mb-2">
            <span style={{ fontFamily: "Poppins", fontSize: 12, color: COLORS.muted }}>Min. Günlük Ücret</span>
            <span style={{ fontFamily: "Poppins", fontWeight: 700, fontSize: 13, color: COLORS.primary }}>{minPay} ₺</span>
          </div>
          <input
            type="range"
            min={0}
            max={1600}
            step={50}
            value={minPay}
            onChange={(e) => setMinPay(Number(e.target.value))}
            className="w-full"
            style={{ accentColor: COLORS.primary }}
          />
        </div>

        <div className="mb-6">
          <div style={{ fontFamily: "Poppins", fontWeight: 600, fontSize: 12, color: COLORS.secondary, marginBottom: 10 }}>Çalışma Tipi</div>
          <div className="flex gap-2">
            {WORK_TYPES.map((wt) => {
              const active = workTypes.includes(wt);
              return (
                <button
                  key={wt}
                  onClick={() => toggleWorkType(wt)}
                  className="px-4 py-2 rounded-full cursor-pointer"
                  style={{ background: active ? COLORS.primary : "rgba(37,99,235,0.08)", color: active ? "#FFFFFF" : COLORS.primary, fontFamily: "Poppins", fontWeight: 600, fontSize: 12 }}
                >
                  {wt}
                </button>
              );
            })}
          </div>
        </div>

        <div className="mb-2">
          <div style={{ fontFamily: "Poppins", fontWeight: 600, fontSize: 12, color: COLORS.secondary, marginBottom: 10 }}>Konum Mesafesi</div>
          <div className="flex gap-2">
            {DISTANCE_OPTIONS.map((km) => {
              const active = maxDistance === km;
              return (
                <button
                  key={km}
                  onClick={() => setMaxDistance(active ? null : km)}
                  className="px-4 py-2 rounded-full cursor-pointer"
                  style={{ background: active ? COLORS.primary : "rgba(37,99,235,0.08)", color: active ? "#FFFFFF" : COLORS.primary, fontFamily: "Poppins", fontWeight: 600, fontSize: 12 }}
                >
                  {km} km
                </button>
              );
            })}
          </div>
        </div>

        <button
          onClick={onClose}
          className="w-full py-3.5 rounded-xl mt-6 cursor-pointer"
          style={{ background: COLORS.primary, color: "#FFFFFF", fontFamily: "Poppins", fontWeight: 600, fontSize: 15 }}
        >
          Sonuçları Göster ({resultCount})
        </button>
      </div>
    </div>
  );
}
