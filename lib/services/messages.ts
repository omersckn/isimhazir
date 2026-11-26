import { getSupabase } from "@/lib/supabase/client";
import type { ConversationSummaryRow, MessageRow } from "@/types/database";
import type { ChatMessage, Conversation } from "@/types";

const MESSAGE_LIMIT = 500;
export const MAX_MESSAGE_LENGTH = 2000;

// Konuşma listesindeki zaman etiketi: bugünse saat, dünse "Dün", daha eskiyse "12 Kasım".
export function formatChatTime(iso: string | null, now = new Date()): string {
  if (!iso) return "";
  const date = new Date(iso);
  const sameDay = (a: Date, b: Date) => a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
  if (sameDay(date, now)) return date.toLocaleTimeString("tr-TR", { hour: "2-digit", minute: "2-digit" });
  const yesterday = new Date(now);
  yesterday.setDate(now.getDate() - 1);
  if (sameDay(date, yesterday)) return "Dün";
  return date.toLocaleDateString("tr-TR", { day: "numeric", month: "long" });
}

function toConversation(row: ConversationSummaryRow, userId: string): Conversation {
  const viewerIsWorker = row.worker_id === userId;
  return {
    id: row.id,
    jobId: row.job_id,
    jobTitle: row.job_title,
    workerId: row.worker_id,
    employerId: row.employer_id,
    otherId: row.other_id,
    displayName: (viewerIsWorker && row.job_company?.trim()) || row.other_name,
    otherAvatar: row.other_avatar,
    lastMessage: row.last_body,
    lastMessageMine: !!row.last_sender_id && row.last_sender_id === userId,
    lastMessageAt: row.last_at,
    time: formatChatTime(row.last_at),
    unreadCount: row.unread_count,
  };
}

function toMessage(row: MessageRow): ChatMessage {
  return {
    id: row.id,
    conversationId: row.conversation_id,
    senderId: row.sender_id,
    body: row.body,
    readAt: row.read_at,
    createdAt: row.created_at,
  };
}

async function fetchConversation(id: number, userId: string): Promise<Conversation> {
  const { data, error } = await getSupabase().rpc("list_my_conversations", { p_conversation_id: id });
  if (error) throw error;
  const row = (data as ConversationSummaryRow[])[0];
  if (!row) throw new Error("Konuşma bulunamadı.");
  return toConversation(row, userId);
}

// İşçi + işveren + ilan (veya ilansız) için tek konuşma vardır: varsa getirilir, yoksa açılır.
// RLS: işçi yalnızca aktif ilanın sahibiyle, işveren yalnızca işçi hesaplarıyla konuşma açabilir.
export async function getOrCreateConversation(input: {
  userId: string;
  jobId: number | null;
  workerId: string;
  employerId: string;
}): Promise<Conversation> {
  const supabase = getSupabase();
  const findExisting = async () => {
    let query = supabase.from("conversations").select("id").eq("worker_id", input.workerId).eq("employer_id", input.employerId);
    query = input.jobId === null ? query.is("job_id", null) : query.eq("job_id", input.jobId);
    const { data, error } = await query.maybeSingle();
    if (error) throw error;
    return data?.id ?? null;
  };

  let id = await findExisting();
  if (id === null) {
    const { data, error } = await supabase
      .from("conversations")
      .insert({ job_id: input.jobId, worker_id: input.workerId, employer_id: input.employerId })
      .select("id")
      .single();
    if (error) {
      // Aynı anda başka bir sekmeden açılmış (unique ihlali): mevcut olanı kullan.
      if (error.code !== "23505") throw error;
      id = await findExisting();
      if (id === null) throw error;
    } else {
      id = data.id;
    }
  }
  return fetchConversation(id, input.userId);
}

// Kullanıcının mesajı olan tüm konuşmaları, son mesaj ve okunmamış sayısıyla; en yeni önce.
export async function listConversations(userId: string): Promise<Conversation[]> {
  const { data, error } = await getSupabase().rpc("list_my_conversations", {});
  if (error) throw error;
  return (data as ConversationSummaryRow[]).map((row) => toConversation(row, userId));
}

// Konuşmanın son mesajları, eskiden yeniye.
export async function listMessages(conversationId: number): Promise<ChatMessage[]> {
  const { data, error } = await getSupabase()
    .from("messages")
    .select("*")
    .eq("conversation_id", conversationId)
    .order("created_at", { ascending: false })
    .order("id", { ascending: false })
    .limit(MESSAGE_LIMIT);
  if (error) throw error;
  return data.map(toMessage).reverse();
}

export async function sendMessage(conversationId: number, body: string): Promise<ChatMessage> {
  const text = body.trim().slice(0, MAX_MESSAGE_LENGTH);
  if (!text) throw new Error("Boş mesaj gönderilemez.");
  const { data, error } = await getSupabase()
    .from("messages")
    .insert({ conversation_id: conversationId, body: text })
    .select("*")
    .single();
  if (error) throw error;
  return toMessage(data);
}

// Karşı tarafın okunmamış mesajları okundu işaretlenir (zamanı sunucu belirler).
export async function markConversationRead(conversationId: number, userId: string): Promise<void> {
  const { error } = await getSupabase()
    .from("messages")
    .update({ read_at: new Date().toISOString() })
    .eq("conversation_id", conversationId)
    .neq("sender_id", userId)
    .is("read_at", null);
  if (error) throw error;
}

// Yeni mesaj / okundu değişikliklerini dinler (Realtime, RLS'e uyar). Aboneliği kapatan fonksiyonu döner.
// conversationId verilmezse kullanıcının tüm konuşmalarındaki değişiklikler gelir.
export function subscribeToMessages(onChange: () => void, conversationId?: number): () => void {
  const supabase = getSupabase();
  const channel = supabase
    .channel(`messages-${conversationId ?? "all"}-${Math.random().toString(36).slice(2)}`)
    .on(
      "postgres_changes",
      {
        event: "*",
        schema: "public",
        table: "messages",
        ...(conversationId !== undefined ? { filter: `conversation_id=eq.${conversationId}` } : {}),
      },
      () => onChange(),
    )
    .subscribe();
  return () => {
    supabase.removeChannel(channel);
  };
}
