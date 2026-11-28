import { useEffect, useRef, useState } from "react";
import { ArrowLeft, Ban, Briefcase, Calendar, Check, CheckCheck, ChevronDown, ChevronUp, Clock, Lock, MapPin, Send, Users } from "lucide-react";
import type { ChatMessage, Conversation, Job } from "@/types";
import { COLORS } from "@/lib/theme";
import { getJob } from "@/lib/services/jobs";
import { MAX_MESSAGE_LENGTH, listMessages, markConversationRead, sendMessage, subscribeToMessages } from "@/lib/services/messages";
import { Avatar } from "@/components/ui/Avatar";
import { StatusBar } from "@/components/ui/StatusBar";
import { ReportButton } from "@/components/reports/ReportSheet";
import { BlockUserButton } from "@/components/blocks/BlockUserButton";
import { BlockError, isBlockedError, refreshBlocks, unblockUser, useBlocks } from "@/lib/services/blocks";

// Realtime kapalıysa yedek yenileme aralığı.
const POLL_MS = 10000;

// Sahada sık yazılan mesajlar; dokununca taslağa eklenir (gönderilmeden önce düzenlenebilir).
const WORKER_REPLIES = [
  "Merhaba, ilan hâlâ geçerli mi?",
  "Adres ve başlangıç saatini paylaşabilir misiniz?",
  "Yoldayım, 10 dakikaya oradayım.",
  "Vardım, giriş kodunu alabilir miyim?",
  "Teşekkürler, görüşmek üzere!",
];
const EMPLOYER_REPLIES = [
  "Merhaba, başvurun için teşekkürler!",
  "Başlangıçtan 15 dakika önce işyerinde olabilir misin?",
  "Giriş kodunu sahada vereceğim.",
  "Kıyafet: siyah pantolon ve kapalı ayakkabı.",
  "İşini onayladım, emeğine sağlık!",
];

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
  // Dokunulan (karşı taraftan gelen) mesajın altında "Şikayet et" gösterilir.
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const endRef = useRef<HTMLDivElement>(null);
  // Yolda olan eski bir yükleme yanıtı, daha yeni yerel değişikliği ezmesin.
  const version = useRef(0);
  const callbacks = useRef({ onChanged, onError });
  useEffect(() => {
    callbacks.current = { onChanged, onError };
  });

  const conversationId = conversation.id;
  const isWorker = userId === conversation.workerId;
  // Engel aktifken (herhangi bir yönde) mesaj yazılamaz; veritabanı da reddeder (0020).
  const blocks = useBlocks();
  const blockedByMe = blocks.mine.has(conversation.otherId);
  const blocked = blocks.hidden.has(conversation.otherId);
  const [unblocking, setUnblocking] = useState(false);
  const unblock = async () => {
    if (unblocking) return;
    setUnblocking(true);
    try {
      await unblockUser(conversation.otherId);
    } catch (err) {
      callbacks.current.onError?.(err instanceof BlockError ? err.message : "Engel kaldırılamadı");
    } finally {
      setUnblocking(false);
    }
  };
  // Sohbetin bağlı olduğu ilanın özeti (RLS: görünmüyorsa gösterilmez).
  const [job, setJob] = useState<{ id: number; value: Job | null } | null>(null);
  const [summaryOpen, setSummaryOpen] = useState(true);
  const jobId = conversation.jobId;
  useEffect(() => {
    if (!jobId) return;
    let cancelled = false;
    getJob(jobId)
      .then((value) => {
        if (!cancelled) setJob({ id: jobId, value });
      })
      .catch(() => {
        // Özet gösterilmez.
      });
    return () => {
      cancelled = true;
    };
  }, [jobId]);
  const linkedJob = job && job.id === jobId ? job.value : null;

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
    if (!text || sending || blocked) return;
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
    } catch (err) {
      version.current += 1;
      setMessages((prev) => prev.filter((m) => m.id !== tempId));
      setDraft((d) => d || text);
      if (isBlockedError(err)) {
        // Karşı taraf engellemiş olabilir: yazma kutusu kilitlensin.
        refreshBlocks().catch(() => {});
        callbacks.current.onError?.("Bu kullanıcıyla artık mesajlaşamazsın");
      } else {
        callbacks.current.onError?.("Mesaj gönderilemedi");
      }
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
          <div className="min-w-0 flex-1">
            <div className="truncate" style={{ fontFamily: "Poppins", fontWeight: 600, fontSize: 14, color: COLORS.secondary }}>
              {conversation.displayName}
            </div>
            {conversation.jobTitle && (
              <div className="truncate" style={{ fontFamily: "Poppins", fontSize: 11, color: COLORS.muted }}>
                {conversation.jobTitle}
              </div>
            )}
          </div>
          <ReportButton
            targetType="profile"
            targetId={conversation.otherId}
            ownerId={conversation.otherId}
            subject={conversation.displayName}
            variant="icon"
          />
          <BlockUserButton
            userId={conversation.otherId}
            name={conversation.displayName}
            variant="icon"
            onError={(msg) => callbacks.current.onError?.(msg)}
          />
        </div>
      </div>

      {linkedJob && (
        <div className="flex-shrink-0 px-4 pt-3">
          <div className="rounded-2xl border" style={{ background: COLORS.white, borderColor: COLORS.border }}>
            <button
              onClick={() => setSummaryOpen((o) => !o)}
              aria-expanded={summaryOpen}
              className="w-full px-3 py-2.5 flex items-center gap-2 cursor-pointer text-left"
            >
              <Briefcase size={14} color={COLORS.primary} className="flex-shrink-0" />
              <span className="flex-1 min-w-0 truncate" style={{ fontFamily: "Poppins", fontWeight: 600, fontSize: 12, color: COLORS.secondary }}>
                {linkedJob.title} · {linkedJob.company}
              </span>
              <span className="flex-shrink-0" style={{ fontFamily: "Poppins", fontWeight: 700, fontSize: 12, color: COLORS.primary }}>
                {linkedJob.pay}
              </span>
              {summaryOpen ? <ChevronUp size={14} color={COLORS.textLight} /> : <ChevronDown size={14} color={COLORS.textLight} />}
            </button>
            {summaryOpen && (
              <div className="px-3 pb-2.5 flex flex-wrap gap-x-3 gap-y-1" style={{ fontFamily: "Poppins", fontSize: 11, color: COLORS.muted }}>
                <span className="flex items-center gap-1">
                  <Calendar size={11} /> {linkedJob.date}
                </span>
                <span className="flex items-center gap-1">
                  <Clock size={11} /> {linkedJob.hours}
                </span>
                <span className="flex items-center gap-1">
                  <MapPin size={11} /> {linkedJob.location}
                </span>
                {linkedJob.capacity > 1 && (
                  <span className="flex items-center gap-1">
                    <Users size={11} /> {linkedJob.capacity} kişi
                  </span>
                )}
                {!linkedJob.isActive && <span style={{ color: "#B45309" }}>· Yayında değil</span>}
              </div>
            )}
          </div>
        </div>
      )}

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
            const selectable = !mine && !pending;
            return (
              <div key={m.id} className="flex flex-col" style={{ alignItems: mine ? "flex-end" : "flex-start" }}>
                <div
                  onClick={selectable ? () => setSelectedId((id) => (id === m.id ? null : m.id)) : undefined}
                  role={selectable ? "button" : undefined}
                  tabIndex={selectable ? 0 : undefined}
                  aria-label={selectable ? "Mesaj seçenekleri" : undefined}
                  onKeyDown={selectable ? (e) => (e.key === "Enter" || e.key === " ") && setSelectedId((id) => (id === m.id ? null : m.id)) : undefined}
                  className={`rounded-2xl px-3.5 py-2.5${selectable ? " cursor-pointer" : ""}`}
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
                {selectable && selectedId === m.id && (
                  <div className="px-1">
                    <ReportButton targetType="message" targetId={m.id} ownerId={m.senderId} subject={m.body.slice(0, 80)} label="Mesajı şikayet et" />
                  </div>
                )}
              </div>
            );
          })
        )}
        <div ref={endRef} />
      </div>

      {blocked && (
        <div
          role="status"
          className="flex-shrink-0 px-4 py-3 border-t flex items-center gap-2.5"
          style={{ paddingBottom: "calc(0.75rem + env(safe-area-inset-bottom, 0px))", background: COLORS.white, borderColor: COLORS.border }}
        >
          {blockedByMe ? <Ban size={16} color="#EF4444" className="flex-shrink-0" /> : <Lock size={16} color={COLORS.textLight} className="flex-shrink-0" />}
          <span className="flex-1 min-w-0" style={{ fontFamily: "Poppins", fontSize: 12, color: COLORS.muted, lineHeight: 1.5 }}>
            {blockedByMe ? `${conversation.displayName} adlı kullanıcıyı engelledin. Mesaj gönderemezsiniz.` : "Bu sohbete artık mesaj gönderilemiyor."}
          </span>
          {blockedByMe && (
            <button
              onClick={unblock}
              disabled={unblocking}
              className="px-3 py-1.5 rounded-full border cursor-pointer disabled:cursor-not-allowed flex-shrink-0"
              style={{ background: COLORS.white, borderColor: COLORS.border, fontFamily: "Poppins", fontWeight: 600, fontSize: 11, color: COLORS.primary, opacity: unblocking ? 0.6 : 1 }}
            >
              {unblocking ? "…" : "Engeli Kaldır"}
            </button>
          )}
        </div>
      )}

      {/* Hızlı yanıtlar: taslağa eklenir, gönderilmeden düzenlenebilir. */}
      {!draft && !blocked && (
        <div className="flex-shrink-0 overflow-x-auto no-scrollbar border-t" style={{ background: COLORS.white, borderColor: COLORS.border }}>
          <div className="flex gap-1.5 px-3 pt-2.5" style={{ width: "max-content" }}>
            {(isWorker ? WORKER_REPLIES : EMPLOYER_REPLIES).map((text) => (
              <button
                key={text}
                onClick={() => setDraft(text)}
                className="px-3 py-1.5 rounded-full border cursor-pointer whitespace-nowrap"
                style={{ background: COLORS.bg, borderColor: COLORS.border, fontFamily: "Poppins", fontSize: 11, color: COLORS.secondary }}
              >
                {text}
              </button>
            ))}
          </div>
        </div>
      )}

      {!blocked && (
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
      )}
    </div>
  );
}
