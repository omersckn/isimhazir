import { getSupabase } from "@/lib/supabase/client";
import { isSupabaseConfigured } from "@/lib/supabase/env";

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
};

export function authErrorMessage(error: unknown): string {
  const code = (error as { code?: string } | null)?.code;
  return (code && ERROR_MESSAGES[code]) || "İşlem tamamlanamadı. Bağlantınızı kontrol edip tekrar deneyin.";
}

export async function signIn(email: string, password: string): Promise<string> {
  const { data, error } = await getSupabase().auth.signInWithPassword({ email, password });
  if (error) throw error;
  return data.user.id;
}

// E-posta doğrulaması açıksa oturum oluşmaz ve null döner.
export async function signUp(input: { name: string; email: string; phone: string; password: string }): Promise<string | null> {
  const { data, error } = await getSupabase().auth.signUp({
    email: input.email,
    password: input.password,
    options: {
      data: { name: input.name, phone: input.phone },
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
