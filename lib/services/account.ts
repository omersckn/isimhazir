import { getSupabase } from "@/lib/supabase/client";
import { isSchemaOutdatedError } from "@/lib/services/errors";
import type { AccountDeletionStatus } from "@/types/database";

// Hesap silme (0016). Asıl yetki ve engel kontrolü veritabanındadır: RPC'ler parametre almaz,
// yalnızca oturumdaki kullanıcının (auth.uid()) hesabını siler.

const IMAGE_BUCKET = "job-images";

export class AccountDeletionError extends Error {}

export async function getAccountDeletionStatus(): Promise<AccountDeletionStatus> {
  const { data, error } = await getSupabase().rpc("account_deletion_status");
  if (error) {
    if (isSchemaOutdatedError(error)) throw new AccountDeletionError("Hesap silme henüz etkin değil: SQL Editor'de 0016 migration'ını çalıştırın.");
    throw error;
  }
  return data;
}

// Engellerin kullanıcıya gösterilecek açıklamaları (boş: silinebilir).
export function deletionBlockerMessages(s: AccountDeletionStatus, formatAmount: (n: number) => string): string[] {
  const out: string[] = [];
  if (s.balance > 0) out.push(`Cüzdanında ${formatAmount(s.balance)} bakiye var. Silmeden önce IBAN'ına aktar.`);
  if (s.ready_to_pay > 0) out.push(`${s.ready_to_pay} işin ödemesi bekleniyor. Ödeme tamamlanınca silebilirsin.`);
  if (s.disputed > 0) out.push(`${s.disputed} işte açık bir sorun bildirimi var. Önce sonuçlanması gerekir.`);
  if (s.in_progress > 0) out.push(`${s.in_progress} iş başlamış ama henüz tamamlanıp ödenmemiş.`);
  if (s.last_admin) out.push("Sistemdeki son yönetici hesabı silinemez. Önce başka bir yönetici ata.");
  return out;
}

// Silmeden hemen önce şifre yeniden sorulur: açık kalmış bir oturumla hesap silinemesin.
export async function reauthenticate(email: string, password: string): Promise<void> {
  const { error } = await getSupabase().auth.signInWithPassword({ email, password });
  if (error) {
    if ((error as { code?: string }).code === "invalid_credentials") throw new AccountDeletionError("Şifre hatalı.");
    throw error;
  }
}

// En iyi çaba: kullanıcının Storage klasöründeki tüm görselleri (ilan, işletme logosu/kapağı, galeri) siler.
// SQL tarafı Storage dosyalarını silemediği için bu adım istemcide, silme RPC'sinden önce yapılır.
async function removeOwnStorageFiles(userId: string): Promise<void> {
  const storage = getSupabase().storage.from(IMAGE_BUCKET);
  for (let round = 0; round < 20; round++) {
    const { data, error } = await storage.list(userId, { limit: 100 });
    if (error || !data || data.length === 0) return;
    const paths = data.filter((f) => f.id).map((f) => `${userId}/${f.name}`);
    if (paths.length === 0) return;
    const { error: removeError } = await storage.remove(paths);
    if (removeError) return;
  }
}

// Sıra: engel kontrolü → şifre doğrulama → görseller → hesap (auth.users + cascade) → yerel oturum.
// Engel kontrolü görsellerden önce yapılır; silme reddedilirse görseller yerinde kalır.
export async function deleteMyAccount(input: { userId: string; email: string; password: string }): Promise<void> {
  const status = await getAccountDeletionStatus();
  if (status.blocked) throw new AccountDeletionError("Hesap şu anda silinemez. Yukarıdaki maddeleri tamamlayıp tekrar dene.");

  await reauthenticate(input.email, input.password);
  await removeOwnStorageFiles(input.userId);

  const supabase = getSupabase();
  const { error } = await supabase.rpc("delete_my_account");
  if (error) {
    if ((error as { hint?: string }).hint === "account_deletion_blocked") {
      throw new AccountDeletionError("Bu sırada yeni bir ödeme veya iş hareketi oldu; hesap şu anda silinemez.");
    }
    throw error;
  }
  // Sunucudaki oturumlar auth.users ile birlikte silindi; yalnızca bu cihazdaki çerezler temizlenir.
  await supabase.auth.signOut({ scope: "local" }).catch(() => undefined);
}

// /hesap-silme sayfası: uygulamaya giremeyen kullanıcılar için talep kaydı (oturum gerekmez).
export async function submitDeletionRequest(email: string, note: string): Promise<"created" | "duplicate"> {
  const { error } = await getSupabase()
    .from("account_deletion_requests")
    .insert({ email: email.trim().toLowerCase(), note: note.trim().slice(0, 1000) });
  if (!error) return "created";
  if (error.code === "23505") return "duplicate";
  throw error;
}
