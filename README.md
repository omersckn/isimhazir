# İşimHazır

Next.js ile yazılmış iş bulma uygulaması prototipi. Kimlik doğrulama, profiller, ilanlar, başvurular ve bildirimler Supabase üzerindedir.

## Kurulum

1. [supabase.com](https://supabase.com) üzerinde bir proje oluşturun.
2. Panoda **SQL Editor** içinde `supabase/migrations/` altındaki dosyaları **sırayla** çalıştırın.
   Uygulama örnek veri içermez; ilanlar işveren hesaplarından gelir. Eski kurulumlarda kalan sahipsiz örnek
   ilanları temizlemek için `supabase/manual/cleanup_sample_jobs.sql` dosyasına bakın (otomatik çalışmaz).
   Uçtan uca test için 10 işçi + 10 işveren hesabı: `supabase/manual/seed_test_20_accounts.sql`
   (**yalnızca ayrı bir test/staging projesinde**; şifreler çalışma anında üretilir, repoda tutulmaz).
   Kurallar ve diğer elle çalıştırılan betikler: [`supabase/manual/README.md`](supabase/manual/README.md).
3. **Authentication > URL Configuration** bölümünde Site URL ve Redirect URLs alanlarına uygulamanın adreslerini ekleyin
   (ör. `http://localhost:3000` ve canlı adres).
4. `.env.example` dosyasını `.env.local` adıyla kopyalayıp proje URL'sini ve publishable anahtarı yazın.
   Vercel'de aynı iki değişkeni proje ayarlarına ekleyip yeniden derleyin.
5. `npm install` ve `npm run dev`.

### İlk yönetici hesabı

Kodda hazır hesap veya şifre yoktur. Uygulamadan (ya da panoda **Authentication > Users** üzerinden)
bir hesap açın, ardından SQL Editor'da yetki verin:

```sql
update public.profiles set role = 'admin' where email = 'YONETICI_EPOSTASI';
```

## Mimari

| Katman | Görev |
| --- | --- |
| `app/`, `components/` | Arayüz. Supabase'i doğrudan çağırmaz. |
| `lib/services/` | Kimlik doğrulama, profil, ilan (görseller dahil), başvuru, davet ve bildirim işlemleri. |
| `components/employer/` | İşveren Panosu: İlanlarım, Başvurular, İşçiler & Davet. |
| `lib/storage.ts` | Yalnızca cihaza özel tercihler (tema, işçi/işveren modu). |
| `lib/config.ts` | Uygulama sabitleri ve özellik bayrakları (ad, destek e-postası, `PAYMENT_MODE`). Ödeme şu an `simulation`: arayüz "Test modu" uyarısı gösterir; gerçek sağlayıcı bağlanınca `live` yapılır. |
| `lib/supabase/` | İstemci ve ortam değişkenleri. |
| `supabase/migrations/` | Tablolar, tetikleyiciler ve satır bazlı güvenlik (RLS). |

Hesap tipi (`profiles.account_type`: `worker` / `employer`) kayıt sırasında seçilir ve hangi ekranın açılacağını belirler;
yalnızca yönetici değiştirebilir. Yöneticiler her iki giriş ekranını kullanabilir ve modlar arasında geçebilir.

Yetki kontrolü veritabanında yapılır. Arayüzdeki `role === "admin"` kontrolü yalnızca düğmeleri gösterip gizler.

`service_role` / secret anahtarı bu projede kullanılmaz; `NEXT_PUBLIC_` değişkenlerine asla yazılmamalıdır.

## Geçiş durumu

- [x] Kimlik doğrulama (Supabase Auth)
- [x] Profil, rozet, bakiye, doğrulama ve rol
- [x] İlan, başvuru ve bildirim şeması (`0002`)
- [x] İlan, başvuru ve bildirimlerin uygulamada bu tablolara bağlanması
- [x] Başvuruda otomatik "Başvurunuz İletildi" bildirimi (`0003`, tetikleyici)
- [x] İşveren modu: ilan açma (kapak + galeri, `job-images` bucket), yayından kaldırma, başvuru onay/ret, işçi daveti (`0005`)
- [x] İşçi / işveren hesap tipi ve tipe özel giriş-kayıt ekranları (`0006`)
- [x] İşçinin gelen davetleri görüp yanıtlayacağı "Gelen Teklifler" sekmesi; kabul edince otomatik başvuru (`0009`)
- [x] Anlaşma sonrası süreç: giriş koduyla işe geliş doğrulaması, teslim/onay/sorun bildirimi, kayıtlı kartla transfer (`0011`, simülasyon)
- [ ] Gerçek ödeme sağlayıcısı entegrasyonu (iyzico/Stripe tokenizasyonu ve tahsilat; şu an transfer uygulama içi bakiyeye yazılır)
- [x] Veri bütünlüğü: iş geçmişi olan ilan silinemez, giriş kodunda deneme sınırı/kilit, başvuru durum geçişleri kilitli (`0013`)
- [x] İşveren bildirim zili, bekleyen başvuruyu geri çekme, gerçek puanlardan liderlik tablosu, kalıcı IBAN ve çekim kaydı (`0014`)
- [x] İlan düzenleme, kontenjan (dolunca otomatik kapanma), gerçek tarih/saat alanları, il/ilçe koordinatıyla mesafe, kalıcı arama geçmişi, bildirim Realtime'ı (`0015`)
- [x] Bildirim Realtime'ı; başvuru/iş takibi bildirim olayıyla anında yenilenir (`0015`)
- [x] Kaydedilen ilanlar (`0004`, `saved_jobs`)
- [x] İşveren başına tek işletme profili (açıklama, logo, kapak, galeri); ilanlar otomatik olarak bu işletmeye bağlanır (`0012`, `businesses`)
- [x] İşçi ↔ işveren karşılıklı kalıcı puan ve yorumlar; profillerde ve ilan detayında tüm değerlendirmeler (`0012`, `reviews`)
- [ ] Arama geçmişinin kalıcı hâle getirilmesi (şu an yalnızca oturum içinde)
- [x] İşçi–işveren mesajlaşması, okundu bilgisi ve Realtime (`0007`, `conversations` / `messages`)
- [x] İşçi havuzu: unvan/konum alanları, tek görünürlük kuralı, yöneticinin isteğe bağlı havuzda görünmesi (`0008`)
- [x] Cüzdan işlem geçmişi: ödenmiş gerçek iş kayıtları (`0011`, `job_assignments`)
- [ ] Liderlik tablosu ve tamamlanan işler (şu an `data/` altında sabit)
- [ ] Profil fotoğraflarının Supabase Storage'a taşınması
- [ ] Şifre sıfırlama akışı
