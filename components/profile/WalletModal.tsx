import { useState } from "react";
import { CheckCircle2, X, Wallet, Loader2, Landmark } from "lucide-react";
import type { ShowToast } from "@/types";
import { COLORS } from "@/lib/theme";
import { WALLET_EARNINGS } from "@/data/wallet";

export function WalletModal({
  user,
  onClose,
  onWithdrawBalance,
  showToast,
}: {
  user: any;
  onClose: () => void;
  onWithdrawBalance: () => Promise<boolean>;
  showToast: ShowToast;
}) {
  const balance = typeof user.balance === "number" ? user.balance : 0;
  const earnings = balance > 0 ? WALLET_EARNINGS : [];

  const [isWithdrawing, setIsWithdrawing] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);

  const handleWithdraw = () => {
    if (balance === 0 || isWithdrawing) return;
    setIsWithdrawing(true);
    setTimeout(async () => {
      const ok = await onWithdrawBalance();
      setIsWithdrawing(false);
      if (!ok) return;
      setIsSuccess(true);
      showToast("Para başarıyla banka hesabınıza aktarıldı.", <CheckCircle2 size={14} color="#FFFFFF" />);
      setTimeout(() => {
        setIsSuccess(false);
      }, 3000);
    }, 1400);
  };

  return (
    <div
      className="absolute inset-0 flex items-center justify-center px-6"
      style={{ background: "rgba(0,0,0,0.6)", zIndex: 60 }}
      onClick={onClose}
    >
      <div
        className="w-full max-w-sm rounded-2xl p-5 border"
        style={{ background: COLORS.white, borderColor: COLORS.border, boxShadow: "0 20px 40px rgba(0,0,0,0.3)", maxHeight: "80%", overflowY: "auto" }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <div className="w-9 h-9 rounded-full flex items-center justify-center" style={{ background: "rgba(16,185,129,0.15)" }}>
              <Wallet size={18} color={COLORS.success} />
            </div>
            <span style={{ fontFamily: "Poppins", fontWeight: 700, fontSize: 16, color: COLORS.secondary }}>Cüzdan &amp; Kazançlar</span>
          </div>
          <button onClick={onClose} className="w-7 h-7 rounded-full flex items-center justify-center cursor-pointer" style={{ background: COLORS.bg }}>
            <X size={14} color={COLORS.secondary} />
          </button>
        </div>

        <div className="p-4 rounded-2xl mb-4 relative" style={{ background: "linear-gradient(135deg, #2563EB, #1E40AF)", color: "#FFFFFF" }}>
          <div style={{ fontFamily: "Poppins", fontSize: 12, opacity: 0.85 }}>Toplam Net Bakiye</div>
          <div style={{ fontFamily: "Poppins", fontWeight: 700, fontSize: 24, marginTop: 4 }}>
            {balance.toLocaleString("tr-TR")} ₺
          </div>
          <div style={{ fontFamily: "Poppins", fontSize: 10, opacity: 0.75, marginTop: 2 }}>
            {balance === 0 ? "Çekilebilir bakiye bulunmuyor" : "Anında IBAN hesabına aktarılabilir"}
          </div>

          <button
            onClick={handleWithdraw}
            disabled={isWithdrawing || balance === 0 || isSuccess}
            className="w-full mt-4 py-3 rounded-xl flex items-center justify-center gap-2 transition-all cursor-pointer"
            style={{
              background: isSuccess ? COLORS.success : "rgba(255,255,255,0.2)",
              color: "#FFFFFF",
              fontFamily: "Poppins",
              fontWeight: 600,
              fontSize: 13,
              opacity: balance === 0 && !isSuccess ? 0.55 : 1,
            }}
          >
            {isWithdrawing ? (
              <Loader2 className="animate-spin" size={16} />
            ) : isSuccess ? (
              <>
                <CheckCircle2 size={16} />
                Para Başarıyla Aktarıldı
              </>
            ) : (
              <>
                <Landmark size={16} />
                {"IBAN'a Aktar"}
              </>
            )}
          </button>
        </div>

        <div style={{ fontFamily: "Poppins", fontWeight: 600, fontSize: 13, color: COLORS.secondary, marginBottom: 8 }}>Son İşlem Geçmişi</div>
        {earnings.length === 0 ? (
          <div className="flex flex-col items-center text-center py-6 px-4 rounded-xl border" style={{ background: COLORS.bg, borderColor: COLORS.border, borderStyle: "dashed" }}>
            <div className="w-12 h-12 rounded-full flex items-center justify-center mb-3" style={{ background: "rgba(16,185,129,0.12)" }}>
              <Wallet size={20} color={COLORS.success} />
            </div>
            <div style={{ fontFamily: "Poppins", fontWeight: 600, fontSize: 13, color: COLORS.secondary }}>Aktif bakiye hareketi yok</div>
            <div style={{ fontFamily: "Poppins", fontWeight: 400, fontSize: 11, color: COLORS.textLight, marginTop: 4, lineHeight: 1.5 }}>
              Görev tamamladığında veya yönetici bakiye tanımladığında burada listelenir.
            </div>
          </div>
        ) : (
          <div className="flex flex-col gap-2">
            {earnings.map((e) => (
              <div key={e.id} className="flex items-center justify-between p-3 rounded-xl border" style={{ background: COLORS.bg, borderColor: COLORS.border }}>
                <div>
                  <div style={{ fontFamily: "Poppins", fontWeight: 600, fontSize: 12, color: COLORS.secondary }}>{e.title}</div>
                  <div style={{ fontFamily: "Poppins", fontSize: 10, color: COLORS.muted }}>
                    {e.company} • {e.date}
                  </div>
                </div>
                <span style={{ fontFamily: "Poppins", fontWeight: 700, fontSize: 13, color: COLORS.success }}>{e.amount}</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
