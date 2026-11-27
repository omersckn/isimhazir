# supabase/manual — elle çalıştırılan betikler

Bu klasördeki dosyalar **migration değildir**; `supabase/migrations/` ile birlikte otomatik çalıştırılmaz.
Her biri Supabase > SQL Editor'de bilerek, tek tek çalıştırılır.

| Dosya | Ne yapar | Veriyi değiştirir mi? |
|---|---|---|
| `diagnose_invitations.sql` | Davet gönderme/kabul engellerini listeler | Hayır (salt okunur) |
| `cleanup_sample_jobs.sql` | Sahipsiz eski örnek ilanları (iş geçmişi yoksa) siler veya gizler | Evet |
| `seed_test_20_accounts.sql` | 10 işçi + 10 işveren test hesabı ve bağlı test verisi oluşturur | Evet |
| `rotate_test_passwords.sql` | `@isimhazir.test` hesaplarına yeni rastgele şifre atar, oturumlarını kapatır | Evet (yalnızca şifre) |
| `cleanup_test_accounts.sql` | Tüm `@isimhazir.test` hesaplarını ve bağlı verilerini siler | Evet |

## Test verisi kuralları

- **Test verisini ayrı bir test/staging Supabase projesinde çalıştırın.** Canlı projede gerçek kullanıcılar
  test işletmelerini, ilanlarını ve yorumlarını görür. `seed_test_20_accounts.sql`, projede
  `@isimhazir.test` dışında hesap varsa kendini durdurur (bilerek geçmek için betikteki
  `v_allow_shared_project` değişkeni).
- **Repoda şifre tutulmaz.** Seed ve şifre yenileme betikleri şifreleri çalışma anında rastgele üretir ve
  yalnızca sonuç tablosunda bir kez gösterir. Bu tabloyu repoya, sohbete, issue'ya veya paylaşılan
  belgeye yapıştırmayın; parola yöneticisinde saklayın.
- Yerel notlar için `*.local.sql`, `*.local.md` ve `test-credentials*` adları `.gitignore` ile dışarıda
  tutulur.
- Eski bir commit'te açık metin test şifresi kaldıysa (`git log -p -- supabase/manual/seed_test_20_accounts.sql`),
  geçmişi yeniden yazmak yerine `rotate_test_passwords.sql` ile şifreleri geçersiz kılın.
