import { getSupabase } from "@/lib/supabase/client";
import { compressImage } from "@/lib/utils";
import { isSchemaOutdatedError } from "@/lib/services/errors";
import type { Database, JobRow } from "@/types/database";
import type { Job, JobPatch, NewJob } from "@/types";

const IMAGE_BUCKET = "job-images";

export function toJob(row: JobRow): Job {
  return {
    id: row.id,
    title: row.title,
    company: row.company,
    location: row.location,
    pay: row.pay,
    // numeric sütunlar bazı sürümlerde metin olarak gelebilir.
    rating: Number(row.rating),
    reviews: row.reviews,
    category: row.category,
    workType: row.work_type,
    distanceKm: Number(row.distance_km),
    hours: row.hours,
    date: row.date_label,
    difficulty: row.difficulty,
    description: row.description,
    ownerId: row.owner_id,
    coverImageUrl: row.cover_image_url,
    galleryUrls: row.gallery_urls ?? [],
    // 0005 öncesi şemada sütun yoktur; tüm ilanlar aktif sayılır.
    isActive: row.is_active ?? true,
    businessId: row.business_id ?? null,
    startsAt: row.starts_at ?? null,
    endsAt: row.ends_at ?? null,
    capacity: row.capacity ?? 1,
    latitude: row.latitude ?? null,
    longitude: row.longitude ?? null,
  };
}

// İşçi akışı: yalnızca aktif ilanlar.
// (RLS sahibine ve yöneticiye pasif ilanları da gösterir; burada ayrıca süzülür.)
export async function listJobs(): Promise<Job[]> {
  const query = () =>
    getSupabase().from("jobs").select("*").order("created_at", { ascending: false }).order("id", { ascending: false });
  const { data, error } = await query().eq("is_active", true);
  if (!error) return data.map(toJob);
  // 0005 henüz çalıştırılmamışsa is_active sütunu yoktur; işçi akışı yine de açılsın.
  if (isSchemaOutdatedError(error)) {
    const fallback = await query();
    if (fallback.error) throw fallback.error;
    return fallback.data.map(toJob);
  }
  throw error;
}

// Tek ilan (RLS: aktif ilanlar herkese; pasifler sahibine, başvuranlara ve yöneticiye). Görünmüyorsa null.
export async function getJob(id: number): Promise<Job | null> {
  const { data, error } = await getSupabase().from("jobs").select("*").eq("id", id).maybeSingle();
  if (error) throw error;
  return data ? toJob(data) : null;
}

// İşverenin kendi ilanları (aktif ve pasif).
export async function listMyPostedJobs(ownerId: string): Promise<Job[]> {
  const { data, error } = await getSupabase()
    .from("jobs")
    .select("*")
    .eq("owner_id", ownerId)
    .order("created_at", { ascending: false })
    .order("id", { ascending: false });
  if (error) throw error;
  return data.map(toJob);
}

// RLS: yönetici veya (owner_id = kendisi olacak şekilde) herhangi bir kullanıcı.
// Yönetici olmayanlarda owner_id, puan ve tarih veritabanı tetikleyicisiyle atanır.
export async function createJob(job: NewJob): Promise<Job> {
  const { data, error } = await getSupabase()
    .from("jobs")
    .insert({
      title: job.title,
      company: job.company,
      location: job.location,
      pay: job.pay,
      rating: job.rating,
      reviews: job.reviews,
      category: job.category,
      work_type: job.workType,
      distance_km: job.distanceKm,
      hours: job.hours,
      date_label: job.date,
      difficulty: job.difficulty,
      description: job.description,
      cover_image_url: job.coverImageUrl ?? null,
      gallery_urls: job.galleryUrls ?? [],
      // 0015 sütunları yalnızca verildiyse gönderilir (eski şemada da ilan açılabilsin).
      ...(job.startsAt !== undefined ? { starts_at: job.startsAt } : {}),
      ...(job.endsAt !== undefined ? { ends_at: job.endsAt } : {}),
      ...(job.capacity !== undefined ? { capacity: job.capacity } : {}),
    })
    .select("*")
    .single();
  if (error) throw error;
  return toJob(data);
}

// İlan düzenleme (RLS: yalnızca sahibi). Firma/kategori/konum işletmeden gelir; iş kaydı olan ilanda
// ücret/tarih/saat, kontenjan ve yayına alma kuralları veritabanında denetlenir (0015).
export async function updateJob(id: number, patch: JobPatch): Promise<Job> {
  const row: Database["public"]["Tables"]["jobs"]["Update"] = {};
  if (patch.title !== undefined) row.title = patch.title;
  if (patch.description !== undefined) row.description = patch.description;
  if (patch.pay !== undefined) row.pay = patch.pay;
  if (patch.workType !== undefined) row.work_type = patch.workType;
  if (patch.hours !== undefined) row.hours = patch.hours;
  if (patch.date !== undefined) row.date_label = patch.date;
  if (patch.difficulty !== undefined) row.difficulty = patch.difficulty;
  if (patch.startsAt !== undefined) row.starts_at = patch.startsAt;
  if (patch.endsAt !== undefined) row.ends_at = patch.endsAt;
  if (patch.capacity !== undefined) row.capacity = patch.capacity;
  if (patch.isActive !== undefined) row.is_active = patch.isActive;
  const { data, error } = await getSupabase().from("jobs").update(row).eq("id", id).select("*");
  if (error) throw error;
  if (data.length === 0) throw new Error("İlan güncellenemedi (bulunamadı veya yetki yok).");
  return toJob(data[0]);
}

