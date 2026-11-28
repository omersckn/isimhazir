// 18 yaş kontrolü. Veritabanı da aynı kuralı uygular (0019); buradaki kontrol kullanıcıya erken geri bildirim içindir.

export const MIN_AGE = 18;
export const MIN_BIRTH_YEAR = 1900;

export const UNDERAGE_MESSAGE = `İşimHazır yalnızca ${MIN_AGE} yaş ve üzeri kullanıcılar içindir. ${MIN_AGE} yaşından küçükseniz hesap oluşturamazsınız.`;

// Yerel saat dilimine göre bugünün tarihi (YYYY-MM-DD). toISOString UTC'ye çevirdiği için kullanılmaz.
export function todayIso(now: Date = new Date()): string {
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

// YYYY-MM-DD biçiminde ve takvimde gerçekten var olan bir tarih mi? (31 Şubat gibi değerler reddedilir.)
export function parseBirthDate(value: string): { year: number; month: number; day: number } | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value.trim());
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const date = new Date(year, month - 1, day);
  if (date.getFullYear() !== year || date.getMonth() !== month - 1 || date.getDate() !== day) return null;
  return { year, month, day };
}

// Tam yaş (doğum günü henüz gelmediyse bir eksik).
export function ageOn(birth: { year: number; month: number; day: number }, now: Date = new Date()): number {
  let age = now.getFullYear() - birth.year;
  const m = now.getMonth() + 1;
  if (m < birth.month || (m === birth.month && now.getDate() < birth.day)) age -= 1;
  return age;
}

export type BirthDateIssue = "missing" | "invalid" | "future" | "underage";

export function birthDateIssue(value: string, now: Date = new Date()): BirthDateIssue | null {
  if (!value.trim()) return "missing";
  const birth = parseBirthDate(value);
  if (!birth || birth.year < MIN_BIRTH_YEAR) return "invalid";
  if (value.trim() > todayIso(now)) return "future";
  if (ageOn(birth, now) < MIN_AGE) return "underage";
  return null;
}

export function birthDateIssueMessage(issue: BirthDateIssue): string {
  switch (issue) {
    case "missing":
      return "Lütfen doğum tarihinizi girin.";
    case "invalid":
      return "Geçerli bir doğum tarihi girin (GG.AA.YYYY).";
    case "future":
      return "Doğum tarihi ileri bir tarih olamaz.";
    case "underage":
      return UNDERAGE_MESSAGE;
  }
}

// Servis katmanı için: geçersizse kodlu hata fırlatır (authErrorMessage / profil hata eşlemesi bu kodu okur).
export class BirthDateError extends Error {
  code: string;
  constructor(issue: BirthDateIssue) {
    super(birthDateIssueMessage(issue));
    this.code = issue === "underage" ? "underage" : "invalid_birth_date";
  }
}

export function assertValidBirthDate(value: string): void {
  const issue = birthDateIssue(value);
  if (issue) throw new BirthDateError(issue);
}

// Veritabanı (0019) veya servis katmanı doğum tarihini reddettiyse kullanıcıya gösterilecek mesaj; değilse null.
export function birthDateErrorMessage(error: unknown): string | null {
  const err = error as { code?: string; message?: string } | null;
  const key = err?.code === "22023" ? err.message : err?.code;
  if (key === "underage") return UNDERAGE_MESSAGE;
  if (key === "invalid_birth_date") return birthDateIssueMessage("invalid");
  if (key === "birth_date_required") return birthDateIssueMessage("missing");
  return null;
}
