import { DEFAULT_JOBS } from "@/data/jobs";
import { DEFAULT_NOTIFICATIONS } from "@/data/notifications";

// ---------------------------------------------------------------------------
// Kalıcı Depolama Anahtarları ve Yardımcıları
// ---------------------------------------------------------------------------
export const THEME_STORAGE_KEY = "isimhazir_theme";
const NOTIFS_STORAGE_KEY = "isimhazir_notifications_v3";
const JOBS_STORAGE_KEY = "isimhazir_jobs_v2";
const APPS_STORAGE_KEY = "isimhazir_applications_v3";
// Eski sürümden kalan, düz metin şifre ve e-posta içeren kayıtlar.
const LEGACY_STORAGE_KEYS = [
  "isimhazir_users",
  "isimhazir_session",
  "isimhazir_notifications_v2",
  "isimhazir_applications_v2",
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

export function loadJobs(): any[] {
  const raw = safeGetItem(JOBS_STORAGE_KEY);
  if (!raw) {
    safeSetItem(JOBS_STORAGE_KEY, JSON.stringify(DEFAULT_JOBS));
    return DEFAULT_JOBS;
  }
  try {
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return DEFAULT_JOBS;
    // Boş liste geçerlidir (yönetici tüm ilanları silmiş olabilir).
    // Kayıtlı örnek ilanların eski tarihlerini güncel tarihlerle değiştir.
    return parsed.map((job) => {
      const sample = DEFAULT_JOBS.find((d) => d.id === job.id);
      return sample ? { ...job, date: sample.date } : job;
    });
  } catch {
    return DEFAULT_JOBS;
  }
}

export function saveJobs(jobs: any[]) {
  safeSetItem(JOBS_STORAGE_KEY, JSON.stringify(jobs));
}

export function loadNotifications(): any[] {
  const raw = safeGetItem(NOTIFS_STORAGE_KEY);
  if (!raw) {
    safeSetItem(NOTIFS_STORAGE_KEY, JSON.stringify(DEFAULT_NOTIFICATIONS));
    return DEFAULT_NOTIFICATIONS;
  }
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : DEFAULT_NOTIFICATIONS;
  } catch {
    return DEFAULT_NOTIFICATIONS;
  }
}

export function saveNotifications(list: any[]) {
  safeSetItem(NOTIFS_STORAGE_KEY, JSON.stringify(list));
}

export function loadApplications(): any[] {
  const raw = safeGetItem(APPS_STORAGE_KEY);
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveApplications(list: any[]) {
  safeSetItem(APPS_STORAGE_KEY, JSON.stringify(list));
}
