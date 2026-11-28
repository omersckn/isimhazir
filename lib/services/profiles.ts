import { getSupabase } from "@/lib/supabase/client";
import type { Database, ProfileRow } from "@/types/database";
import type { ProfilePatch, UserProfile } from "@/types";
import { assertValidBirthDate } from "@/lib/age";

type ProfileUpdate = Database["public"]["Tables"]["profiles"]["Update"];

function toProfile(row: ProfileRow): UserProfile {
  return {
    id: row.id,
    email: row.email,
    name: row.name,
    phone: row.phone,
    bio: row.bio,
    avatar: row.avatar,
    headline: row.headline ?? "",
    location: row.location ?? "",
    birthDate: row.birth_date ?? null,
    skills: row.skills,
    role: row.role,
    accountType: row.account_type === "employer" ? "employer" : "worker",
    verified: row.verified,
    balance: row.balance,
    unlockedBadgeIds: row.unlocked_badge_ids,
    showcasedBadgeIds: row.showcased_badge_ids,
  };
}

// Tanımsız alanlar istek gövdesine girmez.
function toUpdate(patch: ProfilePatch): ProfileUpdate {
  return {
    name: patch.name,
    phone: patch.phone,
    bio: patch.bio,
    avatar: patch.avatar,
    headline: patch.headline,
    location: patch.location,
    birth_date: patch.birthDate,
    skills: patch.skills,
    role: patch.role,
    verified: patch.verified,
    balance: patch.balance,
    unlocked_badge_ids: patch.unlockedBadgeIds,
    showcased_badge_ids: patch.showcasedBadgeIds,
  };
}

export async function getProfile(id: string): Promise<UserProfile> {
  const { data, error } = await getSupabase().from("profiles").select("*").eq("id", id).single();
  if (error) throw error;
  return toProfile(data);
}

// RLS gereği herkesi yalnızca yönetici görebilir; diğerleri tek satır (kendisi) alır.
export async function listProfiles(): Promise<UserProfile[]> {
  const { data, error } = await getSupabase().from("profiles").select("*").order("created_at");
  if (error) throw error;
  return data.map(toProfile);
}

export async function updateProfile(id: string, patch: ProfilePatch): Promise<UserProfile> {
  // Doğum tarihi silinemez ve 18 yaş altına / geçersiz tarihe çekilemez (veritabanı da reddeder, 0019).
  if (patch.birthDate !== undefined) assertValidBirthDate(patch.birthDate ?? "");
  const { data, error } = await getSupabase().from("profiles").update(toUpdate(patch)).eq("id", id).select("*").single();
  if (error) throw error;
  return toProfile(data);
}

// 0014: kayıtlı IBAN gerekir; çekim kaydedilir ve referans döner (simülasyon, gerçek transfer yok).
export async function withdrawBalance(accountId?: number): Promise<string | null> {
  const { data, error } = await getSupabase().rpc("withdraw_balance", accountId ? { p_account_id: accountId } : {});
  if (error) throw error;
  return (data as string | null) ?? null;
}
