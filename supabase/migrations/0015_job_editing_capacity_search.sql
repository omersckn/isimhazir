-- İlan düzenleme/kontenjan/tarih yapısı, konum koordinatları, kalıcı arama geçmişi ve bildirim Realtime'ı.
-- 0001–0014'ten sonra çalıştırılmalıdır.
--
-- 1) jobs: starts_at / ends_at (sıralama ve süre kontrolü; date_label okunabilir etiket olarak kalır),
--    capacity (kişi sayısı) ve latitude / longitude. businesses: latitude / longitude.
-- 2) İlan güncelleme korumaları (API kullanıcıları): iş kaydı olan ilanda ücret/tarih/saat değişmez;
--    kontenjan onaylı kişi sayısının altına inemez; kontenjanı dolu ilan yeniden yayına alınamaz.
--    0012 (firma/kategori/konum işletmeden) ve 0013 (iş geçmişi olan ilan silinemez) kuralları korunur.
-- 3) Kontenjan: onay, satır kilidiyle sayılır ve kontenjan doluysa reddedilir; dolunca ilan otomatik
--    yayından kaldırılır ve işverene bildirim gider.
-- 4) Tarihi geçmiş ilana başvuru yapılamaz (davet kabulü dahil).
-- 5) search_history: kullanıcı başına en fazla 15 arama; aynı arama üste taşınır. Yalnızca sahibi görür/siler.
-- 6) Realtime: notifications yayına eklenir (RLS'e uyar). Başvuru ve iş kaydı değişiklikleri bildirim ürettiği
--    için istemci bildirim olayıyla ilgili listeleri yeniler; job_assignments sütun düzeyi yetkiler (gizli giriş
--    kodu) nedeniyle doğrudan yayına eklenmez.

-- ---------------------------------------------------------------------------
-- 1) Sütunlar
-- ---------------------------------------------------------------------------

alter table public.jobs
  add column starts_at timestamptz,
  add column ends_at timestamptz,
  add column capacity smallint not null default 1 check (capacity between 1 and 100),
  add column latitude double precision check (latitude between -90 and 90),
  add column longitude double precision check (longitude between -180 and 180),
  add constraint jobs_time_order check (starts_at is null or ends_at is null or ends_at > starts_at),
  add constraint jobs_coords_pair check ((latitude is null) = (longitude is null));

create index jobs_starts_at_idx on public.jobs (starts_at);

alter table public.businesses
  add column latitude double precision check (latitude between -90 and 90),
  add column longitude double precision check (longitude between -180 and 180),
  add constraint businesses_coords_pair check ((latitude is null) = (longitude is null));

grant insert (latitude, longitude), update (latitude, longitude) on public.businesses to authenticated;

-- Mevcut ilanlar için zaman damgası: "27 Kasım 2026, Cuma" + "09:00 - 18:00" etiketlerinden (İstanbul saati).
-- Ayrıştırılamayan etiketler (ör. "Bugün / Acil") null kalır; bu ilanlar süre kontrolüne girmez.
-- Bitiş saati başlangıçtan önceyse gece vardiyası sayılır (ertesi gün).
with parsed as (
  select
    j.id,
    (regexp_match(j.date_label, '^\s*(\d{1,2})\s+(\S+)\s+(\d{4})')) as d,
    (regexp_match(j.hours, '(\d{1,2}):(\d{2})\s*-\s*(\d{1,2}):(\d{2})')) as h
  from public.jobs j
  where j.starts_at is null
),
resolved as (
  select
    p.id,
    make_timestamptz(p.d[3]::int, m.month, p.d[1]::int, p.h[1]::int, p.h[2]::int, 0, 'Europe/Istanbul') as s,
    make_timestamptz(p.d[3]::int, m.month, p.d[1]::int, p.h[3]::int, p.h[4]::int, 0, 'Europe/Istanbul') as e
  from parsed p
  join (values ('ocak', 1), ('şubat', 2), ('mart', 3), ('nisan', 4), ('mayıs', 5), ('haziran', 6), ('temmuz', 7),
               ('ağustos', 8), ('eylül', 9), ('ekim', 10), ('kasım', 11), ('aralık', 12)) as m(name, month)
    on m.name = lower(p.d[2])
  where p.d is not null and p.h is not null
    and p.d[3]::int between 2000 and 2100
    and p.h[1]::int < 24 and p.h[3]::int < 24 and p.h[2]::int < 60 and p.h[4]::int < 60
    -- Geçersiz gün (ör. 31 Şubat) migration'ı düşürmesin.
    and p.d[1]::int between 1 and extract(day from (make_date(p.d[3]::int, m.month, 1) + interval '1 month - 1 day'))::int
)
update public.jobs j
set starts_at = r.s,
    ends_at = case when r.e <= r.s then r.e + interval '1 day' else r.e end
from resolved r
where r.id = j.id;

