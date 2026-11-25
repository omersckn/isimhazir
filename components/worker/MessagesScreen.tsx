import { useState } from "react";
import { Search, Bell, X } from "lucide-react";
import { COLORS } from "@/lib/theme";
import { MESSAGES } from "@/data/messages";
import { BottomNav } from "@/components/ui/BottomNav";
import { StatusBar } from "@/components/ui/StatusBar";

export function MessagesScreen({ onNavigate, onOpenChat, unreadCount }: any) {
  const [query, setQuery] = useState("");
  const filtered = MESSAGES.filter((m) => m.name.toLocaleLowerCase("tr-TR").includes(query.trim().toLocaleLowerCase("tr-TR")));

  return (
    <div className="w-full h-full flex flex-col relative" style={{ background: COLORS.bg }}>
      <StatusBar />
      <div className="px-6 pt-3 flex items-center justify-between">
        <div style={{ fontFamily: "Poppins", fontWeight: 700, fontSize: 20, color: COLORS.secondary }}>Mesajlar</div>
        <button
          onClick={() => onNavigate("alerts")}
          className="w-9 h-9 rounded-full flex items-center justify-center cursor-pointer border relative"
          style={{ background: COLORS.white, borderColor: COLORS.border }}
        >
          <Bell size={16} color={COLORS.secondary} />
          {unreadCount > 0 && (
            <span
              className="absolute -top-1 -right-1 min-w-[16px] h-[16px] px-1 rounded-full flex items-center justify-center"
              style={{ background: "#EF4444", color: "#FFFFFF", fontFamily: "Poppins", fontWeight: 700, fontSize: 9 }}
            >
              {unreadCount > 9 ? "9+" : unreadCount}
            </span>
          )}
        </button>
      </div>

      <div className="px-6 mt-4">
        <div className="flex items-center gap-2 rounded-xl px-4 py-3 border" style={{ background: COLORS.white, borderColor: COLORS.border }}>
          <Search size={16} color={COLORS.textLight} />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Ara..."
            className="flex-1 outline-none bg-transparent min-w-0"
            style={{ fontFamily: "Poppins", fontSize: 13, color: COLORS.secondary, border: "none" }}
          />
          {query && (
            <button onClick={() => setQuery("")} className="flex-shrink-0 cursor-pointer">
              <X size={14} color={COLORS.textLight} />
            </button>
          )}
        </div>
      </div>

      <div className="flex-1 overflow-y-auto px-6 mt-4 pb-24">
        {filtered.length === 0 ? (
          <div className="flex flex-col items-center text-center mt-8 px-4">
            <div className="w-14 h-14 rounded-full flex items-center justify-center mb-3 border" style={{ background: COLORS.white, borderColor: COLORS.border }}>
              <Search size={22} color={COLORS.textLight} />
            </div>
            <div style={{ fontFamily: "Poppins", fontWeight: 600, fontSize: 13, color: COLORS.secondary }}>Sonuç bulunamadı</div>
          </div>
        ) : (
          filtered.map((m) => (
            <button
              key={m.id}
              onClick={() => onOpenChat(m)}
              className="w-full rounded-2xl p-3 flex items-center gap-3 text-left mb-2 cursor-pointer border"
              style={{ background: COLORS.white, borderColor: COLORS.border }}
            >
              <div className="w-11 h-11 rounded-full flex items-center justify-center flex-shrink-0" style={{ background: m.color }}>
                <span style={{ fontFamily: "Poppins", fontWeight: 700, fontSize: 15, color: "#FFFFFF" }}>{m.initial}</span>
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between">
                  <span style={{ fontFamily: "Poppins", fontWeight: m.unread ? 700 : 600, fontSize: 13, color: COLORS.secondary }}>{m.name}</span>
                  <span style={{ fontFamily: "Poppins", fontSize: 10, color: COLORS.textLight }}>{m.time}</span>
                </div>
                <div className="flex items-center justify-between mt-0.5">
                  <span
                    className="truncate"
                    style={{ fontFamily: "Poppins", fontWeight: m.unread ? 600 : 400, fontSize: 12, color: m.unread ? COLORS.secondary : COLORS.muted, maxWidth: 200 }}
                  >
                    {m.preview}
                  </span>
                  {m.unread && <span className="w-2.5 h-2.5 rounded-full flex-shrink-0" style={{ background: COLORS.success }} />}
                </div>
              </div>
            </button>
          ))
        )}
      </div>

      <BottomNav active="chat" onNavigate={onNavigate} unreadCount={unreadCount} />
    </div>
  );
}
