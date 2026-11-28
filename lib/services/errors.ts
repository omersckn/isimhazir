// Veritabanı şeması uygulamanın beklediğinden eskiyse (migration çalıştırılmamış) dönen hata kodları.
// 42703: sütun yok, 42P01: tablo yok, 42883: fonksiyon yok, PGRST2xx: PostgREST şema önbelleğinde bulunamadı.
const SCHEMA_ERROR_CODES = new Set(["42703", "42P01", "42883", "PGRST202", "PGRST204", "PGRST205"]);

export function isSchemaOutdatedError(error: unknown): boolean {
  const code = (error as { code?: string } | null)?.code;
  return !!code && SCHEMA_ERROR_CODES.has(code);
}

const IS_DEV = process.env.NODE_ENV !== "production";

// Şema eksikse (migration çalıştırılmamış) geliştiriciye hangi migration'ın gerektiğini söyler;
// canlı derlemede kullanıcıya teknik ayrıntı göstermeden genel bir mesaj döner.
export function schemaOutdatedMessage(migration: string): string {
  if (IS_DEV) return `Veritabanı güncel değil (gerekli migration: ${migration}).`;
  return "Bu özellik şu anda kullanılamıyor. Lütfen daha sonra tekrar dene.";
}
