// Uygulama genelindeki sabitler ve özellik bayrakları.
// Ayrı bir back-end katmanı bağlandığında bu değerler tek yerden güncellenir; bileşenler sabit metin tutmaz.

export const APP_NAME = "İşimHazır";
export const APP_DESCRIPTION = "Esnek ve günlük işler için işçi ile işvereni buluşturan iş platformu.";
export const SUPPORT_EMAIL = "destek@isimhazir.com";

// Ödeme altyapısı:
//   "simulation": gerçek tahsilat/transfer yok. Kart yalnızca marka + son 4 hane olarak kaydedilir,
//                 transfer işçinin uygulama içi bakiyesine yazılır, IBAN'a çekim yalnızca kayıt altına alınır.
//   "live":       gerçek ödeme sağlayıcısı (iyzico/PayTR pazaryeri vb.) bağlandığında.
export type PaymentMode = "simulation" | "live";
export const PAYMENT_MODE: PaymentMode = "simulation";
export const IS_PAYMENT_SIMULATION = PAYMENT_MODE === "simulation";

export const PAYMENT_SIMULATION_NOTICE =
  "Ödeme altyapısı test modunda: gerçek para tahsil edilmez ve banka transferi yapılmaz. Ücreti işçi ile işveren kendi aralarında öder; buradaki tutarlar yalnızca kayıt amaçlıdır.";