-- Mevcut ilanlarda kontenjan, onaylanmış kişi sayısının altında kalmasın.
update public.jobs j
set capacity = least(100, greatest(1, s.n))
from (select job_id, count(*)::int as n from public.applications where status = 'approved' group by job_id) s
where s.job_id = j.id and j.capacity < s.n;

-- ---------------------------------------------------------------------------
-- 2) Yardımcılar (RLS'ten bağımsız sayım/kilit)
-- ---------------------------------------------------------------------------

create function public.job_approved_count(p_job_id bigint)
returns integer
language sql
stable
security definer
set search_path = ''
as $$
  select count(*)::integer from public.applications where job_id = p_job_id and status = 'approved';
$$;

-- İlan satırını kilitleyip onaylı sayısını ve kontenjanı döner (eşzamanlı onaylarda fazla onayı önler).
create function public.lock_job_capacity(p_job_id bigint, out approved integer, out capacity integer)
language plpgsql
security definer
set search_path = ''
as $$
begin
  select j.capacity into capacity from public.jobs j where j.id = p_job_id for update;
  approved := public.job_approved_count(p_job_id);
end;
$$;

create function public.job_is_expired(p_job_id bigint)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.jobs
    where id = p_job_id
      and coalesce(ends_at, starts_at + interval '12 hours') < now()
  );
$$;

-- ---------------------------------------------------------------------------
-- 3) İşletme → ilan: firma/kategori/konum ve koordinat (0012'deki fonksiyonların yerini alır)
-- ---------------------------------------------------------------------------

create or replace function public.set_job_business()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  b public.businesses;
begin
  if current_user not in ('anon', 'authenticated') or public.is_admin() then
    return new;
  end if;

  select * into b from public.businesses where owner_id = auth.uid();
  if not found then
    if tg_op = 'INSERT' then
      raise exception 'İlan açmadan önce işletme profilini oluşturun' using errcode = '22023';
    end if;
    return new;
  end if;

  if tg_op = 'UPDATE' and old.business_id is distinct from b.id then
    new.business_id := b.id;
    return new;
  end if;

  new.business_id := b.id;
  new.company := b.name;
  new.category := b.category;
  if tg_op = 'INSERT' then
    new.location := b.location;
    new.latitude := b.latitude;
    new.longitude := b.longitude;
    select coalesce(round(avg(r.rating)::numeric, 1), 5.0), count(*)::integer
    into new.rating, new.reviews
    from public.reviews r
    where r.reviewee_id = b.owner_id and r.reviewer_role = 'worker';
  else
    -- Konum ve koordinat yalnızca işletmeden gelir.
    if new.location is distinct from old.location then
      new.location := b.location;
    end if;
    if new.latitude is distinct from old.latitude or new.longitude is distinct from old.longitude then
      new.latitude := old.latitude;
      new.longitude := old.longitude;
    end if;
  end if;
  return new;
end;
$$;

create or replace function public.sync_business_to_jobs()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.name is distinct from old.name or new.location is distinct from old.location
    or new.latitude is distinct from old.latitude or new.longitude is distinct from old.longitude then
    update public.jobs
    set company = new.name, location = new.location, latitude = new.latitude, longitude = new.longitude
    where business_id = new.id and is_active;
  end if;
  return null;
end;
$$;

-- ---------------------------------------------------------------------------
-- 4) İlan güncelleme korumaları
-- ---------------------------------------------------------------------------

-- security invoker: current_user, isteği yapan API rolünü göstersin. Sayımlar definer yardımcılarla.
create function public.guard_job_update()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  approved integer;
begin
  if current_user not in ('anon', 'authenticated') then
    return new;
  end if;

  if public.job_has_assignments(old.id) and (
    new.pay is distinct from old.pay
    or new.starts_at is distinct from old.starts_at
    or new.ends_at is distinct from old.ends_at
    or new.date_label is distinct from old.date_label
    or new.hours is distinct from old.hours
  ) then
    raise exception 'Onaylanmış çalışanı olan ilanda ücret, tarih ve saat değiştirilemez (anlaşma korunur).'
      using errcode = '22023';
  end if;

  approved := public.job_approved_count(old.id);
  if new.capacity < approved then
    raise exception 'Kontenjan, onaylanmış kişi sayısının (%) altına düşürülemez.', approved using errcode = '22023';
  end if;
  if new.is_active and not old.is_active and approved >= new.capacity then
    raise exception 'Kontenjan dolu (%/%); yeniden yayına almak için kontenjanı artır.', approved, new.capacity
      using errcode = '22023';
  end if;
  if new.is_active and not old.is_active and coalesce(new.ends_at, new.starts_at + interval '12 hours') < now() then
    raise exception 'Çalışma tarihi geçmiş ilan yayına alınamaz; önce tarihi güncelle.' using errcode = '22023';
  end if;
  return new;
end;
$$;

create trigger guard_job_update
  before update on public.jobs
  for each row execute function public.guard_job_update();

-- ---------------------------------------------------------------------------
-- 5) Kontenjan: onay sınırı ve dolunca otomatik kapanma
-- ---------------------------------------------------------------------------

