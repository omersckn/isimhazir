import { DEFAULT_APPLICATIONS } from "@/data/applications";
import { DEFAULT_JOBS } from "@/data/jobs";
import { DEFAULT_NOTIFICATIONS } from "@/data/notifications";

// ---------------------------------------------------------------------------
// Kalıcı Depolama Anahtarları ve Yardımcıları
// ---------------------------------------------------------------------------
export const USERS_STORAGE_KEY = "isimhazir_users";
export const SESSION_STORAGE_KEY = "isimhazir_session";
export const THEME_STORAGE_KEY = "isimhazir_theme";
const NOTIFS_STORAGE_KEY = "isimhazir_notifications_v2";
const JOBS_STORAGE_KEY = "isimhazir_jobs_v2";
const APPS_STORAGE_KEY = "isimhazir_applications_v2";
const MAINT_STORAGE_KEY = "isimhazir_maintenance";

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

export function safeRemoveItem(key: string): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(key);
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
    if (!Array.isArray(parsed)) return DEFAULT_NOTIFICATIONS;
    // Eski kayıtlarda örnek başvuru bildirimi (101) herkese açıktı; sahibine bağla.
    return parsed.map((n) => (n.id === 101 && n.targetEmail === "all" ? { ...n, targetEmail: "omersckn7@gmail.com" } : n));
  } catch {
    return DEFAULT_NOTIFICATIONS;
  }
}

export function saveNotifications(list: any[]) {
  safeSetItem(NOTIFS_STORAGE_KEY, JSON.stringify(list));
}

export function loadApplications(): any[] {
  const raw = safeGetItem(APPS_STORAGE_KEY);
  if (!raw) {
    safeSetItem(APPS_STORAGE_KEY, JSON.stringify(DEFAULT_APPLICATIONS));
    return DEFAULT_APPLICATIONS;
  }
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : DEFAULT_APPLICATIONS;
  } catch {
    return DEFAULT_APPLICATIONS;
  }
}

export function saveApplications(list: any[]) {
  safeSetItem(APPS_STORAGE_KEY, JSON.stringify(list));
}