// Çalışma tarihi geçmiş mi (0015)? Zaman damgası yoksa (eski ilanlar) geçmemiş sayılır.
export function isJobExpired(job: Pick<Job, "startsAt" | "endsAt">, now = Date.now()): boolean {
  const end = job.endsAt ? Date.parse(job.endsAt) : job.startsAt ? Date.parse(job.startsAt) + 12 * 3600_000 : NaN;
  return Number.isFinite(end) && end < now;
}

// Veritabanı doğrulama mesajları (22023) olduğu gibi gösterilir.
export function jobErrorMessage(error: unknown, fallback: string): string {
  if (isSchemaOutdatedError(error)) return "Bu işlem için 0015 migration'ı gerekli";
  const e = error as { code?: string; message?: string } | null;
  if (e?.code === "22023" && e.message) return e.message;
  if (e?.code === "23514") return "Bilgileri kontrol et: bitiş saati başlangıçtan sonra, kontenjan 1–100 olmalı.";
  if (e?.code === "42501") return "Bu ilanı düzenleme yetkin yok.";
  return fallback;
}

// RLS yetkisiz güncellemeyi hata vermeden 0 satıra indirger; bu yüzden dönen satır kontrol edilir.
export async function setJobActive(id: number, isActive: boolean): Promise<Job> {
  const { data, error } = await getSupabase().from("jobs").update({ is_active: isActive }).eq("id", id).select("*");
  if (error) throw error;
  if (data.length === 0) throw new Error("İlan güncellenemedi (bulunamadı veya yetki yok).");
  return toJob(data[0]);
}

// RLS yetkisiz silmeyi hata vermeden 0 satıra indirger; bu yüzden etkilenen satır kontrol edilir.
export async function deleteJob(id: number): Promise<void> {
  const { data, error } = await getSupabase().from("jobs").delete().eq("id", id).select("id");
  if (error) throw error;
  if (data.length === 0) throw new Error("İlan silinemedi (bulunamadı veya yetki yok).");
}

// Mesajı doğrudan kullanıcıya gösterilebilecek yükleme hataları.
export class JobImageError extends Error {}

// 0005'teki bucket'ın kabul ettiği türler.
const DIRECT_UPLOAD_TYPES: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" };

// crypto.randomUUID yalnızca güvenli bağlamda (HTTPS / localhost) vardır; telefondan yerel ağ IP'siyle
// (http://192.168.x.x) açıldığında tanımsızdır. getRandomValues her bağlamda çalışır.
function randomId(): string {
  if (typeof crypto.randomUUID === "function") return crypto.randomUUID();
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
}

// Görsel küçültülüp <kullanıcı id>/<rastgele>.jpg yoluna yüklenir; herkese açık URL döner.
// Storage politikaları yalnızca kullanıcının kendi klasörüne yazmaya izin verir.
export async function uploadJobImage(ownerId: string, file: File): Promise<string> {
  let body: Blob = file;
  let contentType = file.type;
  let ext = DIRECT_UPLOAD_TYPES[file.type];
  try {
    body = await compressImage(file);
    contentType = "image/jpeg";
    ext = "jpg";
  } catch {
    // Tarayıcının çözemediği biçimler (ör. HEIC): bucket'ın kabul ettiği bir türse olduğu gibi yüklenir.
    if (!ext) throw new JobImageError("Bu görsel biçimi desteklenmiyor. JPG, PNG veya WEBP seçin.");
  }
  const path = `${ownerId}/${randomId()}.${ext}`;
  const storage = getSupabase().storage.from(IMAGE_BUCKET);
  const { error } = await storage.upload(path, body, { contentType, cacheControl: "31536000", upsert: false });
  if (error) {
    if (/bucket not found/i.test(error.message)) throw new JobImageError("Görsel deposu bulunamadı: SQL Editor'de 0005 migration'ını çalıştırın.");
    if (/exceeded|too large|maximum allowed size/i.test(error.message)) throw new JobImageError("Görsel 5 MB sınırını aşıyor.");
    throw error;
  }
  return storage.getPublicUrl(path).data.publicUrl;
}

const PUBLIC_PREFIX = `/storage/v1/object/public/${IMAGE_BUCKET}/`;

function toStoragePath(url: string): string | null {
  const i = url.indexOf(PUBLIC_PREFIX);
  return i === -1 ? null : decodeURIComponent(url.slice(i + PUBLIC_PREFIX.length));
}

// En iyi çaba: ilan silinince veya yükleme iptal edilince artık kullanılmayan görselleri kaldırır.
export async function removeJobImages(urls: string[]): Promise<void> {
  const paths = urls.map(toStoragePath).filter((p): p is string => !!p);
  if (paths.length === 0) return;
  const { error } = await getSupabase().storage.from(IMAGE_BUCKET).remove(paths);
  if (error) throw error;
}
