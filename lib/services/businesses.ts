import { getSupabase } from "@/lib/supabase/client";
import type { BusinessRow } from "@/types/database";
import type { Business, BusinessInput } from "@/types";

// ---------------------------------------------------------------------------
// İşletme profili (0012): her işveren hesabının tek işletmesi.
// Görseller ilan görselleriyle aynı bucket'ta, sahibin klasöründe tutulur (uploadJobImage).
// ---------------------------------------------------------------------------

export const MAX_BUSINESS_GALLERY = 8;

function toBusiness(row: BusinessRow): Business {
  return {
    id: row.id,
    ownerId: row.owner_id,
    name: row.name,
    businessType: row.business_type,
    category: row.category,
    location: row.location,
    address: row.address,
    description: row.description,
    logoUrl: row.logo_url,
    coverUrl: row.cover_url,
    galleryUrls: row.gallery_urls ?? [],
    latitude: row.latitude ?? null,
    longitude: row.longitude ?? null,
  };
}

// İşletme bilgileri oturum açan herkese açıktır (ilan detayı, değerlendirmeler).
export async function getBusinessByOwner(ownerId: string): Promise<Business | null> {
  const { data, error } = await getSupabase().from("businesses").select("*").eq("owner_id", ownerId).maybeSingle();
  if (error) throw error;
  return data ? toBusiness(data) : null;
}

function toRow(input: BusinessInput) {
  return {
    name: input.name.trim().slice(0, 120),
    business_type: input.businessType.trim().slice(0, 60),
    category: input.category,
    location: input.location.trim().slice(0, 120),
    address: input.address.trim().slice(0, 200),
    description: input.description.trim().slice(0, 4000),
    logo_url: input.logoUrl,
    cover_url: input.coverUrl,
    gallery_urls: input.galleryUrls.slice(0, MAX_BUSINESS_GALLERY),
    // 0015 öncesi şemada sütun yoktur: koordinat yalnızca biliniyorsa gönderilir.
    ...(input.latitude !== null && input.longitude !== null ? { latitude: input.latitude, longitude: input.longitude } : {}),
  };
}

// İşletme yoksa oluşturur, varsa günceller. owner_id veritabanında auth.uid() ile atanır;
// owner_id benzersiz olduğundan ikinci bir işletme açılamaz.
export async function saveMyBusiness(existing: Business | null, input: BusinessInput): Promise<Business> {
  const supabase = getSupabase();
  if (existing) {
    const { data, error } = await supabase.from("businesses").update(toRow(input)).eq("id", existing.id).select("*");
    if (error) throw error;
    if (data.length === 0) throw new Error("İşletme güncellenemedi (bulunamadı veya yetki yok).");
    return toBusiness(data[0]);
  }
  const { data, error } = await supabase.from("businesses").insert(toRow(input)).select("*").single();
  if (error) throw error;
  return toBusiness(data);
}

// İşletmenin tüm görselleri: ilan silinirken bu dosyalar depodan kaldırılmamalı.
export function businessImageUrls(business: Business | null): string[] {
  if (!business) return [];
  return [business.logoUrl, business.coverUrl, ...business.galleryUrls].filter((u): u is string => !!u);
}

// Sunucudaki doğrulama mesajları (22023) olduğu gibi gösterilir.
export function businessErrorMessage(error: unknown, fallback: string): string {
  const e = error as { code?: string; message?: string } | null;
  if (e?.code === "23505") return "Hesabına zaten bir işletme bağlı; yalnızca onu düzenleyebilirsin.";
  if (e?.code === "23514") return "Bilgileri kontrol et: işletme adı ve konum en az 2 karakter olmalı.";
  if (e?.code === "42501") return "İşletme profili yalnızca işveren hesaplarında açılabilir.";
  if (e?.code === "22023" && e.message) return e.message;
  return fallback;
}
