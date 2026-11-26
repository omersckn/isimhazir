import { useEffect, useRef, useState } from "react";
import { ArrowLeft, Check, CheckCheck, Send } from "lucide-react";
import type { ChatMessage, Conversation } from "@/types";
import { COLORS } from "@/lib/theme";
import { MAX_MESSAGE_LENGTH, listMessages, markConversationRead, sendMessage, subscribeToMessages } from "@/lib/services/messages";
import { Avatar } from "@/components/ui/Avatar";
import { StatusBar } from "@/components/ui/StatusBar";

// Realtime kapalıysa yedek yenileme aralığı.
const POLL_MS = 10000;

const timeOf = (iso: string) => new Date(iso).toLocaleTimeString("tr-TR", { hour: "2-digit", minute: "2-digit" });

// İşçi ve işveren tarafında ortak sohbet ekranı.
export function ChatDetailScreen({
  conversation,
  userId,
  onBack,
  onChanged,
  onError,
}: {
  conversation: Conversation;
  userId: string;
  onBack: () => void;
  // Mesaj gönderildiğinde veya okunduğunda konuşma listesi/rozet yenilensin.
  onChanged?: () => void;
  onError?: (message: string) => void;
}) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [loading, setLoading] = useState(true);
  const [draft, setDraft] = useState("");
  const [sending, setSending] = useState(false);
  const endRef = useRef<HTMLDivElement>(null);
  // Yolda olan eski bir yükleme yanıtı, daha yeni yerel değişikliği ezmesin.
  const version = useRef(0);
  const callbacks = useRef({ onChanged, onError });
  useEffect(() => {
    callbacks.current = { onChanged, onError };
  });

  const conversationId = conversation.id;

  useEffect(() => {
    let cancelled = false;
    const load = () => {
      const v = version.current;
      listMessages(conversationId)
        .then((next) => {
          if (cancelled || version.current !== v) return;
          setMessages(next);
          if (next.some((m) => m.senderId !== userId && !m.readAt)) {
            markConversationRead(conversationId, userId)
              .then(() => callbacks.current.onChanged?.())
              .catch(() => {
                // Bir sonraki yüklemede tekrar denenir.
              });
          }
        })
        .catch(() => {
          if (!cancelled) callbacks.current.onError?.("Mesajlar yüklenemedi");
        })
        .finally(() => {
          if (!cancelled) setLoading(false);
        });
    };
    load();
    const unsubscribe = subscribeToMessages(load, conversationId);
    const timer = setInterval(load, POLL_MS);
    return () => {
      cancelled = true;
      unsubscribe();
      clearInterval(timer);
    };
  }, [conversationId, userId]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ block: "end" });
  }, [messages.length]);

  const send = async () => {
    const text = draft.trim();
    if (!text || sending) return;
    version.current += 1;
    // Arayüzü hemen güncelle; gönderilemezse geri al ve taslağı geri koy.
    const tempId = -Date.now();
    const temp: ChatMessage = { id: tempId, conversationId, senderId: userId, body: text, readAt: null, createdAt: new Date().toISOString() };
    setMessages((prev) => [...prev, temp]);
    setDraft("");
    setSending(true);
    try {
      const saved = await sendMessage(conversationId, text);
      version.current += 1;
      setMessages((prev) => [...prev.filter((m) => m.id !== tempId && m.id !== saved.id), saved]);
      callbacks.current.onChanged?.();
    } catch {
      version.current += 1;
      setMessages((prev) => prev.filter((m) => m.id !== tempId));
      setDraft((d) => d || text);
      callbacks.current.onError?.("Mesaj gönderilemedi");
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="w-full h-full flex flex-col" style={{ background: COLORS.bg }}>
      <div className="flex-shrink-0 border-b" style={{ background: COLORS.white, borderColor: COLORS.border }}>
        <StatusBar />
        <div className="px-4 pb-3 flex items-center gap-3">
          <button onClick={onBack} aria-label="Geri" className="w-9 h-9 rounded-full flex items-center justify-center flex-shrink-0 cursor-pointer" style={{ background: COLORS.bg }}>
            <ArrowLeft size={18} color={COLORS.secondary} />
          </button>
          <Avatar name={conversation.displayName} photo={conversation.otherAvatar} size={36} fontSize={13} />
          <div className="min-w-0">
            <div className="truncate" style={{ fontFamily: "Poppins", fontWeight: 600, fontSize: 14, color: COLORS.secondary }}>
              {conversation.displayName}
            </div>
            {conversation.jobTitle && (
              <div className="truncate" style={{ fontFamily: "Poppins", fontSize: 11, color: COLORS.muted }}>
                {conversation.jobTitle}
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto px-4 py-4 flex flex-col gap-2.5">
        {loading ? (
          <div className="flex flex-col gap-2.5" role="status" aria-busy="true">
            <span className="sr-only">Mesajlar yükleniyor…</span>
            {[0, 1, 2].map((i) => (
              <div key={i} className="flex" style={{ justifyContent: i % 2 ? "flex-end" : "flex-start" }}>
                <div className="h-10 rounded-2xl motion-safe:animate-pulse" style={{ width: "55%", background: COLORS.white, boxShadow: "0 1px 3px rgba(0,0,0,0.06)" }} />
              </div>
            ))}
          </div>
        ) : messages.length === 0 ? (
          <div className="flex-1 flex items-center justify-center px-8 text-center">
            <span style={{ fontFamily: "Poppins", fontSize: 12, color: COLORS.textLight, lineHeight: 1.6 }}>
              Henüz mesaj yok. {conversation.displayName} ile sohbete başlamak için bir mesaj gönderin.
            </span>
          </div>
        ) : (
          messages.map((m) => {
            const mine = m.senderId === userId;
            const pending = m.id < 0;
            return (
              <div key={m.id} className="flex" style={{ justifyContent: mine ? "flex-end" : "flex-start" }}>
                <div
                  className="rounded-2xl px-3.5 py-2.5"
                  style={{
                    maxWidth: "75%",
                    background: mine ? COLORS.primary : COLORS.white,
                    color: mine ? "#FFFFFF" : COLORS.secondary,
                    borderBottomRightRadius: mine ? 4 : 16,
                    borderBottomLeftRadius: mine ? 16 : 4,
                    boxShadow: mine ? "none" : "0 1px 3px rgba(0,0,0,0.06)",
                    opacity: pending ? 0.7 : 1,
                    fontFamily: "Poppins",
                    fontWeight: 400,
                    fontSize: 13,
                    lineHeight: 1.5,
                  }}
                >
                  <div style={{ whiteSpace: "pre-wrap", overflowWrap: "anywhere" }}>{m.body}</div>
                  <div className="flex items-center justify-end gap-1 mt-0.5" style={{ fontSize: 9, opacity: 0.75 }}>
                    <span>{timeOf(m.createdAt)}</span>
                    {mine && !pending && (m.readAt ? <CheckCheck size={11} aria-label="Okundu" /> : <Check size={11} aria-label="Gönderildi" />)}
                  </div>
                </div>
              </div>
            );
          })
        )}
        <div ref={endRef} />
      </div>

      <div className="flex-shrink-0 px-3 py-3 flex items-center gap-2 border-t" style={{ paddingBottom: "calc(0.75rem + env(safe-area-inset-bottom, 0px))", background: COLORS.white, borderColor: COLORS.border }}>
        <input
          value={draft}
          onChange={(e) => setDraft(e.target.value.slice(0, MAX_MESSAGE_LENGTH))}
          onKeyDown={(e) => e.key === "Enter" && !e.nativeEvent.isComposing && e.keyCode !== 229 && send()}
          placeholder="Mesaj yaz..."
          aria-label="Mesaj"
          className="flex-1 min-w-0 rounded-full px-4 py-2.5 outline-none"
          style={{ background: COLORS.bg, fontFamily: "Poppins", fontSize: 13, color: COLORS.secondary, border: "none" }}
        />
        <button
          onClick={send}
          disabled={!draft.trim() || sending}
          aria-label="Gönder"
          className="w-10 h-10 rounded-full flex items-center justify-center flex-shrink-0 cursor-pointer disabled:cursor-not-allowed"
          style={{ background: COLORS.primary, opacity: !draft.trim() || sending ? 0.6 : 1 }}
        >
          <Send size={16} color="#FFFFFF" />
        </button>
      </div>
    </div>
  );
}
