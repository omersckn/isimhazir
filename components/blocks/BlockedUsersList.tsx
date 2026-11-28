import type React from "react";
import { useEffect, useState } from "react";
import { Ban, RefreshCw } from "lucide-react";
import { COLORS } from "@/lib/theme";
import { BlockError, type BlockedUser, listBlockedUsers, unblockUser } from "@/lib/services/blocks";
import { Avatar } from "@/components/ui/Avatar";
import { StatusBar } from "@/components/ui/StatusBar";
import { SubScreenHeader } from "@/components/settings/SubScreenHeader";

const font = (weight: number, size: number, color: string = COLORS.secondary): React.CSSProperties => ({
  fontFamily: "Poppins",
  fontWeight: weight,
  fontSize: size,
  color,
});

// Engellenen kullanıcılar listesi ve "Engeli Kaldır" (0020). İşçi Ayarlar ekranında ve işveren
// İşletme Profili sekmesinde ortak.
export function BlockedUsersList({ onToast }: { onToast?: (message: string, ok: boolean) => void }) {
  const [users, setUsers] = useState<BlockedUser[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busyIds, setBusyIds] = useState<Set<string>>(new Set());
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let cancelled = false;
    listBlockedUsers()
      .then((list) => {
        if (cancelled) return;
        setUsers(list);
        setError(null);
      })
      .catch((err) => {
        if (!cancelled) setError(err instanceof BlockError ? err.message : "Engellenen kullanıcılar yüklenemedi.");
      });
    return () => {
      cancelled = true;
    };
  }, [reloadKey]);

  const unblock = async (u: BlockedUser) => {
    if (busyIds.has(u.id)) return;
    setBusyIds((prev) => new Set(prev).add(u.id));
    try {
      await unblockUser(u.id);
      setUsers((prev) => prev?.filter((x) => x.id !== u.id) ?? prev);
      onToast?.(`${u.name} kullanıcısının engeli kaldırıldı`, true);
    } catch (err) {
      onToast?.(err instanceof BlockError ? err.message : "Engel kaldırılamadı. Tekrar dene.", false);
    } finally {
      setBusyIds((prev) => {
        const next = new Set(prev);
        next.delete(u.id);
        return next;
      });
    }
  };

  if (error && !users) {
    return (
      <div className="rounded-2xl border p-4 flex flex-col items-start gap-2" style={{ background: COLORS.white, borderColor: COLORS.border }}>
        <span style={{ ...font(500, 12, "#EF4444"), lineHeight: 1.5 }}>{error}</span>
        <button
          onClick={() => {
            setError(null);
            setReloadKey((k) => k + 1);
          }}
          className="flex items-center gap-1 cursor-pointer"
          style={font(600, 11, COLORS.primary)}
        >
          <RefreshCw size={12} /> Tekrar dene
        </button>
      </div>
    );
  }

  if (!users) {
    return (
      <div className="flex flex-col gap-2" role="status" aria-busy="true">
        <span className="sr-only">Yükleniyor…</span>
        {[0, 1].map((i) => (
          <div key={i} className="h-16 rounded-2xl border motion-safe:animate-pulse" style={{ background: COLORS.white, borderColor: COLORS.border }} />
        ))}
      </div>
    );
  }

  if (users.length === 0) {
    return (
      <div className="rounded-2xl border p-4 flex items-center gap-3" style={{ background: COLORS.white, borderColor: COLORS.border, borderStyle: "dashed" }}>
        <Ban size={20} color={COLORS.textLight} className="flex-shrink-0" />
        <span style={{ ...font(400, 12, COLORS.textLight), lineHeight: 1.5 }}>
          Engellediğin kimse yok. Bir kişiyi sohbet ekranından, profilinden veya ilan detayından engelleyebilirsin.
        </span>
      </div>
    );
  }

  return (
    <div className="rounded-2xl overflow-hidden border" style={{ background: COLORS.white, borderColor: COLORS.border }}>
      {users.map((u, i) => {
        const busy = busyIds.has(u.id);
        const since = new Date(u.blockedAt).toLocaleDateString("tr-TR", { day: "numeric", month: "long", year: "numeric" });
        return (
          <div
            key={u.id}
            className="flex items-center gap-3 px-4 py-3"
            style={{ borderBottom: i < users.length - 1 ? `1px solid ${COLORS.border}` : "none" }}
          >
            <Avatar name={u.name} photo={u.avatar} size={38} fontSize={13} />
            <div className="flex-1 min-w-0">
              <div className="truncate" style={font(600, 13)}>
                {u.name}
              </div>
              <div className="truncate" style={font(400, 11, COLORS.textLight)}>
                {u.accountType === "employer" ? "İşveren" : "Çalışan"} · {since} tarihinde engellendi
              </div>
            </div>
            <button
              onClick={() => unblock(u)}
              disabled={busy}
              className="px-3 py-1.5 rounded-full border cursor-pointer disabled:cursor-not-allowed flex-shrink-0"
              style={{ background: COLORS.white, borderColor: COLORS.border, opacity: busy ? 0.6 : 1, ...font(600, 11, COLORS.primary) }}
            >
              {busy ? "…" : "Engeli Kaldır"}
            </button>
          </div>
        );
      })}
    </div>
  );
}

// İşçi Ayarlar > Engellenen Kullanıcılar ekranı.
export function BlockedUsersScreen({ onBack, onToast }: { onBack: () => void; onToast?: (message: string, ok: boolean) => void }) {
  return (
    <div className="w-full h-full flex flex-col md:px-24" style={{ background: COLORS.bg }}>
      <StatusBar />
      <SubScreenHeader title="Engellenen Kullanıcılar" onBack={onBack} />
      <div className="flex-1 overflow-y-auto px-6 mt-5 pb-10">
        <div style={{ ...font(400, 12, COLORS.muted), lineHeight: 1.6, marginBottom: 12 }}>
          Engellediğin kişiler sana mesaj gönderemez, iş daveti veya başvuru oluşturamaz; ilanları ve profilleri sana gösterilmez.
        </div>
        <BlockedUsersList onToast={onToast} />
      </div>
    </div>
  );
}
