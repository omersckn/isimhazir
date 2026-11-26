# İşimHazır

Next.js ile yazılmış iş bulma uygulaması prototipi. Kimlik doğrulama, profiller, ilanlar, başvurular ve bildirimler Supabase üzerindedir.

## Kurulum

1. [supabase.com](https://supabase.com) üzerinde bir proje oluşturun.
2. Panoda **SQL Editor** içinde `supabase/migrations/` altındaki dosyaları **sırayla** çalıştırın.
   Örnek ilanlar isterseniz ardından `supabase/seed.sql` dosyasını da çalıştırın (tablo boşsa ekler).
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
| `lib/services/` | Kimlik doğrulama, profil, ilan, başvuru ve bildirim işlemleri. |
| `lib/storage.ts` | Yalnızca cihaza özel tercihler (tema). |
| `lib/supabase/` | İstemci ve ortam değişkenleri. |
| `supabase/migrations/` | Tablolar, tetikleyiciler ve satır bazlı güvenlik (RLS). |

Yetki kontrolü veritabanında yapılır. Arayüzdeki `role === "admin"` kontrolü yalnızca düğmeleri gösterip gizler.

`service_role` / secret anahtarı bu projede kullanılmaz; `NEXT_PUBLIC_` değişkenlerine asla yazılmamalıdır.

## Geçiş durumu

- [x] Kimlik doğrulama (Supabase Auth)
- [x] Profil, rozet, bakiye, doğrulama ve rol
- [x] İlan, başvuru ve bildirim şeması (`0002`)
- [x] İlan, başvuru ve bildirimlerin uygulamada bu tablolara bağlanması
- [x] Başvuruda otomatik "Başvurunuz İletildi" bildirimi (`0003`, tetikleyici)
- [ ] Başvuru durumunu yönetici panelinden değiştirme (RLS hazır, arayüz yok)
- [ ] Bildirim ve başvurular için Realtime (şu an ekran değişiminde yenilenir)
- [x] Kaydedilen ilanlar (`0004`, `saved_jobs`)
- [ ] Puanlar ve arama geçmişinin kalıcı hâle getirilmesi (şu an yalnızca oturum içinde)
- [ ] Mesajlar, liderlik tablosu, kazanç geçmişi ve tamamlanan işler (şu an `data/` altında sabit)
- [ ] Profil fotoğraflarının Supabase Storage'a taşınması
- [ ] Şifre sıfırlama akışı
