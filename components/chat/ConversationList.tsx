import { useState } from "react";
import { MessageCircle, Search, X } from "lucide-react";
import type { Conversation } from "@/types";
import { COLORS } from "@/lib/theme";
import { Avatar } from "@/components/ui/Avatar";

// İşçi "Mesajlar" ekranı ve işveren "Mesajlar" sekmesinde ortak arama + konuşma listesi.
export function ConversationList({
  conversations,
  loading,
  error,
  emptyText,
  onOpen,
}: {
  conversations: Conversation[];
  loading: boolean;
  error?: string | null;
  emptyText: string;
  onOpen: (c: Conversation) => void;
}) {
  const [query, setQuery] = useState("");
  const q = query.trim().toLocaleLowerCase("tr-TR");
  const filtered = conversations.filter(
    (c) => c.displayName.toLocaleLowerCase("tr-TR").includes(q) || (c.jobTitle ?? "").toLocaleLowerCase("tr-TR").includes(q),
  );

  return (
    <div className="flex flex-col">
      <div className="flex items-center gap-2 rounded-xl px-4 py-3 border" style={{ background: COLORS.white, borderColor: COLORS.border }}>
        <Search size={16} color={COLORS.textLight} />
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Ara..."
          aria-label="Konuşmalarda ara"
          className="flex-1 outline-none bg-transparent min-w-0"
          style={{ fontFamily: "Poppins", fontSize: 13, color: COLORS.secondary, border: "none" }}
        />
        {query && (
          <button onClick={() => setQuery("")} aria-label="Aramayı temizle" className="flex-shrink-0 cursor-pointer">
            <X size={14} color={COLORS.textLight} />
          </button>
        )}
      </div>

      <div className="mt-4">
        {loading ? (
          <div className="flex flex-col gap-2" role="status" aria-busy="true">
            <span className="sr-only">Mesajlar yükleniyor…</span>
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className="h-[68px] rounded-2xl border motion-safe:animate-pulse" style={{ background: COLORS.white, borderColor: COLORS.border }} />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="flex flex-col items-center text-center mt-8 px-4">
            <div className="w-14 h-14 rounded-full flex items-center justify-center mb-3 border" style={{ background: COLORS.white, borderColor: COLORS.border }}>
              {q ? <Search size={22} color={COLORS.textLight} /> : <MessageCircle size={22} color={COLORS.textLight} />}
            </div>
            <div style={{ fontFamily: "Poppins", fontWeight: 600, fontSize: 13, color: COLORS.secondary }}>
              {q ? "Sonuç bulunamadı" : error ? "Mesajlar yüklenemedi" : "Henüz mesajın yok"}
            </div>
            {!q && (
              <div style={{ fontFamily: "Poppins", fontSize: 12, color: error ? "#EF4444" : COLORS.textLight, marginTop: 4, lineHeight: 1.5 }}>
                {error || emptyText}
              </div>
            )}
          </div>
        ) : (
          filtered.map((c) => {
            const unread = c.unreadCount > 0;
            return (
              <button
                key={c.id}
                onClick={() => onOpen(c)}
                className="w-full rounded-2xl p-3 flex items-center gap-3 text-left mb-2 cursor-pointer border"
                style={{ background: COLORS.white, borderColor: COLORS.border }}
              >
                <Avatar name={c.displayName} photo={c.otherAvatar} size={44} fontSize={15} />
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    <span className="truncate" style={{ fontFamily: "Poppins", fontWeight: unread ? 700 : 600, fontSize: 13, color: COLORS.secondary }}>
                      {c.displayName}
                    </span>
                    <span className="flex-shrink-0" style={{ fontFamily: "Poppins", fontSize: 10, color: unread ? COLORS.success : COLORS.textLight, fontWeight: unread ? 600 : 400 }}>
                      {c.time}
                    </span>
                  </div>
                  {c.jobTitle && (
                    <div className="truncate" style={{ fontFamily: "Poppins", fontSize: 10, color: COLORS.textLight }}>
                      {c.jobTitle}
                    </div>
                  )}
                  <div className="flex items-center justify-between gap-2 mt-0.5">
                    <span
                      className="truncate min-w-0"
                      style={{ fontFamily: "Poppins", fontWeight: unread ? 600 : 400, fontSize: 12, color: unread ? COLORS.secondary : COLORS.muted }}
                    >
                      {c.lastMessage ? `${c.lastMessageMine ? "Sen: " : ""}${c.lastMessage}` : "Henüz mesaj yok"}
                    </span>
                    {unread && (
                      <span
                        className="min-w-[18px] h-[18px] px-1 rounded-full flex items-center justify-center flex-shrink-0"
                        style={{ background: COLORS.success, color: "#FFFFFF", fontFamily: "Poppins", fontWeight: 700, fontSize: 9 }}
                      >
                        {c.unreadCount > 9 ? "9+" : c.unreadCount}
                      </span>
                    )}
                  </div>
                </div>
              </button>
            );
          })
        )}
      </div>
    </div>
  );
}
