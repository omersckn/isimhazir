import { useEffect, useState } from "react";
import { ArrowDownLeft, ArrowUpRight, CheckCircle2, X, Wallet, Loader2, Landmark, Plus } from "lucide-react";
import type { JobAssignment, PayoutAccount, ShowToast, UserProfile, Withdrawal } from "@/types";
import { COLORS } from "@/lib/theme";
import { formatAmount, formatPaidAt } from "@/lib/services/assignments";
import { listPayoutAccounts, listWithdrawals, maskIban } from "@/lib/services/payouts";
import { ReceiptSheet } from "@/components/ui/ReceiptSheet";
import { SimulationNotice, simLabel } from "@/components/ui/SimulationNotice";
import { IS_PAYMENT_SIMULATION } from "@/lib/config";

export function WalletModal({
  user,
  onClose,
  onWithdrawBalance,
  onOpenPaymentMethods,
  showToast,
  payouts,
  payoutsLoading = false,
}: {
  user: Pick<UserProfile, "id" | "balance">;
  onClose: () => void;
  onWithdrawBalance: () => Promise<boolean>;
  // IBAN yoksa Ayarlar > Ödeme Yöntemleri'ne gider.
  onOpenPaymentMethods?: () => void;
  showToast: ShowToast;
  // İşçiye ödenmiş gerçek iş kayıtları (0011), en yeni önce.
  payouts: JobAssignment[];
  payoutsLoading?: boolean;
}) {
  const balance = user.balance ?? 0;
  const totalEarned = payouts.reduce((sum, p) => sum + p.amount, 0);

  const [isWithdrawing, setIsWithdrawing] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  // Kayıtlı IBAN'lar ve çekim geçmişi (0014); null: yükleniyor.
  const [accounts, setAccounts] = useState<PayoutAccount[] | null>(null);
  const [withdrawals, setWithdrawals] = useState<Withdrawal[]>([]);
  const [reloadKey, setReloadKey] = useState(0);
  const [receipt, setReceipt] = useState<JobAssignment | null>(null);

  useEffect(() => {
    if (!user.id) return;
    let cancelled = false;
    listPayoutAccounts(user.id)
      .then((list) => {
        if (!cancelled) setAccounts(list);
      })
      .catch(() => {
        if (!cancelled) setAccounts([]);
      });
    listWithdrawals(user.id)
      .then((list) => {
        if (!cancelled) setWithdrawals(list);
      })
      .catch(() => {
        // Çekim geçmişi gösterilmez.
      });
    return () => {
      cancelled = true;
    };
  }, [user.id, reloadKey]);

  const account = accounts?.[0] ?? null;
  const noAccount = accounts !== null && accounts.length === 0;

  const handleWithdraw = async () => {
    if (balance === 0 || isWithdrawing || !account) return;
    setIsWithdrawing(true);
    const ok = await onWithdrawBalance();
    setIsWithdrawing(false);
    if (!ok) return;
    setIsSuccess(true);
    setReloadKey((k) => k + 1);
    showToast(
      IS_PAYMENT_SIMULATION
        ? `${formatAmount(balance)} test çekimi kaydedildi (gerçek transfer yapılmaz)`
        : `${formatAmount(balance)} ${maskIban(account.iban)} hesabına aktarıldı`,
      <CheckCircle2 size={14} color="#FFFFFF" />,
    );
    setTimeout(() => {
      setIsSuccess(false);
    }, 3000);
  };

  return (
    <>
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
          <div style={{ fontFamily: "Poppins", fontSize: 12, opacity: 0.85 }}>{IS_PAYMENT_SIMULATION ? "Uygulama İçi Bakiye (Test)" : "Toplam Net Bakiye"}</div>
          <div style={{ fontFamily: "Poppins", fontWeight: 700, fontSize: 24, marginTop: 4 }}>
            {balance.toLocaleString("tr-TR")} ₺
          </div>
          <div style={{ fontFamily: "Poppins", fontSize: 10, opacity: 0.75, marginTop: 2 }}>
            {balance === 0
              ? "Çekilebilir bakiye bulunmuyor"
              : account
                ? `${account.bankName || "Kayıtlı hesap"} · ${maskIban(account.iban)} hesabına aktarılır`
                : noAccount
                  ? "Para çekmek için önce IBAN ekle"
                  : "Hesap bilgisi yükleniyor…"}
          </div>

          <button
            onClick={handleWithdraw}
            disabled={isWithdrawing || balance === 0 || isSuccess || !account}
            className="w-full mt-4 py-3 rounded-xl flex items-center justify-center gap-2 transition-all cursor-pointer"
            style={{
              background: isSuccess ? COLORS.success : "rgba(255,255,255,0.2)",
              color: "#FFFFFF",
              fontFamily: "Poppins",
              fontWeight: 600,
              fontSize: 13,
              opacity: (balance === 0 || !account) && !isSuccess ? 0.55 : 1,
            }}
          >
            {isWithdrawing ? (
              <Loader2 className="animate-spin" size={16} />
            ) : isSuccess ? (
              <>
                <CheckCircle2 size={16} />
                {IS_PAYMENT_SIMULATION ? "Test Çekimi Kaydedildi" : "Para Başarıyla Aktarıldı"}
              </>
            ) : (
              <>
                <Landmark size={16} />
                {simLabel("IBAN'a Aktar")}
              </>
            )}
          </button>
          {noAccount && onOpenPaymentMethods && (
            <button
              onClick={onOpenPaymentMethods}
              className="w-full mt-2 py-2 rounded-xl flex items-center justify-center gap-1.5 cursor-pointer"
              style={{ background: "#FFFFFF", color: "#1E40AF", fontFamily: "Poppins", fontWeight: 600, fontSize: 12 }}
            >
              <Plus size={14} /> IBAN Ekle
            </button>
          )}
        </div>

        <div className="mb-4">
          <SimulationNotice />
        </div>

        <div className="flex items-center justify-between mb-2 gap-2">
          <span style={{ fontFamily: "Poppins", fontWeight: 600, fontSize: 13, color: COLORS.secondary }}>Son İşlem Geçmişi</span>
          {payouts.length > 0 && (
            <span style={{ fontFamily: "Poppins", fontWeight: 500, fontSize: 10, color: COLORS.textLight }}>
              {payouts.length} ödeme · toplam {formatAmount(totalEarned)}
            </span>
          )}
        </div>
        {payoutsLoading && payouts.length === 0 ? (
          <div className="flex flex-col gap-2" role="status" aria-busy="true">
            <span className="sr-only">İşlem geçmişi yükleniyor…</span>
            {[0, 1].map((i) => (
              <div key={i} className="h-[74px] rounded-2xl border motion-safe:animate-pulse" style={{ background: COLORS.bg, borderColor: COLORS.border }} />
            ))}
          </div>
        ) : payouts.length === 0 ? (
          <div className="flex flex-col items-center text-center py-6 px-4 rounded-xl border" style={{ background: COLORS.bg, borderColor: COLORS.border, borderStyle: "dashed" }}>
            <div className="w-12 h-12 rounded-full flex items-center justify-center mb-3" style={{ background: "rgba(16,185,129,0.12)" }}>
              <Wallet size={20} color={COLORS.success} />
            </div>
            <div style={{ fontFamily: "Poppins", fontWeight: 600, fontSize: 13, color: COLORS.secondary }}>Henüz tamamlanmış ödeme işlemi yok</div>
            <div style={{ fontFamily: "Poppins", fontWeight: 400, fontSize: 11, color: COLORS.textLight, marginTop: 4, lineHeight: 1.5 }}>
              İşe gelişin doğrulanıp işin onaylandıktan sonra işveren transferi gönderdiğinde ödemeler burada listelenir.
            </div>
          </div>
        ) : (
          <div className="flex flex-col gap-2">
            {payouts.map((p) => (
              <button
                key={p.id}
                onClick={() => setReceipt(p)}
                aria-label={`${p.jobTitle} iş özeti`}
                className="w-full text-left flex items-start gap-3 p-3 rounded-2xl border cursor-pointer"
                style={{ background: COLORS.bg, borderColor: COLORS.border }}
              >
                <div className="w-9 h-9 rounded-full flex items-center justify-center flex-shrink-0" style={{ background: "rgba(16,185,129,0.15)" }}>
                  <ArrowDownLeft size={16} color={COLORS.success} />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between gap-2">
                    <span className="truncate" style={{ fontFamily: "Poppins", fontWeight: 600, fontSize: 12, color: COLORS.secondary }}>
                      {p.jobTitle}
                    </span>
                    <span className="flex-shrink-0" style={{ fontFamily: "Poppins", fontWeight: 700, fontSize: 13, color: COLORS.success }}>
                      +{formatAmount(p.amount)}
                    </span>
                  </div>
                  <div className="truncate" style={{ fontFamily: "Poppins", fontSize: 11, color: COLORS.muted }}>
                    {p.jobCompany}
                  </div>
                  <div className="flex items-center gap-1.5 flex-wrap mt-1">
                    <span style={{ fontFamily: "Poppins", fontSize: 10, color: COLORS.textLight }}>{formatPaidAt(p.paidAt!)}</span>
                    {p.payoutRef && (
                      <span
                        className="px-2 py-0.5 rounded-full"
                        style={{ background: COLORS.white, border: `1px solid ${COLORS.border}`, fontFamily: "Poppins", fontWeight: 600, fontSize: 9, color: COLORS.muted, letterSpacing: 0.3 }}
                      >
                        {p.payoutRef}
                      </span>
                    )}
                  </div>
                </div>
              </button>
            ))}
          </div>
        )}

        {withdrawals.length > 0 && (
          <div className="mt-4">
            <div style={{ fontFamily: "Poppins", fontWeight: 600, fontSize: 13, color: COLORS.secondary, marginBottom: 8 }}>Çekimler</div>
            <div className="flex flex-col gap-2">
              {withdrawals.map((w) => (
                <div key={w.id} className="flex items-center gap-3 p-3 rounded-2xl border" style={{ background: COLORS.bg, borderColor: COLORS.border }}>
                  <div className="w-9 h-9 rounded-full flex items-center justify-center flex-shrink-0" style={{ background: "rgba(37,99,235,0.12)" }}>
                    <ArrowUpRight size={16} color={COLORS.primary} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2">
                      <span className="truncate" style={{ fontFamily: "Poppins", fontWeight: 600, fontSize: 12, color: COLORS.secondary }}>
                        {w.bankName || "Banka hesabı"} •••• {w.ibanLast4}
                      </span>
                      <span className="flex-shrink-0" style={{ fontFamily: "Poppins", fontWeight: 700, fontSize: 13, color: COLORS.primary }}>
                        −{formatAmount(w.amount)}
                      </span>
                    </div>
                    <div style={{ fontFamily: "Poppins", fontSize: 10, color: COLORS.textLight }}>
                      {formatPaidAt(w.createdAt)} · {w.ref}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
    {receipt && <ReceiptSheet assignment={receipt} onClose={() => setReceipt(null)} />}
    </>
  );
}
