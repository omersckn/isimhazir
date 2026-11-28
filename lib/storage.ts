// ---------------------------------------------------------------------------
// Yalnızca cihaza özel tercihler (tema, mod) localStorage'da tutulur.
// İlan, başvuru ve bildirimler Supabase'tedir (lib/services/).
// ---------------------------------------------------------------------------
export const THEME_STORAGE_KEY = "isimhazir_theme";
// Son kullanılan mod: "worker" | "employer"
export const MODE_STORAGE_KEY = "isimhazir_mode";
// Eski sürümlerden kalan kayıtlar (düz metin şifre/e-posta, cihaza bağlı ilan/başvuru/bildirim).
const LEGACY_STORAGE_KEYS = [
  "isimhazir_users",
  "isimhazir_session",
  "isimhazir_notifications_v2",
  "isimhazir_applications_v2",
  "isimhazir_notifications_v3",
  "isimhazir_jobs_v2",
  "isimhazir_applications_v3",
];

export function safeGetItem(key: string): string | null {
  if (typeof window === "undefined") return null;
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

export function safeSetItem(key: string, value: string): boolean {
  if (typeof window === "undefined") return false;
  try {
    window.localStorage.setItem(key, value);
    return true;
  } catch {
    return false;
  }
}

export function purgeLegacyData(): void {
  if (typeof window === "undefined") return;
  try {
    LEGACY_STORAGE_KEYS.forEach((key) => window.localStorage.removeItem(key));
  } catch {
    // yoksay
  }
}

// Tema tercihi (cihaza özel). useSyncExternalStore ile okunur: sunucu çiziminde açık tema,
// tarayıcıda kayıtlı tercih; effect içinde state ayarlamaya gerek kalmaz.
const themeListeners = new Set<() => void>();

export function subscribeTheme(listener: () => void): () => void {
  themeListeners.add(listener);
  return () => {
    themeListeners.delete(listener);
  };
}

export const getStoredDarkMode = (): boolean => safeGetItem(THEME_STORAGE_KEY) === "dark";

export function setStoredDarkMode(dark: boolean): void {
  safeSetItem(THEME_STORAGE_KEY, dark ? "dark" : "light");
  themeListeners.forEach((l) => l());
}
