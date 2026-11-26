// Veritabanı şeması uygulamanın beklediğinden eskiyse (migration çalıştırılmamış) dönen hata kodları.
// 42703: sütun yok, 42P01: tablo yok, 42883: fonksiyon yok, PGRST2xx: PostgREST şema önbelleğinde bulunamadı.
const SCHEMA_ERROR_CODES = new Set(["42703", "42P01", "42883", "PGRST202", "PGRST204", "PGRST205"]);

export function isSchemaOutdatedError(error: unknown): boolean {
  const code = (error as { code?: string } | null)?.code;
  return !!code && SCHEMA_ERROR_CODES.has(code);
}
