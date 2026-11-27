import { useEffect, useState } from "react";
import { AlertTriangle, Loader2, Trash2 } from "lucide-react";
import { COLORS } from "@/lib/theme";
import type { AccountDeletionStatus } from "@/types/database";
import { fieldLabelStyle, fieldStyle } from "@/components/settings/styles";
import { BottomSheet, OutlineButton, PrimaryButton, font } from "@/components/employer/ui";
import { formatAmount } from "@/lib/services/assignments";
import { AccountDeletionError, deleteMyAccount, deletionBlockerMessages, getAccountDeletionStatus } from "@/lib/services/account";

function errorText(err: unknown, fallback: string): string {
  return err instanceof AccountDeletionError ? err.message : fallback;
}

// Kalıcı hesap silme: önce neyin silineceği ve varsa engeller gösterilir; onay kutusu ve şifre ile onaylanır.
export function DeleteAccountSheet({
  userId,
  email,
  onClose,
  onDeleted,
}: {
  userId: string;
  email: string;
  onClose: () => void;
  // Hesap silinip yerel oturum kapatıldıktan sonra çağrılır.
  onDeleted: () => void;
}) {
  const [status, setStatus] = useState<AccountDeletionStatus | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [confirmed, setConfirmed] = useState(false);
  const [password, setPassword] = useState("");
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    getAccountDeletionStatus()
      .then((s) => {
        if (!cancelled) setStatus(s);
      })
      .catch((err) => {
        if (!cancelled) setLoadError(errorText(err, "Hesap bilgileri yüklenemedi. Bağlantını kontrol edip tekrar dene."));
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const blockers = status ? deletionBlockerMessages(status, formatAmount) : [];
  const canDelete = !!status && !status.blocked && confirmed && password.length > 0 && !deleting;

  const submit = async () => {
    if (!canDelete) return;
    setError(null);
    setDeleting(true);
    try {
      await deleteMyAccount({ userId, email, password });
      onDeleted();
    } catch (err) {
      setError(errorText(err, "Hesap silinemedi. Bağlantını kontrol edip tekrar dene."));
      setDeleting(false);
    }
  };

  const removed: string[] = [];
  if (status) {
    removed.push("Profilin, fotoğrafın, yeteneklerin ve rozetlerin");
    if (status.has_business) removed.push("İşletme profilin, logosu, kapağı ve galerisi");
    if (status.jobs > 0) removed.push(`${status.jobs} ilanın ve bu ilanlara gelen tüm başvurular`);
    if (status.applications > 0) removed.push(`${status.applications} başvurun`);
    if (status.conversations > 0) removed.push(`${status.conversations} sohbet (karşı tarafta da silinir)`);
    if (status.reviews > 0) removed.push(`${status.reviews} değerlendirme (verdiğin ve aldığın)`);
    removed.push("Kayıtlı kartların, IBAN'ların, bildirimlerin ve arama geçmişin");
  }

  return (
    <BottomSheet
      title="Hesabımı Sil"
      subtitle="Bu işlem geri alınamaz"
      onClose={deleting ? () => undefined : onClose}
      footer={
        <div className="flex gap-2">
          <OutlineButton className="flex-1" onClick={onClose} disabled={deleting}>
            Vazgeç
          </OutlineButton>
          <div className="flex-1">
            <PrimaryButton tone="danger" onClick={submit} disabled={!canDelete}>
              {deleting ? <Loader2 size={15} className="animate-spin" /> : <Trash2 size={15} />}
              {deleting ? "Siliniyor…" : "Kalıcı Olarak Sil"}
            </PrimaryButton>
          </div>
        </div>
      }
    >
      <div className="rounded-2xl p-3.5 flex items-start gap-2.5 mb-4" style={{ background: "rgba(239,68,68,0.08)" }}>
        <AlertTriangle size={16} color="#EF4444" className="flex-shrink-0 mt-0.5" />
        <div style={{ ...font(500, 12, "#B91C1C"), lineHeight: 1.6 }}>
          Hesabın ve aşağıdaki tüm verilerin kalıcı olarak silinir. Aynı e-postayla yeniden kayıt olabilirsin ama silinen veriler geri gelmez.
        </div>
      </div>

      {!status && !loadError && (
        <div className="flex items-center gap-2 py-6 justify-center" style={font(500, 12, COLORS.muted)}>
          <Loader2 size={15} className="animate-spin" /> Hesap bilgileri kontrol ediliyor…
        </div>
      )}
      {loadError && (
        <div role="alert" style={{ ...font(500, 12, "#EF4444"), lineHeight: 1.6 }}>
          {loadError}
        </div>
      )}

      {status && blockers.length > 0 && (
        <div role="alert" className="rounded-2xl border p-3.5 mb-4" style={{ borderColor: "#FCA5A5" }}>
          <div style={font(600, 13, "#EF4444")}>Hesabın şu anda silinemez</div>
          <ul className="mt-2 flex flex-col gap-1.5 list-disc pl-4">
            {blockers.map((b) => (
              <li key={b} style={{ ...font(400, 12), lineHeight: 1.5 }}>
                {b}
              </li>
            ))}
          </ul>
          <div style={{ ...font(400, 11, COLORS.muted), marginTop: 8, lineHeight: 1.5 }}>
            Bu kural, sen veya karşı taraf alacağını kaybetmesin diye var. Takıldığın bir durum varsa Destek Merkezi&apos;nden bize yaz.
          </div>
        </div>
      )}

      {status && !status.blocked && (
        <>
          <div style={font(600, 13)}>Silinecekler</div>
          <ul className="mt-2 mb-4 flex flex-col gap-1.5 list-disc pl-4">
            {removed.map((r) => (
              <li key={r} style={{ ...font(400, 12), lineHeight: 1.5 }}>
                {r}
              </li>
            ))}
          </ul>
          {status.jobs > 0 && (
            <div style={{ ...font(400, 11, COLORS.muted), lineHeight: 1.5, marginBottom: 12 }}>
              İlanlarına başvurmuş ve işi henüz başlamamış çalışanlara ilanın kaldırıldığı bildirilir.
            </div>
          )}

          <label className="flex items-start gap-2.5 cursor-pointer mb-4">
            <input
              type="checkbox"
              checked={confirmed}
              onChange={(e) => setConfirmed(e.target.checked)}
              disabled={deleting}
              className="mt-0.5 w-4 h-4 flex-shrink-0 cursor-pointer"
              style={{ accentColor: "#EF4444" }}
            />
            <span style={{ ...font(500, 12), lineHeight: 1.5 }}>Hesabımın ve tüm verilerimin kalıcı olarak silineceğini anlıyorum.</span>
          </label>

          <label className="block">
            <div style={fieldLabelStyle}>Onaylamak için şifreni gir</div>
            <input
              type="password"
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") submit();
              }}
              disabled={deleting}
              placeholder="Şifre"
              style={fieldStyle}
            />
          </label>
        </>
      )}

      {error && (
        <div role="alert" className="mt-3" style={{ ...font(500, 12, "#EF4444"), lineHeight: 1.6 }}>
          {error}
        </div>
      )}
    </BottomSheet>
  );
}
