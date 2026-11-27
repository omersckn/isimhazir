-- =============================================================================
-- Sahipsiz örnek ilan temizliği (ELLE çalıştırılır — migration DEĞİLDİR)
-- =============================================================================
-- Ne yapar: owner_id'si null olan (seed.sql'den ya da 0005 öncesinden kalma) ilanlardan
-- GÜVENLE silinebilecek olanları siler.
--
-- Neden dikkat: jobs satırı silinince şu tablolar "on delete cascade" ile birlikte gider:
--   applications, job_assignments (ödeme kayıtları dahil), conversations → messages,
--   job_invitations, saved_jobs.
-- Bu yüzden aşağıdakilerden BİRİ bile varsa ilan korunur (silinmez):
--   * "İnceleniyor" veya "rejected" dışında durumda başvuru (approved / eski "Kabul Edildi" vb.)
--   * job_assignments kaydı (işe geliş / onay / ödeme geçmişi)
--   * conversations kaydı (mesaj geçmişi)
--   * job_invitations kaydı
-- Silinen ilanlardaki "İnceleniyor"/"rejected" başvurular ve kaydedilenler (saved_jobs) da silinir;
-- adım 1'deki önizlemede sayıları görünür.
--
-- Kullanım (Supabase > SQL Editor):
--   1) Yalnızca ADIM 1'i seçip çalıştırın, listeyi inceleyin.
--   2) Sonuç uygunsa yalnızca ADIM 2'yi seçip çalıştırın; sonuç "Messages/Notices" kısmında görünür.
--   Silmek yerine gizlemek isterseniz ADIM 2 yerine ADIM 2-ALT'ı kullanın.
-- =============================================================================


-- -----------------------------------------------------------------------------
-- ADIM 1: Önizleme (salt okunur)
-- -----------------------------------------------------------------------------
with seed(title, company) as (
  values
    ('Mobil Uygulama Test Uzmanı', 'Kodçu Yazılım'),
    ('Fuar Hostu / Karşılama Personeli', 'İstanbul Fuar Merkezi'),
    ('Konser Alanı Güvenlik / Yönlendirme', 'Marmara Etkinlik A.Ş.'),
    ('İnşaat Sonrası Temizlik Uzmanı', 'Bursa Organizasyon'),
    ('Depo Yükleme ve Lojistik Elemanı', 'Anadolu Depo Merkezi'),
    ('Kasiyer', 'Merkez Market'),
    ('Temizlik Görevlisi', 'Ege Temizlik'),
    ('Motorlu Kurye', 'Marmara Lojistik'),
    ('Garson', 'İstanbul Catering')
)
select
  j.id,
  j.title,
  j.company,
  j.is_active,
  j.created_at,
  exists (select 1 from seed s where s.title = j.title and s.company = j.company)                         as seed_ornegi,
  (select count(*) from public.applications a where a.job_id = j.id)                                     as basvuru,
  (select count(*) from public.applications a where a.job_id = j.id
     and a.status not in ('İnceleniyor', 'rejected'))                                                     as korunan_basvuru,
  (select count(*) from public.job_assignments x where x.job_id = j.id)                                  as is_kaydi,
  (select count(*) from public.conversations c where c.job_id = j.id)                                    as sohbet,
  (select count(*) from public.job_invitations i where i.job_id = j.id)                                  as davet,
  (select count(*) from public.saved_jobs sj where sj.job_id = j.id)                                     as kaydeden,
  not exists (select 1 from public.applications a where a.job_id = j.id and a.status not in ('İnceleniyor', 'rejected'))
    and not exists (select 1 from public.job_assignments x where x.job_id = j.id)
    and not exists (select 1 from public.conversations c where c.job_id = j.id)
    and not exists (select 1 from public.job_invitations i where i.job_id = j.id)                          as silinebilir
from public.jobs j
where j.owner_id is null
order by silinebilir desc, j.id;


-- -----------------------------------------------------------------------------
-- ADIM 2: Silme (DO bloğu tek transaction'dır; hata olursa hiçbir şey silinmez)
-- -----------------------------------------------------------------------------
do $$
declare
  ids bigint[];
  n_apps int;
  n_saved int;
begin
  -- Adayları kilitleyerek seç: seçim ile silme arasında yeni kayıt bağlanamaz.
  select coalesce(array_agg(j.id), '{}') into ids
  from (
    select j.id
    from public.jobs j
    where j.owner_id is null
      and not exists (select 1 from public.applications a where a.job_id = j.id and a.status not in ('İnceleniyor', 'rejected'))
      and not exists (select 1 from public.job_assignments x where x.job_id = j.id)
      and not exists (select 1 from public.conversations c where c.job_id = j.id)
      and not exists (select 1 from public.job_invitations i where i.job_id = j.id)
    for update
  ) j;

  -- Son güvenlik kontrolü: aday ilanlarda iş/ödeme kaydı olmamalı.
  if exists (select 1 from public.job_assignments where job_id = any (ids)) then
    raise exception 'Aday ilanlarda job_assignments kaydı bulundu; işlem iptal edildi';
  end if;

  select count(*) into n_apps from public.applications where job_id = any (ids);
  select count(*) into n_saved from public.saved_jobs where job_id = any (ids);

  delete from public.jobs where id = any (ids);

  raise notice 'Silinen ilan: % (id: %), birlikte silinen başvuru: %, kaydedilen: %',
    cardinality(ids), ids, n_apps, n_saved;
end
$$;


-- -----------------------------------------------------------------------------
-- ADIM 2-ALT: Silmeden gizleme (geri alınabilir)
-- -----------------------------------------------------------------------------
-- Aynı güvenlik koşullarıyla ilanları listeden kaldırır; veriler yerinde kalır.
-- Geri almak için: update public.jobs set is_active = true where id in (...);
--
-- update public.jobs j
-- set is_active = false
-- where j.owner_id is null
--   and j.is_active
--   and not exists (select 1 from public.applications a where a.job_id = j.id and a.status not in ('İnceleniyor', 'rejected'))
--   and not exists (select 1 from public.job_assignments x where x.job_id = j.id)
--   and not exists (select 1 from public.conversations c where c.job_id = j.id)
--   and not exists (select 1 from public.job_invitations i where i.job_id = j.id);


-- -----------------------------------------------------------------------------
-- Korunan sahipsiz ilanlar (bilgi amaçlı)
-- -----------------------------------------------------------------------------
-- ADIM 2'den sonra hâlâ owner_id null kalan ilanlar bağlı gerçek veri taşır; bunları
-- toptan silmeyin. Gerekirse tek tek inceleyip bir yöneticiye atayabilirsiniz:
--   update public.jobs set owner_id = '<yonetici-uuid>' where id = <ilan-id>;
-- (0005'teki tetikleyici uygulama kullanıcılarının owner_id değiştirmesini engeller; SQL Editor'de çalışır.)
