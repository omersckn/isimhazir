import { getSupabase } from "@/lib/supabase/client";
import { formatRelativeTime } from "@/lib/utils";
import type { NotificationRow } from "@/types/database";
import type { AppNotification } from "@/types";

const LIMIT = 100;

function toNotification(row: NotificationRow, readIds: Set<number>): AppNotification {
  return {
    id: row.id,
    type: row.type,
    title: row.title,
    desc: row.body,
    time: formatRelativeTime(row.created_at),
    target: row.target_user_id ?? "all",
    unread: !readIds.has(row.id),
    isSystem: row.type === "system",
  };
}

// Genel duyurular + kullanıcıya özel bildirimler.
// RLS yöneticiye herkesinkini gösterdiği için hedef ayrıca süzülür.
export async function listMyNotifications(userId: string): Promise<AppNotification[]> {
  const supabase = getSupabase();
  const [notifs, reads] = await Promise.all([
    supabase
      .from("notifications")
      .select("*")
      .or(`target_user_id.is.null,target_user_id.eq.${userId}`)
      .order("created_at", { ascending: false })
      .limit(LIMIT),
    // RLS: yalnızca kendi okuma kayıtları döner.
    supabase.from("notification_reads").select("notification_id").eq("user_id", userId),
  ]);
  if (notifs.error) throw notifs.error;
  if (reads.error) throw reads.error;
  const readIds = new Set(reads.data.map((r) => r.notification_id));
  return notifs.data.map((row) => toNotification(row, readIds));
}

// Zaten okunmuş olanlar sessizce atlanır (ON CONFLICT DO NOTHING; yalnızca insert yetkisi gerekir).
// RLS, user_id'nin oturumdaki kullanıcı olmasını zorunlu kılar.
export async function markNotificationsRead(userId: string, ids: number[]): Promise<void> {
  if (ids.length === 0) return;
  const { error } = await getSupabase()
    .from("notification_reads")
    .upsert(
      ids.map((id) => ({ notification_id: id, user_id: userId })),
      { onConflict: "notification_id,user_id", ignoreDuplicates: true },
    );
  if (error) throw error;
}

// Yeni bildirimleri anlık dinler (Realtime, RLS'e uyar; 0015 notifications'ı yayına ekler).
// Başvuru ve iş kaydı değişiklikleri bildirim ürettiği için çağıran taraf bu olayla ilgili listeleri yeniler.
// Kısa aralıkta gelen olaylar tek çağrıda birleştirilir. Aboneliği kapatan fonksiyonu döner.
export function subscribeToNotifications(
  userId: string,
  onNotification: (n: { type: string; title: string }) => void,
  debounceMs = 400,
): () => void {
  const supabase = getSupabase();
  let timer: ReturnType<typeof setTimeout> | null = null;
  let pending: { type: string; title: string }[] = [];
  let closed = false;
  const flush = () => {
    timer = null;
    if (closed) return;
    const batch = pending;
    pending = [];
    // Aynı türden birden fazla olay tek yenilemeye yeter.
    const seen = new Set<string>();
    for (const n of batch) {
      if (seen.has(n.type)) continue;
      seen.add(n.type);
      onNotification(n);
    }
  };
  const channel = supabase
    .channel(`notifications-${userId}-${Math.random().toString(36).slice(2)}`)
    .on("postgres_changes", { event: "INSERT", schema: "public", table: "notifications" }, (payload) => {
      const row = payload.new as Partial<NotificationRow>;
      // RLS yöneticiye herkesinkini gösterir: yalnızca kendine ve genel duyurulara tepki ver.
      if (row.target_user_id && row.target_user_id !== userId) return;
      pending.push({ type: row.type ?? "system", title: row.title ?? "" });
      if (!timer) timer = setTimeout(flush, debounceMs);
    })
    .subscribe();
  return () => {
    closed = true;
    if (timer) clearTimeout(timer);
    supabase.removeChannel(channel);
  };
}

// RLS: yalnızca yönetici. target: "all" veya kullanıcı id'si.
export async function sendSystemNotification(input: { title: string; body: string; target: string }): Promise<AppNotification> {
  const { data, error } = await getSupabase()
    .from("notifications")
    .insert({
      type: "system",
      title: input.title,
      body: input.body,
      target_user_id: input.target === "all" ? null : input.target,
    })
    .select("*")
    .single();
  if (error) throw error;
  return toNotification(data, new Set());
}
