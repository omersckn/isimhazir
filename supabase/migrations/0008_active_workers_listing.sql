-- İşçi havuzu: profil bilgileri (unvan, konum), net görünürlük kuralı ve genişletilmiş işçi listesi.
-- 0001–0007'den sonra çalıştırılmalıdır.

-- ---------------------------------------------------------------------------
-- 1) Profil alanları
-- ---------------------------------------------------------------------------

alter table public.profiles
  -- Kısa unvan/özet: "Deneyimli garson", "Forklift operatörü" vb.
  add column headline text not null default '' check (char_length(headline) <= 80),
  -- Serbest metin konum: "Kadıköy, İstanbul" vb.
  add column location text not null default '' check (char_length(location) <= 80),
  -- Yalnızca yönetici hesapları için: işçi havuzunda (İşçiler sekmesi) görünsün mü?
  add column worker_pool_visible boolean not null default false;

-- Hesap tipi gibi havuz görünürlüğünü de yalnızca yönetici değiştirebilir (0006'daki kontrolün genişletilmiş hâli).
create or replace function public.protect_profile_columns()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if current_user in ('anon', 'authenticated') then
    if new.id is distinct from old.id
      or new.email is distinct from old.email
      or new.created_at is distinct from old.created_at then
      raise exception 'Bu alan değiştirilemez' using errcode = '42501';
    end if;

    if not public.is_admin() and (
      new.role is distinct from old.role
      or new.verified is distinct from old.verified
      or new.balance is distinct from old.balance
      or new.unlocked_badge_ids is distinct from old.unlocked_badge_ids
      or new.account_type is distinct from old.account_type
      or new.worker_pool_visible is distinct from old.worker_pool_visible
    ) then
      raise exception 'Bu işlem için yönetici yetkisi gerekir' using errcode = '42501';
    end if;
  end if;
  return new;
end;
$$;

-- ---------------------------------------------------------------------------
-- 2) Tek görünürlük kuralı
-- İşçi havuzunda görünen, davet edilebilen ve işverenin mesaj başlatabildiği hesaplar:
--   account_type = 'worker' VE (role = 'worker' VEYA (role = 'admin' VE worker_pool_visible))
-- Profilin dolu olması (beceri, biyografi vb.) şart değildir: yeni açılmış işçi hesapları da görünür.
-- (0007'deki fonksiyonun yerini alır; 0007 mesaj politikası da bu kuralı kullanır.)
-- ---------------------------------------------------------------------------

create or replace function public.is_worker_account(p_user_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.profiles
    where id = p_user_id
      and account_type = 'worker'
      and (role = 'worker' or (role = 'admin' and worker_pool_visible))
  );
$$;

-- Davet de aynı kurala uyar (yalnızca işçi kontrolü değişti).
create or replace function public.handle_job_invitation()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  job_title text;
  job_company text;
begin
  if not public.is_worker_account(new.worker_id) then
    raise exception 'Davet yalnızca işçi hesaplarına gönderilebilir' using errcode = '22023';
  end if;

  select title, company into job_title, job_company from public.jobs where id = new.job_id;

  insert into public.notifications (target_user_id, type, title, body)
  values (
    new.worker_id,
    'invitation',
    'Yeni İş Daveti',
    coalesce(job_company, '') || ' sizi "' || coalesce(job_title, '') || '" ilanına davet etti.'
      || case when btrim(new.message) <> '' then ' Mesaj: ' || btrim(new.message) else '' end
  );
  return new;
end;
$$;

-- ---------------------------------------------------------------------------
-- 3) İşçi listesi: dönen sütunlar değiştiği için önce kaldırılır.
-- Telefon, e-posta ve bakiye paylaşılmaz.
-- ---------------------------------------------------------------------------

drop function if exists public.list_workers();

create function public.list_workers()
returns table (
  id uuid,
  name text,
  avatar text,
  headline text,
  location text,
  bio text,
  skills text[],
  verified boolean,
  badge_count integer,
  showcased_badge_ids integer[],
  completed_jobs integer,
  experience jsonb,
  applied_categories text[],
  member_since timestamptz
)
language sql
stable
security definer
set search_path = ''
as $$
  select
    p.id,
    p.name,
    p.avatar,
    p.headline,
    p.location,
    p.bio,
    p.skills,
    p.verified,
    cardinality(p.unlocked_badge_ids),
    p.showcased_badge_ids,
    (select count(*)::integer from public.applications a where a.user_id = p.id and a.status = 'approved'),
    coalesce((
      select jsonb_object_agg(s.category, s.n)
      from (
        select j.category, count(*) as n
        from public.applications a join public.jobs j on j.id = a.job_id
        where a.user_id = p.id and a.status = 'approved'
        group by j.category
      ) s
    ), '{}'::jsonb),
    coalesce((
      select array_agg(distinct j.category)
      from public.applications a join public.jobs j on j.id = a.job_id
      where a.user_id = p.id
    ), '{}'),
    p.created_at
  from public.profiles p
  where (select auth.uid()) is not null
    and p.id <> (select auth.uid())
    and p.account_type = 'worker'
    and (p.role = 'worker' or (p.role = 'admin' and p.worker_pool_visible))
  -- Doğrulanmışlar ve profili dolu olanlar önce; ardından en yeni hesaplar (yeni işçiler sınırın dışında kalmasın).
  order by
    p.verified desc,
    (cardinality(p.skills) > 0 or btrim(p.bio) <> '' or btrim(p.headline) <> '') desc,
    p.created_at desc
  limit 500;
$$;

-- Başvurular sekmesindeki profil penceresi de aynı bilgileri gösterir.
drop function if exists public.list_incoming_applications();

create function public.list_incoming_applications()
returns table (
  id bigint,
  job_id bigint,
  job_title text,
  job_category text,
  status text,
  created_at timestamptz,
  worker_id uuid,
  worker_name text,
  worker_avatar text,
  worker_headline text,
  worker_location text,
  worker_bio text,
  worker_skills text[],
  worker_verified boolean,
  worker_badge_count integer,
  worker_showcased_badge_ids integer[],
  worker_completed_jobs integer,
  worker_experience jsonb,
  worker_member_since timestamptz
)
language sql
stable
security definer
set search_path = ''
as $$
  select
    a.id,
    a.job_id,
    j.title,
    j.category,
    a.status,
    a.created_at,
    p.id,
    p.name,
    p.avatar,
    p.headline,
    p.location,
    p.bio,
    p.skills,
    p.verified,
    cardinality(p.unlocked_badge_ids),
    p.showcased_badge_ids,
    (select count(*)::integer from public.applications x where x.user_id = p.id and x.status = 'approved'),
    coalesce((
      select jsonb_object_agg(s.category, s.n)
      from (
        select jx.category, count(*) as n
        from public.applications x join public.jobs jx on jx.id = x.job_id
        where x.user_id = p.id and x.status = 'approved'
        group by jx.category
      ) s
    ), '{}'::jsonb),
    p.created_at
  from public.applications a
  join public.jobs j on j.id = a.job_id
  join public.profiles p on p.id = a.user_id
  where j.owner_id = (select auth.uid())
  order by a.created_at desc
  limit 500;
$$;

revoke execute on function public.list_workers() from public, anon;
revoke execute on function public.list_incoming_applications() from public, anon;
grant execute on function public.list_workers() to authenticated;
grant execute on function public.list_incoming_applications() to authenticated;
