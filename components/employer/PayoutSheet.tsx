import { useEffect, useState } from "react";
import { CheckCircle2, CreditCard, Loader2, Lock, Plus, ShieldCheck, Trash2 } from "lucide-react";
import type { JobAssignment, PaymentCard } from "@/types";
import { COLORS } from "@/lib/theme";
import { fieldLabelStyle, fieldStyle } from "@/components/settings/styles";
import {
  addCard,
  assignmentErrorMessage,
  cardFormProblem,
  cardSaveErrorMessage,
  deleteCard,
  detectCardBrand,
  formatAmount,
  isCardExpired,
  listMyCards,
} from "@/lib/services/assignments";
import { BottomSheet, OutlineButton, PrimaryButton, font } from "@/components/employer/ui";
import { SimulationNotice, simLabel } from "@/components/ui/SimulationNotice";
import { IS_PAYMENT_SIMULATION } from "@/lib/config";

// Test modunda gerçek kart bilgisi istenmez; Luhn sağlamasını geçen standart test numarası kullanılır.
const TEST_CARD = { number: "4242424242424242", expiry: "12/30" };

// "1234 5678 9012 3456"
const groupDigits = (digits: string) => digits.replace(/(\d{4})(?=\d)/g, "$1 ");

// Kayıtlı kart ile transfer: kart seçimi / yeni kart ekleme ve onay.
export function PayoutSheet({
  assignment,
  userId,
  onClose,
  onSend,
  onError,
}: {
  assignment: JobAssignment;
  userId: string;
  onClose: () => void;
  // true dönerse pencere kapanır.
  onSend: (cardId: number) => Promise<boolean>;
  onError: (message: string) => void;
}) {
  const [cards, setCards] = useState<PaymentCard[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [adding, setAdding] = useState(false);
  const [number, setNumber] = useState("");
  const [holder, setHolder] = useState("");
  const [expiry, setExpiry] = useState("");
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [sending, setSending] = useState(false);

  useEffect(() => {
    let cancelled = false;
    listMyCards(userId)
      .then((list) => {
        if (cancelled) return;
        setCards(list);
        setSelectedId(list.find((c) => !isCardExpired(c))?.id ?? null);
        setAdding(list.length === 0);
      })
      .catch((err) => {
        if (!cancelled) onError(assignmentErrorMessage(err, "Kayıtlı kartlar yüklenemedi"));
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
    // Pencere açılınca bir kez yüklenir.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userId]);

  const digits = number.replace(/\D/g, "");
  const problem = cardFormProblem({ digits, holder, expiry });
  const canSave = !saving && !problem && digits.length >= 13 && expiry.length === 5 && !!holder.trim();

  const saveCard = async () => {
    setFormError(null);
    const [mm, yy] = expiry.split("/").map((p) => Number(p));
    if (!holder.trim()) {
      setFormError("Kart üzerindeki ismi girin.");
      return;
    }
    setSaving(true);
    try {
      const card = await addCard({ number: digits, holderName: holder, expMonth: mm, expYear: 2000 + (yy || 0) });
      setCards((prev) => [card, ...prev]);
      setSelectedId(card.id);
      setAdding(false);
      setNumber("");
      setHolder("");
      setExpiry("");
    } catch (err) {
      setFormError(cardSaveErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const removeCard = async (card: PaymentCard) => {
    try {
      await deleteCard(card.id);
      setCards((prev) => prev.filter((c) => c.id !== card.id));
      if (selectedId === card.id) setSelectedId(null);
    } catch {
      onError("Kart silinemedi");
    }
  };

  const send = async () => {
    if (selectedId === null || sending) return;
    setSending(true);
    const ok = await onSend(selectedId);
    setSending(false);
    if (ok) onClose();
  };

  const selected = cards.find((c) => c.id === selectedId) ?? null;

  return (
    <BottomSheet
      title={simLabel("Kayıtlı Kart ile Transfer")}
      subtitle={`${assignment.workerName} · ${assignment.jobTitle}`}
      onClose={onClose}
      height="90%"
      footer={
        <PrimaryButton onClick={send} disabled={!selected || sending} tone="success">
          {sending ? <Loader2 size={15} className="animate-spin" /> : <ShieldCheck size={15} />}
          {simLabel(`${formatAmount(assignment.amount)} Transferi Gönder`)}
        </PrimaryButton>
      }
    >
      <div className="rounded-2xl p-4 border flex items-center justify-between gap-3" style={{ background: COLORS.bg, borderColor: COLORS.border }}>
        <div className="min-w-0">
          <div style={font(500, 11, COLORS.muted)}>Gönderilecek tutar</div>
          <div style={font(700, 22)}>{formatAmount(assignment.amount)}</div>
        </div>
        <span className="px-2.5 py-1 rounded-full flex items-center gap-1 flex-shrink-0" style={{ background: "rgba(16,185,129,0.15)", ...font(600, 10, COLORS.success) }}>
          <CheckCircle2 size={11} /> Doğrulama tamam
        </span>
      </div>

      <div className="mt-4 flex items-center justify-between">
        <span style={font(600, 13)}>Kayıtlı Kartların</span>
        {!adding && cards.length > 0 && (
          <button onClick={() => setAdding(true)} className="flex items-center gap-1 cursor-pointer" style={font(600, 11, COLORS.primary)}>
            <Plus size={13} /> Yeni Kart
          </button>
        )}
      </div>

      <div className="mt-2 flex flex-col gap-2">
        {loading ? (
          <div className="h-16 rounded-2xl border motion-safe:animate-pulse" style={{ background: COLORS.white, borderColor: COLORS.border }} role="status" aria-busy="true">
            <span className="sr-only">Kartlar yükleniyor…</span>
          </div>
        ) : (
          cards.map((card) => {
            const expired = isCardExpired(card);
            const active = card.id === selectedId;
            return (
              <div
                key={card.id}
                className="rounded-2xl p-3 flex items-center gap-3 border"
                style={{ background: COLORS.white, borderColor: active ? COLORS.primary : COLORS.border, opacity: expired ? 0.55 : 1 }}
              >
                <button
                  onClick={() => !expired && setSelectedId(card.id)}
                  disabled={expired}
                  aria-pressed={active}
                  className="flex-1 min-w-0 flex items-center gap-3 text-left cursor-pointer disabled:cursor-not-allowed"
                >
                  <span className="w-10 h-10 rounded-full flex items-center justify-center flex-shrink-0" style={{ background: "rgba(37,99,235,0.12)" }}>
                    <CreditCard size={17} color={COLORS.primary} />
                  </span>
                  <span className="min-w-0">
                    <span className="block" style={font(600, 13)}>
                      {card.brand} •••• {card.last4}
                    </span>
                    <span className="block truncate" style={font(400, 11, expired ? "#EF4444" : COLORS.muted)}>
                      {card.holderName || "Kart sahibi"} · {String(card.expMonth).padStart(2, "0")}/{String(card.expYear).slice(-2)}
                      {expired ? " · Süresi dolmuş" : ""}
                    </span>
                  </span>
                </button>
                <span
                  className="w-5 h-5 rounded-full flex-shrink-0 flex items-center justify-center"
                  style={{ border: `2px solid ${active ? COLORS.primary : COLORS.border}` }}
                  aria-hidden
                >
                  {active && <span className="w-2.5 h-2.5 rounded-full" style={{ background: COLORS.primary }} />}
                </span>
                <button onClick={() => removeCard(card)} aria-label="Kartı sil" className="w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 cursor-pointer" style={{ background: COLORS.bg }}>
                  <Trash2 size={13} color="#EF4444" />
                </button>
              </div>
            );
          })
        )}
      </div>

      {adding && !loading && (
        <div className="rounded-2xl p-4 mt-2 border flex flex-col gap-3" style={{ background: COLORS.white, borderColor: COLORS.border }}>
          <div>
            <div style={fieldLabelStyle}>Kart Numarası</div>
            <input
              value={groupDigits(digits)}
              onChange={(e) => {
                setFormError(null);
                setNumber(e.target.value.replace(/\D/g, "").slice(0, 19));
              }}
              inputMode="numeric"
              autoComplete="cc-number"
              placeholder="0000 0000 0000 0000"
              style={fieldStyle}
            />
            {digits.length >= 4 && <div style={{ ...font(500, 10, COLORS.textLight), marginTop: 4 }}>{detectCardBrand(digits)}</div>}
          </div>
          <div>
            <div style={fieldLabelStyle}>Kart Üzerindeki İsim</div>
            <input value={holder} onChange={(e) => {
                setFormError(null);
                setHolder(e.target.value.slice(0, 80));
              }} autoComplete="cc-name" placeholder="Ad Soyad" style={fieldStyle} />
          </div>
          <div>
            <div style={fieldLabelStyle}>Son Kullanma (AA/YY)</div>
            <input
              value={expiry}
              onChange={(e) => {
                setFormError(null);
                const d = e.target.value.replace(/\D/g, "").slice(0, 4);
                setExpiry(d.length > 2 ? `${d.slice(0, 2)}/${d.slice(2)}` : d);
              }}
              inputMode="numeric"
              autoComplete="cc-exp"
              placeholder="08/29"
              style={{ ...fieldStyle, maxWidth: 140 }}
            />
          </div>
          {(formError || problem) && (
            <div role="alert" style={{ ...font(500, 11, "#EF4444"), lineHeight: 1.5, overflowWrap: "anywhere" }}>
              {formError || problem}
            </div>
          )}
          {IS_PAYMENT_SIMULATION && (
            <div className="flex items-center justify-between gap-2" style={{ ...font(400, 10, COLORS.textLight), lineHeight: 1.5 }}>
              <span>Test modunda gerçek kart bilgisi girme; test kartını kullan.</span>
              <button
                type="button"
                onClick={() => {
                  setNumber(TEST_CARD.number);
                  setExpiry(TEST_CARD.expiry);
                  if (!holder.trim()) setHolder("Test Kullanıcı");
                  setFormError(null);
                }}
                className="flex-shrink-0 px-2 py-1 rounded-lg cursor-pointer"
                style={{ background: "rgba(37,99,235,0.1)", ...font(600, 10, COLORS.primary) }}
              >
                Test kartını doldur
              </button>
            </div>
          )}
          <div className="flex gap-2">
            {cards.length > 0 && (
              <OutlineButton className="flex-1" onClick={() => setAdding(false)}>
                Vazgeç
              </OutlineButton>
            )}
            <div className="flex-1">
              <PrimaryButton onClick={saveCard} disabled={!canSave}>
                {saving ? <Loader2 size={14} className="animate-spin" /> : <Plus size={14} />} Kartı Kaydet
              </PrimaryButton>
            </div>
          </div>
        </div>
      )}

      <div className="mt-3">
        <SimulationNotice compact text="Karttan tahsilat yapılmaz; tutar yalnızca işçinin uygulama içi bakiyesine kaydedilir. Ücreti işçiye kendin ödemelisin." />
      </div>
      <div className="mt-2 rounded-xl p-3 flex items-start gap-2" style={{ background: COLORS.bg }}>
        <Lock size={13} color={COLORS.muted} className="flex-shrink-0 mt-0.5" />
        <div style={{ ...font(400, 10, COLORS.muted), lineHeight: 1.6 }}>
          Kart numarasının tamamı ve CVV saklanmaz; yalnızca marka, son 4 hane ve son kullanma tarihi kaydedilir.
        </div>
      </div>
    </BottomSheet>
  );
}