-- security definer: kilit/sayım yardımcısı API'ye kapalıdır; kontenjan tüm roller için geçerlidir.
create function public.enforce_job_capacity()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  c record;
begin
  if new.status = 'approved' and old.status is distinct from 'approved' then
    select * into c from public.lock_job_capacity(new.job_id);
    if c.approved >= c.capacity then
      raise exception 'Kontenjan dolu (%/%). Daha fazla onay için ilanın kontenjanını artır.', c.approved, c.capacity
        using errcode = '22023';
    end if;
  end if;
  return new;
end;
$$;

create trigger enforce_job_capacity
  before update of status on public.applications
  for each row execute function public.enforce_job_capacity();

create function public.close_job_when_full()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  j record;
  approved integer;
begin
  if new.status <> 'approved' or old.status = 'approved' then
    return null;
  end if;
  select id, owner_id, title, capacity, is_active into j from public.jobs where id = new.job_id;
  approved := public.job_approved_count(new.job_id);
  if j.is_active and approved >= j.capacity then
    update public.jobs set is_active = false where id = j.id;
    if j.owner_id is not null then
      insert into public.notifications (target_user_id, type, title, body)
      values (j.owner_id, 'applications', 'Kontenjan Doldu',
              '"' || coalesce(j.title, 'İlan') || '" için ' || approved || '/' || j.capacity
                || ' kişi onaylandı; ilan yayından kaldırıldı. Kontenjanı artırıp yeniden yayına alabilirsin.');
    end if;
  end if;
  return null;
end;
$$;

create trigger close_job_when_full
  after update of status on public.applications
  for each row execute function public.close_job_when_full();

-- ---------------------------------------------------------------------------
-- 6) Tarihi geçmiş ilana başvuru yok
-- ---------------------------------------------------------------------------

create function public.block_expired_application()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if current_user in ('anon', 'authenticated') and public.job_is_expired(new.job_id) then
    raise exception 'Bu ilanın çalışma tarihi geçti; başvuru alınmıyor.' using errcode = '22023';
  end if;
  return new;
end;
$$;

create trigger block_expired_application
  before insert on public.applications
  for each row execute function public.block_expired_application();

-- ---------------------------------------------------------------------------
-- 7) Kalıcı arama geçmişi
-- ---------------------------------------------------------------------------

create table public.search_history (
  id bigint generated by default as identity primary key,
  user_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  query text not null check (char_length(btrim(query)) between 1 and 80),
  query_key text generated always as (lower(btrim(query))) stored,
  searched_at timestamptz not null default now(),
  unique (user_id, query_key)
);

create index search_history_user_idx on public.search_history (user_id, searched_at desc);

alter table public.search_history enable row level security;

create policy "Kendi aramalarını görür"
  on public.search_history for select to authenticated
  using (user_id = (select auth.uid()));
create policy "Kendi aramalarını siler"
  on public.search_history for delete to authenticated
  using (user_id = (select auth.uid()));

-- Yazma yalnızca record_search ile (normalleştirme, tekilleştirme ve üst sınır sunucuda).
revoke all on public.search_history from anon, authenticated;
grant select, delete on public.search_history to authenticated;

create function public.record_search(p_query text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  me uuid := (select auth.uid());
  q text := left(regexp_replace(btrim(coalesce(p_query, '')), '\s+', ' ', 'g'), 80);
begin
  if me is null then
    raise exception 'Oturum açmanız gerekiyor' using errcode = '42501';
  end if;
  if char_length(q) < 2 then
    return;
  end if;
  insert into public.search_history (user_id, query)
  values (me, q)
  on conflict (user_id, query_key) do update set query = excluded.query, searched_at = now();
  -- En yeni 15 arama tutulur.
  delete from public.search_history
  where user_id = me
    and id not in (select id from public.search_history where user_id = me order by searched_at desc limit 15);
end;
$$;

-- ---------------------------------------------------------------------------
-- 8) Realtime: bildirimler (RLS'e uyar)
-- ---------------------------------------------------------------------------

do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    alter publication supabase_realtime add table public.notifications;
  end if;
exception
  when duplicate_object then null;
end;
$$;

-- ---------------------------------------------------------------------------
-- 9) Yetkiler
-- ---------------------------------------------------------------------------

revoke execute on function public.guard_job_update() from public, anon, authenticated;
revoke execute on function public.enforce_job_capacity() from public, anon, authenticated;
revoke execute on function public.close_job_when_full() from public, anon, authenticated;
revoke execute on function public.block_expired_application() from public, anon, authenticated;
revoke execute on function public.lock_job_capacity(bigint) from public, anon, authenticated;
revoke execute on function public.job_approved_count(bigint) from public, anon;
revoke execute on function public.job_is_expired(bigint) from public, anon;
revoke execute on function public.record_search(text) from public, anon;
grant execute on function public.job_approved_count(bigint) to authenticated;
grant execute on function public.job_is_expired(bigint) to authenticated;
grant execute on function public.record_search(text) to authenticated;
