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
