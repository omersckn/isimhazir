import { getSupabase } from "@/lib/supabase/client";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import type { AccountType } from "@/types/database";
import { assertValidBirthDate, birthDateErrorMessage } from "@/lib/age";

const ERROR_MESSAGES: Record<string, string> = {
  invalid_credentials: "E-posta veya şifre hatalı. Lütfen tekrar deneyin.",
  email_not_confirmed: "E-posta adresiniz henüz doğrulanmamış. Gelen kutunuzu kontrol edin.",
  user_already_exists: "Bu e-posta adresiyle zaten bir hesap mevcut.",
  email_exists: "Bu e-posta başka bir hesapta kullanılıyor.",
  email_address_invalid: "Geçerli bir e-posta adresi girin.",
  weak_password: "Şifre çok zayıf. Daha güçlü bir şifre seçin.",
  signup_disabled: "Yeni kayıtlar şu anda kapalı.",
  over_request_rate_limit: "Çok fazla deneme yapıldı. Biraz sonra tekrar deneyin.",
  over_email_send_rate_limit: "Çok fazla e-posta istendi. Biraz sonra tekrar deneyin.",
  account_is_employer: "Bu hesap bir işveren hesabıdır. Lütfen geri dönüp İşveren girişini kullanın.",
  account_is_worker: "Bu hesap bir işçi hesabıdır. Lütfen geri dönüp İşçi girişini kullanın.",
};

// Yanlış giriş ekranından gelen hesap. Oturum kapatılmış olarak fırlatılır.
export class AccountTypeMismatchError extends Error {
  code: string;
  constructor(actual: AccountType) {
    super(actual === "employer" ? "Hesap işveren hesabı" : "Hesap işçi hesabı");
    this.code = actual === "employer" ? "account_is_employer" : "account_is_worker";
  }
}

export function authErrorMessage(error: unknown): string {
  const birthDateMessage = birthDateErrorMessage(error);
  if (birthDateMessage) return birthDateMessage;
  const code = (error as { code?: string } | null)?.code;
  return (code && ERROR_MESSAGES[code]) || "İşlem tamamlanamadı. Bağlantınızı kontrol edip tekrar deneyin.";
}

// Giriş, seçilen hesap tipine göre yapılır; profil başka tipteyse oturum kapatılıp hata fırlatılır.
// Yöneticiler her iki ekrandan da girebilir. Asıl yetki kontrolü veritabanındadır (RLS).
export async function signIn(email: string, password: string, expected: AccountType): Promise<string> {
  const supabase = getSupabase();
  const { data, error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) throw error;

  // select("*"): 0006 çalıştırılmamış veritabanında account_type yoksa da hata vermez (işçi sayılır).
  const { data: profile, error: profileError } = await supabase.from("profiles").select("*").eq("id", data.user.id).single();
  if (profileError) {
    await supabase.auth.signOut({ scope: "local" });
    throw profileError;
  }
  const actual: AccountType = profile.account_type === "employer" ? "employer" : "worker";
  if (profile.role !== "admin" && actual !== expected) {
    await supabase.auth.signOut({ scope: "local" });
    throw new AccountTypeMismatchError(actual);
  }
  return data.user.id;
}

// E-posta doğrulaması açıksa oturum oluşmaz ve null döner.
// Hesap tipi kayıt verisiyle gönderilir; veritabanı yalnızca 'worker' / 'employer' kabul eder (0006).
// Doğum tarihi (YYYY-MM-DD) zorunludur; 18 yaş altı kayıt burada ve veritabanında (0019) reddedilir.
export async function signUp(input: {
  name: string;
  email: string;
  phone: string;
  password: string;
  birthDate: string;
  accountType: AccountType;
}): Promise<string | null> {
  assertValidBirthDate(input.birthDate);
  const { data, error } = await getSupabase().auth.signUp({
    email: input.email,
    password: input.password,
    options: {
      data: { name: input.name, phone: input.phone, birth_date: input.birthDate.trim(), account_type: input.accountType },
      emailRedirectTo: window.location.origin,
    },
  });
  if (error) throw error;
  return data.session ? data.session.user.id : null;
}

export async function getSessionUserId(): Promise<string | null> {
  if (!isSupabaseConfigured) return null;
  const { data, error } = await getSupabase().auth.getSession();
  if (error) throw error;
  return data.session?.user.id ?? null;
}

export async function signOut(): Promise<void> {
  // "local": yalnızca bu cihazdaki oturumu kapatır.
  const { error } = await getSupabase().auth.signOut({ scope: "local" });
  if (error) throw error;
}

// Oturum bu ekranın dışında da sona erebilir (süre dolması, başka sekmeden çıkış).
export function onSignedOut(callback: () => void): () => void {
  if (!isSupabaseConfigured) return () => {};
  const { data } = getSupabase().auth.onAuthStateChange((event) => {
    if (event === "SIGNED_OUT") callback();
  });
  return () => data.subscription.unsubscribe();
}

// Yeni adres, onay bağlantısına tıklanana kadar geçerli olmaz.
export async function requestEmailChange(email: string): Promise<void> {
  const { error } = await getSupabase().auth.updateUser({ email }, { emailRedirectTo: window.location.origin });
  if (error) throw error;
}
