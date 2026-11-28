import { getSupabase } from "@/lib/supabase/client";
import { isSchemaOutdatedError, schemaOutdatedMessage } from "@/lib/services/errors";
import type { PayoutAccountRow, WithdrawalRow } from "@/types/database";
import type { PayoutAccount, Withdrawal } from "@/types";

// ---------------------------------------------------------------------------
// İşçinin IBAN'ları ve para çekme kayıtları (0014). Transfer bir simülasyondur.
// ---------------------------------------------------------------------------

export const MAX_PAYOUT_ACCOUNTS = 3;

// "TR33 0006 1005 1978 6457 8413 26" → boşluksuz, büyük harf.
export const normalizeIban = (value: string) => value.replace(/\s/g, "").toUpperCase();

// ISO 13616 mod-97; veritabanındaki is_valid_tr_iban ile aynı kural.
export function isValidTrIban(value: string): boolean {
  const iban = normalizeIban(value);
  if (!/^TR\d{24}$/.test(iban)) return false;
  const rearranged = iban.slice(4) + iban.slice(0, 4);
  const digits = rearranged.replace(/[A-Z]/g, (ch) => String(ch.charCodeAt(0) - 55));
  let remainder = 0;
  for (const d of digits) remainder = (remainder * 10 + Number(d)) % 97;
  return remainder === 1;
}

// "TR33 •••• •••• •••• •••• 8413 26" yerine sade maske: "TR33 •••• 8413"
export const maskIban = (iban: string) => `${iban.slice(0, 4)} •••• •••• ${iban.slice(-4)}`;

// Yazarken 4'lü gruplar.
export const formatIbanInput = (value: string) =>
  normalizeIban(value)
    .slice(0, 26)
    .replace(/(.{4})/g, "$1 ")
    .trim();

function toAccount(row: PayoutAccountRow): PayoutAccount {
  return { id: row.id, iban: row.iban, holderName: row.holder_name, bankName: row.bank_name };
}

function toWithdrawal(row: WithdrawalRow): Withdrawal {
  return { id: row.id, amount: row.amount, ibanLast4: row.iban_last4, bankName: row.bank_name, ref: row.ref, createdAt: row.created_at };
}

export async function listPayoutAccounts(userId: string): Promise<PayoutAccount[]> {
  const { data, error } = await getSupabase().from("payout_accounts").select("*").eq("user_id", userId).order("created_at");
  if (error) throw error;
  return data.map(toAccount);
}

export async function addPayoutAccount(input: { iban: string; holderName: string; bankName: string }): Promise<PayoutAccount> {
  const { data, error } = await getSupabase()
    .from("payout_accounts")
    .insert({ iban: normalizeIban(input.iban), holder_name: input.holderName.trim().slice(0, 80), bank_name: input.bankName.trim().slice(0, 60) })
    .select("*")
    .single();
  if (error) throw error;
  return toAccount(data);
}

// RLS yetkisiz silmeyi hata vermeden 0 satıra indirger; etkilenen satır kontrol edilir.
export async function deletePayoutAccount(id: number): Promise<void> {
  const { data, error } = await getSupabase().from("payout_accounts").delete().eq("id", id).select("id");
  if (error) throw error;
  if (data.length === 0) throw new Error("IBAN silinemedi (bulunamadı veya yetki yok).");
}

export async function listWithdrawals(userId: string): Promise<Withdrawal[]> {
  const { data, error } = await getSupabase()
    .from("withdrawals")
    .select("*")
    .eq("user_id", userId)
    .order("created_at", { ascending: false })
    .limit(20);
  if (error) throw error;
  return data.map(toWithdrawal);
}

export function payoutErrorMessage(error: unknown, fallback: string): string {
  if (isSchemaOutdatedError(error)) return schemaOutdatedMessage("0014");
  const e = error as { code?: string; message?: string } | null;
  if (e?.code === "23505") return "Bu IBAN zaten kayıtlı";
  if (e?.code === "23514") return "IBAN geçersiz veya hesap sahibi adı eksik";
  if ((e?.code === "22023" || e?.code === "P0002") && e.message) return e.message;
  return fallback;
}
