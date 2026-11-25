import { useState } from "react";
import { ArrowLeft, Send } from "lucide-react";
import { COLORS } from "@/lib/theme";
import { StatusBar } from "@/components/ui/StatusBar";

export function ChatDetailScreen({ chat, onBack }: any) {
  const [messages, setMessages] = useState(
    chat.preview
      ? [
          { id: 1, from: "them", text: "Merhaba, yarınki etkinlik için uygun musunuz?" },
          { id: 2, from: "me", text: "Merhaba, evet uygunum. Saat kaçta başlıyoruz?" },
          { id: 3, from: "them", text: chat.preview },
        ]
      : []
  );
  const [draft, setDraft] = useState("");

  const send = () => {
    if (!draft.trim()) return;
    setMessages((prev) => [...prev, { id: prev.length + 1, from: "me", text: draft.trim() }]);
    setDraft("");
  };

  return (
    <div className="w-full h-full flex flex-col" style={{ background: COLORS.bg }}>
      <div className="flex-shrink-0 border-b" style={{ background: COLORS.white, borderColor: COLORS.border }}>
        <StatusBar />
        <div className="px-4 pb-3 flex items-center gap-3">
          <button onClick={onBack} className="w-9 h-9 rounded-full flex items-center justify-center flex-shrink-0 cursor-pointer" style={{ background: COLORS.bg }}>
            <ArrowLeft size={18} color={COLORS.secondary} />
          </button>
          <div className="w-9 h-9 rounded-full flex items-center justify-center flex-shrink-0" style={{ background: chat.color }}>
            <span style={{ fontFamily: "Poppins", fontWeight: 700, fontSize: 13, color: "#FFFFFF" }}>{chat.initial}</span>
          </div>
          <div style={{ fontFamily: "Poppins", fontWeight: 600, fontSize: 14, color: COLORS.secondary }}>{chat.name}</div>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto px-4 py-4 flex flex-col gap-2.5">
        {messages.length === 0 ? (
          <div className="flex-1 flex items-center justify-center px-8 text-center">
            <span style={{ fontFamily: "Poppins", fontSize: 12, color: COLORS.textLight, lineHeight: 1.6 }}>
              Henüz mesaj yok. {chat.name} ile sohbete başlamak için bir mesaj gönderin.
            </span>
          </div>
        ) : (
          messages.map((m) => (
            <div key={m.id} className="flex" style={{ justifyContent: m.from === "me" ? "flex-end" : "flex-start" }}>
              <div
                className="rounded-2xl px-3.5 py-2.5"
                style={{
                  maxWidth: "75%",
                  background: m.from === "me" ? COLORS.primary : COLORS.white,
                  color: m.from === "me" ? "#FFFFFF" : COLORS.secondary,
                  borderBottomRightRadius: m.from === "me" ? 4 : 16,
                  borderBottomLeftRadius: m.from === "me" ? 16 : 4,
                  boxShadow: m.from === "me" ? "none" : "0 1px 3px rgba(0,0,0,0.06)",
                  fontFamily: "Poppins",
                  fontWeight: 400,
                  fontSize: 13,
                  lineHeight: 1.5,
                }}
              >
                {m.text}
              </div>
            </div>
          ))
        )}
      </div>

      <div className="flex-shrink-0 px-3 py-3 flex items-center gap-2 border-t" style={{ paddingBottom: "calc(0.75rem + env(safe-area-inset-bottom, 0px))", background: COLORS.white, borderColor: COLORS.border }}>
        <input
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && !e.nativeEvent.isComposing && (e as any).keyCode !== 229 && send()}
          placeholder="Mesaj yaz..."
          className="flex-1 min-w-0 rounded-full px-4 py-2.5 outline-none"
          style={{ background: COLORS.bg, fontFamily: "Poppins", fontSize: 13, color: COLORS.secondary, border: "none" }}
        />
        <button onClick={send} className="w-10 h-10 rounded-full flex items-center justify-center flex-shrink-0 cursor-pointer" style={{ background: COLORS.primary }}>
          <Send size={16} color="#FFFFFF" />
        </button>
      </div>
    </div>
  );
}
