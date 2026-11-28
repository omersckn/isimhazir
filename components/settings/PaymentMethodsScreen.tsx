import { useEffect, useState } from "react";
import { Landmark, Loader2, Plus, Trash2, X } from "lucide-react";
import type { PayoutAccount, ShowToast } from "@/types";
import { COLORS } from "@/lib/theme";
import {
  MAX_PAYOUT_ACCOUNTS,
  addPayoutAccount,
  deletePayoutAccount,
  formatIbanInput,
  isValidTrIban,
  listPayoutAccounts,
  maskIban,
  payoutErrorMessage,
} from "@/lib/services/payouts";
import { fieldLabelStyle, fieldStyle } from "@/components/settings/styles";
import { SubScreenHeader } from "@/components/settings/SubScreenHeader";
import { StatusBar } from "@/components/ui/StatusBar";
import { SimulationNotice } from "@/components/ui/SimulationNotice";

const font = (weight: number, size: number, color: string = COLORS.secondary) => ({ fontFamily: "Poppins", fontWeight: weight, fontSize: size, color });

// İşçinin para çekme hesapları (0014). IBAN TR formatı ve mod-97 sağlamasıyla doğrulanır; yalnızca sahibi görür.
export function PaymentMethodsScreen({ userId, defaultHolder, onBack, showToast }: { userId: string; defaultHolder: string; onBack: () => void; showToast: ShowToast }) {
  const [accounts, setAccounts] = useState<PayoutAccount[] | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);
  const [iban, setIban] = useState("");
  const [holder, setHolder] = useState(defaultHolder);
  const [bank, setBank] = useState("");
  const [saving, setSaving] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<number | null>(null);

  const errorIcon = <X size={14} color="#FFFFFF" />;

  useEffect(() => {
    let cancelled = false;
    listPayoutAccounts(userId)
      .then((list) => {
        if (!cancelled) setAccounts(list);
      })
      .catch((err) => {
        if (cancelled) return;
        setAccounts([]);
        setLoadError(payoutErrorMessage(err, "Hesaplar yüklenemedi"));
      });
    return () => {
      cancelled = true;
    };
  }, [userId]);

  const ibanValid = isValidTrIban(iban);
  const ibanTouched = iban.replace(/\s/g, "").length >= 26;

  const save = async () => {
    if (saving) return;
    if (!ibanValid) {
      showToast("Geçerli bir TR IBAN gir (TR + 24 rakam)", errorIcon);
      return;
    }
    if (holder.trim().length < 2) {
      showToast("Hesap sahibinin adını gir", errorIcon);
      return;
    }
    setSaving(true);
    try {
      const created = await addPayoutAccount({ iban, holderName: holder, bankName: bank });
      setAccounts((prev) => [...(prev ?? []), created]);
      setIban("");
      setBank("");
      setAdding(false);
      showToast("IBAN kaydedildi");
    } catch (err) {
      showToast(payoutErrorMessage(err, "IBAN kaydedilemedi"), errorIcon);
    } finally {
      setSaving(false);
    }
  };

  const remove = async (account: PayoutAccount) => {
    try {
      await deletePayoutAccount(account.id);
      setAccounts((prev) => (prev ?? []).filter((a) => a.id !== account.id));
      showToast("IBAN silindi");
    } catch (err) {
      showToast(payoutErrorMessage(err, "IBAN silinemedi"), errorIcon);
    }
  };

  const list = accounts ?? [];

  return (
    <div className="w-full h-full flex flex-col md:px-24" style={{ background: COLORS.bg }}>
      <StatusBar />
      <SubScreenHeader title="Ödeme Yöntemleri" onBack={onBack} />

      <div className="flex-1 overflow-y-auto px-6 mt-5 pb-10">
        <div style={{ ...font(400, 11, COLORS.textLight), lineHeight: 1.5, marginBottom: 12 }}>
          Cüzdanındaki bakiye, ilk sıradaki IBAN&apos;a aktarılır. IBAN&apos;ın yalnızca sana görünür.
        </div>
        <div style={{ marginBottom: 12 }}>
          <SimulationNotice compact text="IBAN'a çekim yalnızca kayıt altına alınır; bankana para gönderilmez." />
        </div>

        {loadError && <div style={{ ...font(500, 12, "#EF4444"), marginBottom: 12 }}>{loadError}</div>}

        {accounts === null ? (
          <div className="h-[72px] rounded-2xl border motion-safe:animate-pulse" style={{ background: COLORS.white, borderColor: COLORS.border }} />
        ) : list.length === 0 && !adding ? (
          <div className="rounded-2xl p-4 border flex items-center gap-3" style={{ background: COLORS.white, borderColor: COLORS.border, borderStyle: "dashed" }}>
            <Landmark size={20} color={COLORS.textLight} className="flex-shrink-0" />
            <span style={{ ...font(400, 12, COLORS.textLight), lineHeight: 1.5 }}>Henüz kayıtlı IBAN yok. Kazancını çekebilmek için bir IBAN ekle.</span>
          </div>
        ) : (
          <div className="flex flex-col gap-3">
            {list.map((acc, i) => (
              <div key={acc.id} className="rounded-2xl p-4 flex items-center gap-3 border" style={{ background: COLORS.white, borderColor: COLORS.border }}>
                <div className="w-11 h-11 rounded-full flex items-center justify-center flex-shrink-0" style={{ background: "rgba(37,99,235,0.12)" }}>
                  <Landmark size={18} color={COLORS.primary} />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="truncate" style={font(600, 13)}>
                    {acc.bankName || acc.holderName}
                  </div>
                  <div className="truncate" style={{ ...font(400, 12, COLORS.muted), marginTop: 2 }}>
                    {maskIban(acc.iban)} · {acc.holderName}
                  </div>
                </div>
                {i === 0 && (
                  <span className="px-2 py-1 rounded-full flex-shrink-0" style={{ background: "rgba(37,99,235,0.12)", ...font(600, 10, COLORS.primary) }}>
                    Varsayılan
                  </span>
                )}
                <button
                  onClick={() => {
                    if (confirmDeleteId === acc.id) {
                      setConfirmDeleteId(null);
                      remove(acc);
                    } else {
                      setConfirmDeleteId(acc.id);
                    }
                  }}
                  onBlur={() => setConfirmDeleteId(null)}
                  aria-label={confirmDeleteId === acc.id ? "Silmeyi onayla" : "IBAN'ı sil"}
                  className="h-8 px-2 rounded-lg flex items-center gap-1 cursor-pointer flex-shrink-0"
                  style={{ background: "rgba(239,68,68,0.1)", ...font(600, 10, "#EF4444") }}
                >
                  <Trash2 size={13} /> {confirmDeleteId === acc.id ? "Onayla" : ""}
                </button>
              </div>
            ))}
          </div>
        )}

        {adding ? (
          <div className="rounded-2xl p-4 mt-3 border flex flex-col gap-3" style={{ background: COLORS.white, borderColor: COLORS.border }}>
            <div>
              <div style={fieldLabelStyle}>IBAN</div>
              <input
                value={iban}
                onChange={(e) => setIban(formatIbanInput(e.target.value))}
                placeholder="TR00 0000 0000 0000 0000 0000 00"
                inputMode="text"
                autoCapitalize="characters"
                style={{ ...fieldStyle, borderColor: ibanTouched && !ibanValid ? "#FCA5A5" : undefined }}
              />
              {ibanTouched && !ibanValid && <div style={{ ...font(500, 10, "#EF4444"), marginTop: 4 }}>IBAN geçersiz; numarayı kontrol et.</div>}
            </div>
            <div>
              <div style={fieldLabelStyle}>Hesap Sahibi</div>
              <input value={holder} onChange={(e) => setHolder(e.target.value.slice(0, 80))} placeholder="Ad Soyad" style={fieldStyle} />
            </div>
            <div>
              <div style={fieldLabelStyle}>Banka (isteğe bağlı)</div>
              <input value={bank} onChange={(e) => setBank(e.target.value.slice(0, 60))} placeholder="Örn: Ziraat Bankası" style={fieldStyle} />
            </div>
            <div className="flex gap-2">
              <button
                onClick={() => {
                  setAdding(false);
                  setIban("");
                }}
                className="flex-1 py-2.5 rounded-xl cursor-pointer"
                style={{ background: COLORS.bg, ...font(600, 13) }}
              >
                Vazgeç
              </button>
              <button
                onClick={save}
                disabled={saving}
                className="flex-1 py-2.5 rounded-xl cursor-pointer flex items-center justify-center gap-1.5 disabled:cursor-not-allowed"
                style={{ background: COLORS.primary, opacity: saving ? 0.7 : 1, ...font(600, 13, "#FFFFFF") }}
              >
                {saving && <Loader2 size={14} className="motion-safe:animate-spin" />} Kaydet
              </button>
            </div>
          </div>
        ) : (
          list.length < MAX_PAYOUT_ACCOUNTS &&
          accounts !== null && (
            <button
              onClick={() => setAdding(true)}
              className="w-full py-3.5 rounded-xl mt-3 flex items-center justify-center gap-2 border-2 cursor-pointer"
              style={{ borderColor: COLORS.primary, borderStyle: "dashed", ...font(600, 13, COLORS.primary) }}
            >
              <Plus size={16} /> Yeni IBAN Ekle
            </button>
          )
        )}
      </div>
    </div>
  );
}
