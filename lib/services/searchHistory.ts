import { getSupabase } from "@/lib/supabase/client";
import type { SearchEntry } from "@/types";

// ---------------------------------------------------------------------------
// Kalıcı arama geçmişi (0015): kullanıcı başına en fazla 15 kayıt, aynı arama üste taşınır.
// Yazma record_search RPC'siyle (normalleştirme ve üst sınır sunucuda); okuma/silme RLS ile yalnızca sahibine.
// ---------------------------------------------------------------------------

export const MAX_SEARCH_HISTORY = 15;

export async function listSearchHistory(userId: string): Promise<SearchEntry[]> {
  const { data, error } = await getSupabase()
    .from("search_history")
    .select("id, query")
    .eq("user_id", userId)
    .order("searched_at", { ascending: false })
    .limit(MAX_SEARCH_HISTORY);
  if (error) throw error;
  return data.map((r) => ({ id: r.id, query: r.query }));
}

export async function recordSearch(query: string): Promise<void> {
  const { error } = await getSupabase().rpc("record_search", { p_query: query });
  if (error) throw error;
}

export async function deleteSearch(userId: string, id: number): Promise<void> {
  const { error } = await getSupabase().from("search_history").delete().eq("id", id).eq("user_id", userId);
  if (error) throw error;
}

// "Son aramaları sil": kullanıcının tüm kayıtları silinir (boş satır kalmaz).
export async function clearSearchHistory(userId: string): Promise<void> {
  const { error } = await getSupabase().from("search_history").delete().eq("user_id", userId);
  if (error) throw error;
}

// İstemci tarafı tekilleştirme (sunucu ile aynı kural): büyük/küçük harf ve boşluk farkı yok sayılır.
export const searchKey = (q: string) => q.trim().replace(/\s+/g, " ").toLocaleLowerCase("tr-TR");
