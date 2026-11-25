import { SESSION_STORAGE_KEY, USERS_STORAGE_KEY, safeGetItem, safeRemoveItem, safeSetItem } from "@/lib/storage";
import { ALL_BADGE_IDS, DEFAULT_OMER_BADGES } from "@/data/badges";

let memoryUsers: any[] = [];
let memorySession: string | null = null;

export function loadUsers(): any[] {
  const raw = safeGetItem(USERS_STORAGE_KEY);
  if (raw === null) return memoryUsers.slice();
  try {
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      memoryUsers = parsed;
      return parsed.slice();
    }
    return memoryUsers.slice();
  } catch {
    return memoryUsers.slice();
  }
}

export function saveUsers(users: any[]): boolean {
  memoryUsers = users.slice();
  try {
    return safeSetItem(USERS_STORAGE_KEY, JSON.stringify(users));
  } catch {
    return false;
  }
}

export function normalizeUserRecord(u: any): any {
  const email = (u.email || "").toLowerCase();
  const isAdmin = email === "admin@isimhazir.com" || u.role === "admin";
  const isOmer = email === "omersckn7@gmail.com";

  const defaultUnlocked = isAdmin ? ALL_BADGE_IDS : isOmer ? DEFAULT_OMER_BADGES : [];
  const unlockedBadgeIds = Array.isArray(u.unlockedBadgeIds) ? u.unlockedBadgeIds : defaultUnlocked;

  const defaultShowcase = isAdmin ? [1, 2, 6, 19, 20] : isOmer ? [1, 2, 3, 6, 16] : [];
  const rawShowcase = Array.isArray(u.showcasedBadgeIds) ? u.showcasedBadgeIds : defaultShowcase;
  const showcasedBadgeIds = rawShowcase.filter((id: number) => unlockedBadgeIds.includes(id)).slice(0, 5);

  return {
    name: u.name || "Kullanıcı",
    email: u.email || "",
    password: u.password || "123456",
    phone: u.phone || "",
    role: isAdmin ? "admin" : "worker",
    avatar: u.avatar || null,
    bio: u.bio ?? "",
    skills: Array.isArray(u.skills) ? u.skills : [],
    unlockedBadgeIds,
    showcasedBadgeIds,
    verified: typeof u.verified === "boolean" ? u.verified : isAdmin || isOmer,
    balance: typeof u.balance === "number" ? u.balance : isAdmin ? 15000 : isOmer ? 2900 : 0,
  };
}

export function seedDefaultUser(): any[] {
  let users = loadUsers();

  const defaultAdmin = normalizeUserRecord({
    name: "Sistem Yöneticisi",
    email: "admin@isimhazir.com",
    password: "admin123",
    phone: "0850 000 00 00",
    role: "admin",
    avatar: null,
    bio: "İşimHazır Platformu Resmi Sistem Yöneticisi ve Baş Moderatör Hesabı.",
    skills: ["Sistem Yönetimi", "Moderatörlük", "İletişim Becerisi", "Ekip Çalışması"],
    unlockedBadgeIds: ALL_BADGE_IDS,
    showcasedBadgeIds: [20, 19, 6, 2, 1],
    verified: true,
    balance: 15000,
  });

  const defaultOmer = normalizeUserRecord({
    name: "Ömer Seçkin",
    email: "omersckn7@gmail.com",
    password: "omer123",
    phone: "0532 123 45 67",
    role: "worker",
    avatar: null,
    bio: "İnternet ve Ağ Teknolojileri eğitimi aldım; yazılım ve teknoloji dünyasına ilgi duyuyorum. Bunun yanında saha ve hizmet sektöründe esnek çalışma saatlerine uygun, hızlı adapte olabilen, güler yüzlü bir ekip arkadaşıyım.",
    skills: ["Bilgisayar Ağları", "Teknik Destek", "Müşteri İlişkileri", "Hızlı Öğrenme", "Saha Hizmetleri", "Ekip Çalışması"],
    unlockedBadgeIds: DEFAULT_OMER_BADGES,
    showcasedBadgeIds: [1, 2, 3, 6, 16],
    verified: true,
    balance: 2900,
  });

  if (users.length === 0) {
    const initial = [defaultAdmin, defaultOmer];
    saveUsers(initial);
    return initial;
  }

  let updated = false;
  users = users.map((u) => {
    const norm = normalizeUserRecord(u);
    if (JSON.stringify(norm) !== JSON.stringify(u)) updated = true;
    return norm;
  });

  if (!users.some((u) => u.email.toLowerCase() === "admin@isimhazir.com")) {
    users.unshift(defaultAdmin);
    updated = true;
  }
  if (!users.some((u) => u.email.toLowerCase() === "omersckn7@gmail.com")) {
    users.push(defaultOmer);
    updated = true;
  }

  if (updated) saveUsers(users);
  return users;
}

export function updateUserRecord(email: string, patch: any): boolean {
  const users = loadUsers();
  const idx = users.findIndex((u) => (u.email || "").toLowerCase() === email.toLowerCase());
  if (idx === -1) return true;
  users[idx] = normalizeUserRecord({ ...users[idx], ...patch });
  return saveUsers(users);
}

export function getSession(): string | null {
  const stored = safeGetItem(SESSION_STORAGE_KEY);
  return stored !== null ? stored : memorySession;
}

export function persistSession(email: string) {
  memorySession = email.toLowerCase();
  safeSetItem(SESSION_STORAGE_KEY, email.toLowerCase());
}

export function clearSession() {
  memorySession = null;
  safeRemoveItem(SESSION_STORAGE_KEY);
}
