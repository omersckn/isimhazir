import { useSyncExternalStore } from "react";
import { getSupabase } from "@/lib/supabase/client";
import { isSchemaOutdatedError } from "@/lib/services/errors";
import type { AccountType, BlockRelationRow, BlockedUserRow } from "@/types/database";

// Kullanıcı engelleme (0020). Engel kaydını yalnızca engelleyen görür ve yönetir (RLS). İki kullanıcı
// arasında herhangi bir yönde engel varsa veritabanı yeni mesaj, konuşma, başvuru ve daveti reddeder.
// Bu modül ayrıca istemcide "gizlenecek kişiler" listesini tutar: engellenenlerin (ve seni engelleyenlerin)
// ilanları, kartları, konuşmaları ve değerlendirmeleri tüm ekranlarda anında süzülür.

export class BlockError extends Error {}

export interface BlockedUser {
  id: string;
  name: string;
  avatar: string | null;
  accountType: AccountType | null;
  blockedAt: string;
}

type BlockState = {
  // Benim engellediklerim.
  mine: ReadonlySet<string>;
  // Her iki yön: benim engellediklerim + beni engelleyenler.
  hidden: ReadonlySet<string>;
};

const EMPTY: BlockState = { mine: new Set(), hidden: new Set() };
let state: BlockState = EMPTY;
// Her yerel değişiklik/oturum değişimi artar; yolda olan eski yükleme yanıtı yok sayılır.
let version = 0;
const listeners = new Set<() => void>();

function setState(next: BlockState) {
  state = next;
  listeners.forEach((l) => l());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

const getSnapshot = () => state;
const getServerSnapshot = () => EMPTY;

// Engel durumu: ekranlar bu kancayla süzer; değişince yeniden çizilir.
export function useBlocks(): BlockState {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}

// Bir kullanıcı (veya ilan sahibi) gizlenmeli mi? null/undefined (ör. örnek ilan) gizlenmez.
export function isHiddenUser(blocks: BlockState, userId: string | null | undefined): boolean {
  return !!userId && blocks.hidden.has(userId);
}

export function blockErrorMessage(error: unknown, fallback = "İşlem tamamlanamadı. Tekrar dene."): string {
  if (error instanceof BlockError) return error.message;
  if (isSchemaOutdatedError(error)) return "Engelleme henüz etkin değil: SQL Editor'de 0020 migration'ını çalıştırın.";
  const e = error as { code?: string; message?: string } | null;
  if (e?.code === "23514") return "Kendini engelleyemezsin.";
  if (e?.code === "23503") return "Bu kullanıcı artık mevcut değil.";
  if (e?.code === "42501") return "Bu işlem için oturum açmalısın.";
  if (!e?.code && /fetch|network|failed/i.test(e?.message ?? "")) return "Bağlantı kurulamadı; internetini kontrol edip tekrar dene.";
  return fallback;
}

// Veritabanı tetikleyicisinin "engel var" hatası (0020).
export function isBlockedError(error: unknown): boolean {
  return (error as { hint?: string } | null)?.hint === "user_blocked";
}

// Oturum açılınca ve ekran geçişlerinde çağrılır. 0020 çalıştırılmamışsa liste boş kalır.
export async function refreshBlocks(): Promise<void> {
  const v = ++version;
  const { data, error } = await getSupabase().rpc("my_block_relations");
  if (v !== version) return;
  if (error) {
    if (!isSchemaOutdatedError(error)) throw error;
    return;
  }
  const rows = (data ?? []) as BlockRelationRow[];
  setState({
    mine: new Set(rows.filter((r) => r.blocked_by_me).map((r) => r.user_id)),
    hidden: new Set(rows.map((r) => r.user_id)),
  });
}

// Çıkışta önceki oturumun listesi temizlenir.
export function resetBlocks() {
  version += 1;
  setState(EMPTY);
}

export async function blockUser(userId: string): Promise<void> {
  if (!userId) throw new BlockError("Kullanıcı bulunamadı.");
  const prev = state;
  version += 1;
  // Arayüz hemen güncellenir; kayıt başarısızsa geri alınır.
  setState({ mine: new Set(prev.mine).add(userId), hidden: new Set(prev.hidden).add(userId) });
  const { error } = await getSupabase().from("user_blocks").insert({ blocked_id: userId });
  // 23505: zaten engellenmiş (başka cihazdan) — sonuç aynı.
  if (error && error.code !== "23505") {
    version += 1;
    setState(prev);
    throw new BlockError(blockErrorMessage(error, "Kullanıcı engellenemedi. Tekrar dene."));
  }
}

export async function unblockUser(userId: string): Promise<void> {
  const prev = state;
  version += 1;
  const mine = new Set(prev.mine);
  mine.delete(userId);
  // Karşı taraf da seni engellediyse içerik gizli kalır; bunu bilmediğimiz için sunucudan yeniden yüklenir.
  const hidden = new Set(prev.hidden);
  hidden.delete(userId);
  setState({ mine, hidden });
  const { error } = await getSupabase().from("user_blocks").delete().eq("blocked_id", userId);
  if (error) {
    version += 1;
    setState(prev);
    throw new BlockError(blockErrorMessage(error, "Engel kaldırılamadı. Tekrar dene."));
  }
  refreshBlocks().catch(() => {
    // Eldeki liste kullanılır.
  });
}

export async function listBlockedUsers(): Promise<BlockedUser[]> {
  const { data, error } = await getSupabase().rpc("list_blocked_users");
  if (error) throw new BlockError(blockErrorMessage(error, "Engellenen kullanıcılar yüklenemedi."));
  return ((data ?? []) as BlockedUserRow[]).map((r) => ({
    id: r.user_id,
    name: r.name,
    avatar: r.avatar,
    accountType: r.account_type,
    blockedAt: r.blocked_at,
  }));
}
