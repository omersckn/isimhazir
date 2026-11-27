-- =============================================================================
-- Test hesaplarını kaldırma (seed_test_20_accounts.sql'in tersi — ELLE çalıştırılır)
-- =============================================================================
-- Yalnızca e-postası @isimhazir.test ile biten hesapları siler. Cascade ile birlikte gider:
--   profiles → bu hesapların ilanları (jobs.owner_id) → başvurular, iş kayıtları, davetler,
--   sohbetler/mesajlar, kaydedilenler; ayrıca kartlar, bildirimler ve auth.identities.
-- Gerçek kullanıcıların bu test ilanlarına yaptığı başvurular da (varsa) ilanla birlikte silinir;
-- ADIM 1'de görünür.
-- =============================================================================

-- ADIM 1: Önizleme (salt okunur)
select
  (select count(*) from auth.users where email like '%@isimhazir.test')                                as test_hesap,
  (select count(*) from public.jobs j join auth.users u on u.id = j.owner_id
     where u.email like '%@isimhazir.test')                                                             as test_ilan,
  (select count(*) from public.applications a
     join public.jobs j on j.id = a.job_id join auth.users o on o.id = j.owner_id
     join auth.users w on w.id = a.user_id
     where o.email like '%@isimhazir.test' and w.email not like '%@isimhazir.test')                     as gercek_kullanici_basvurusu;

-- ADIM 2: Silme
delete from auth.users where email like '%@isimhazir.test';
