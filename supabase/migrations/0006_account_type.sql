-- Hesap tipi: işçi veya işveren. Rol (worker/admin) yetki içindir; hesap tipi hangi deneyimin açılacağını belirler.
-- 0001–0005'ten sonra çalıştırılmalıdır.

alter table public.profiles
  add column account_type text not null default 'worker' check (account_type in ('worker', 'employer'));

-- 0005 ile ilan açmış (yönetici olmayan) hesaplar işveren olarak işaretlenir.
update public.profiles p
set account_type = 'employer'
where p.role <> 'admin'
  and exists (select 1 from public.jobs j where j.owner_id = p.id);

-- Kayıt: hesap tipi istemciden yalnızca 'worker' veya 'employer' olarak alınır; rol asla alınmaz.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, email, name, phone, account_type)
  values (
    new.id,
    lower(coalesce(new.email, '')),
    coalesce(nullif(left(trim(new.raw_user_meta_data ->> 'name'), 120), ''), 'Kullanıcı'),
    coalesce(left(trim(new.raw_user_meta_data ->> 'phone'), 40), ''),
    case when new.raw_user_meta_data ->> 'account_type' = 'employer' then 'employer' else 'worker' end
  );
  return new;
end;
$$;

-- Hesap tipini de yalnızca yönetici değiştirebilir (0001'deki kontrolün genişletilmiş hâli).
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
    ) then
      raise exception 'Bu işlem için yönetici yetkisi gerekir' using errcode = '42501';
    end if;
  end if;
  return new;
end;
$$;

-- RLS içinde profiles'a özyinelemesiz erişim için security definer.
create function public.is_employer_account()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.profiles where id = (select auth.uid()) and account_type = 'employer'
  );
$$;

revoke execute on function public.is_employer_account() from public, anon;
grant execute on function public.is_employer_account() to authenticated;

-- İlan açma: yalnızca işveren hesapları (yönetici "İlanları yönetici yönetir" politikasıyla devam eder).
drop policy "İlan sahibi ilan ekler" on public.jobs;
create policy "İşveren ilan ekler"
  on public.jobs for insert to authenticated
  with check (owner_id = (select auth.uid()) and (select public.is_employer_account()));

-- Başvuru: işveren hesapları başvuru yapamaz.
drop policy "Kendi adına başvur" on public.applications;
create policy "Kendi adına başvur"
  on public.applications for insert to authenticated
  with check (
    user_id = (select auth.uid())
    and status = 'İnceleniyor'
    and not (select public.is_employer_account())
    and exists (
      select 1 from public.jobs j
      where j.id = job_id and j.is_active and j.owner_id is distinct from (select auth.uid())
    )
  );

-- Davet: yalnızca işveren (veya yönetici) hesapları gönderebilir.
drop policy "İşveren kendi ilanına davet gönderir" on public.job_invitations;
create policy "İşveren kendi ilanına davet gönderir"
  on public.job_invitations for insert to authenticated
  with check (
    employer_id = (select auth.uid())
    and status = 'pending'
    and ((select public.is_employer_account()) or (select public.is_admin()))
    and public.owns_job(job_id)
    and exists (select 1 from public.jobs j where j.id = job_id and j.is_active)
  );

-- Davet yalnızca işçi hesaplarına gider.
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
  if not exists (
    select 1 from public.profiles where id = new.worker_id and role = 'worker' and account_type = 'worker'
  ) then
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

-- İşçi listesi yalnızca işçi hesaplarını içerir (dönen sütunlar 0005 ile aynı).
create or replace function public.list_workers()
returns table (
  id uuid,
  name text,
  avatar text,
  bio text,
  skills text[],
  verified boolean,
  badge_count integer,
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
    p.bio,
    p.skills,
    p.verified,
    cardinality(p.unlocked_badge_ids),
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
    and p.role = 'worker'
    and p.account_type = 'worker'
    and p.id <> (select auth.uid())
  order by p.verified desc, p.created_at
  limit 100;
$$;
