-- İşveren modu: ilan sahipliği, görseller, başvuru onay/ret, iş davetleri ve görsel depolama.
-- 0001–0004'ten sonra çalıştırılmalıdır.

-- ---------------------------------------------------------------------------
-- 1) İlanlar: sahiplik, görseller, aktiflik
-- ---------------------------------------------------------------------------

-- Varsayılan, sütun eklendikten sonra atanır; böylece mevcut (yönetici/örnek) ilanlarda owner_id null kalır.
alter table public.jobs
  add column owner_id uuid references public.profiles (id) on delete cascade,
  add column cover_image_url text,
  add column gallery_urls text[] not null default '{}',
  add column is_active boolean not null default true;

alter table public.jobs alter column owner_id set default auth.uid();

-- Artık ilanı her kullanıcı açabildiği için metin alanlarına üst sınır.
alter table public.jobs
  add constraint jobs_title_len check (char_length(title) between 1 and 120),
  add constraint jobs_company_len check (char_length(company) between 1 and 120),
  add constraint jobs_location_len check (char_length(location) <= 120),
  add constraint jobs_pay_len check (char_length(pay) <= 60),
  add constraint jobs_category_len check (char_length(category) <= 60),
  add constraint jobs_work_type_len check (char_length(work_type) <= 40),
  add constraint jobs_hours_len check (char_length(hours) <= 60),
  add constraint jobs_date_label_len check (char_length(date_label) <= 80),
  add constraint jobs_difficulty_len check (char_length(difficulty) <= 60),
  add constraint jobs_description_len check (char_length(description) <= 4000),
  add constraint jobs_gallery_max check (cardinality(gallery_urls) <= 6);

create index jobs_owner_id_idx on public.jobs (owner_id);
create index jobs_active_created_idx on public.jobs (is_active, created_at desc);

-- Yalnızca bu projenin job-images bucket'ında, ilan sahibinin klasöründeki dosyalar kabul edilir.
create function public.is_owned_job_image(url text, owner uuid)
returns boolean
language sql
immutable
set search_path = ''
as $$
  select url like 'http%://%/storage/v1/object/public/job-images/' || owner::text || '/%'
    and url not like '%..%';
$$;

-- Yönetici olmayan API istekleri için: sahiplik, puan ve tarih alanları elle ayarlanamaz;
-- görsel adresleri sahibin kendi klasörüne işaret etmelidir.
-- security invoker: current_user, isteği yapan API rolünü göstersin.
create function public.protect_job_columns()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  img text;
begin
  if current_user in ('anon', 'authenticated') and not public.is_admin() then
    if tg_op = 'INSERT' then
      new.owner_id := auth.uid();
      new.rating := 5.0;
      new.reviews := 0;
      new.created_at := now();
    elsif new.owner_id is distinct from old.owner_id
      or new.rating is distinct from old.rating
      or new.reviews is distinct from old.reviews
      or new.created_at is distinct from old.created_at then
      raise exception 'Bu alan değiştirilemez' using errcode = '42501';
    end if;

    if new.cover_image_url is not null and not public.is_owned_job_image(new.cover_image_url, new.owner_id) then
      raise exception 'Geçersiz kapak görseli adresi' using errcode = '22023';
    end if;
    foreach img in array new.gallery_urls loop
      if not public.is_owned_job_image(img, new.owner_id) then
        raise exception 'Geçersiz galeri görseli adresi' using errcode = '22023';
      end if;
    end loop;
  end if;
  return new;
end;
$$;

create trigger protect_job_columns
  before insert or update on public.jobs
  for each row execute function public.protect_job_columns();

-- RLS politikaları arasında (jobs <-> applications) özyinelemeyi önlemek için security definer yardımcılar.
create function public.owns_job(p_job_id bigint)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (select 1 from public.jobs where id = p_job_id and owner_id = (select auth.uid()));
$$;

create function public.has_applied(p_job_id bigint)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (select 1 from public.applications where job_id = p_job_id and user_id = (select auth.uid()));
$$;

-- Görme: aktif ilanlar herkese; pasif ilanlar sahibine, başvuranlara (başvurularım ekranında başlık görünsün) ve yöneticiye.
drop policy "İlanları herkes görür" on public.jobs;
create policy "Aktif ilanları herkes görür"
  on public.jobs for select to authenticated
  using (
    is_active
    or owner_id = (select auth.uid())
    or (select public.is_admin())
    or public.has_applied(id)
  );

-- "İlanları yönetici yönetir" (for all) politikası olduğu gibi korunur.
create policy "İlan sahibi ilan ekler"
  on public.jobs for insert to authenticated
  with check (owner_id = (select auth.uid()));
create policy "İlan sahibi ilanını günceller"
  on public.jobs for update to authenticated
  using (owner_id = (select auth.uid()))
  with check (owner_id = (select auth.uid()));
create policy "İlan sahibi ilanını siler"
  on public.jobs for delete to authenticated
  using (owner_id = (select auth.uid()));

-- ---------------------------------------------------------------------------
-- 2) Başvurular: işveren görür ve onaylar/reddeder
-- ---------------------------------------------------------------------------

-- Başvuru yalnızca aktif ve başkasına ait ilana yapılabilir.
drop policy "Kendi adına başvur" on public.applications;
create policy "Kendi adına başvur"
  on public.applications for insert to authenticated
  with check (
    user_id = (select auth.uid())
    and status = 'İnceleniyor'
    and exists (
      select 1 from public.jobs j
      where j.id = job_id and j.is_active and j.owner_id is distinct from (select auth.uid())
    )
  );

create policy "İlan sahibi gelen başvuruları görür"
  on public.applications for select to authenticated
  using (public.owns_job(job_id));

create policy "İlan sahibi başvuruyu onaylar veya reddeder"
  on public.applications for update to authenticated
  using (public.owns_job(job_id))
  with check (public.owns_job(job_id) and status in ('approved', 'rejected'));

-- API üzerinden yalnızca durum sütunu güncellenebilir (job_id / user_id değiştirilemez).
revoke update on public.applications from authenticated;
grant update (status) on public.applications to authenticated;

-- Durum değişince başvuran işçiye bildirim.
create function public.notify_application_status()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  job_title text;
  job_company text;
begin
  if new.status is not distinct from old.status or new.status not in ('approved', 'rejected') then
    return new;
  end if;

  select title, company into job_title, job_company from public.jobs where id = new.job_id;

  insert into public.notifications (target_user_id, type, title, body)
  values (
    new.user_id,
    'applications',
    case when new.status = 'approved' then 'İşe Kabul Edildiniz' else 'Başvurunuz Sonuçlandı' end,
    case when new.status = 'approved'
      then coalesce(job_company, '') || ' - ' || coalesce(job_title, '') || ' ilanına başvurunuz onaylandı. Tebrikler!'
      else coalesce(job_company, '') || ' - ' || coalesce(job_title, '') || ' ilanı için bu sefer olumlu dönüş yapılamadı.'
    end
  );
  return new;
end;
$$;

create trigger on_application_status_changed
  after update of status on public.applications
  for each row execute function public.notify_application_status();

-- ---------------------------------------------------------------------------
-- 3) İş davetleri
-- ---------------------------------------------------------------------------

create table public.job_invitations (
  id bigint generated by default as identity primary key,
  job_id bigint not null references public.jobs (id) on delete cascade,
  employer_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  worker_id uuid not null references public.profiles (id) on delete cascade,
  message text not null default '' check (char_length(message) <= 1000),
  status text not null default 'pending' check (status in ('pending', 'accepted', 'declined')),
  created_at timestamptz not null default now(),
  unique (job_id, worker_id),
  check (worker_id <> employer_id)
);

create index job_invitations_worker_idx on public.job_invitations (worker_id);
create index job_invitations_employer_idx on public.job_invitations (employer_id);

alter table public.job_invitations enable row level security;

create policy "Davetin tarafları görür"
  on public.job_invitations for select to authenticated
  using (
    employer_id = (select auth.uid())
    or worker_id = (select auth.uid())
    or (select public.is_admin())
  );

-- İşveren yalnızca kendi aktif ilanı için, işçi rolündeki birine davet gönderebilir.
create policy "İşveren kendi ilanına davet gönderir"
  on public.job_invitations for insert to authenticated
  with check (
    employer_id = (select auth.uid())
    and status = 'pending'
    and public.owns_job(job_id)
    and exists (select 1 from public.jobs j where j.id = job_id and j.is_active)
  );

create policy "İşçi daveti yanıtlar"
  on public.job_invitations for update to authenticated
  using (worker_id = (select auth.uid()))
  with check (worker_id = (select auth.uid()) and status in ('accepted', 'declined'));

create policy "İşveren davetini geri çeker"
  on public.job_invitations for delete to authenticated
  using (employer_id = (select auth.uid()));

revoke all on public.job_invitations from anon, authenticated;
grant select, insert, delete on public.job_invitations to authenticated;
grant update (status) on public.job_invitations to authenticated;

-- Davet edilen kişinin işçi olduğu ve bildirim; security definer çünkü davet eden diğer profilleri göremez.
create function public.handle_job_invitation()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  job_title text;
  job_company text;
begin
  if not exists (select 1 from public.profiles where id = new.worker_id and role = 'worker') then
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

-- before: işçi kontrolü başarısızsa satır hiç eklenmez.
create trigger on_job_invitation_created
  before insert on public.job_invitations
  for each row execute function public.handle_job_invitation();

-- ---------------------------------------------------------------------------
-- 4) İşverenin görebildiği herkese açık işçi bilgileri
-- profiles RLS'i yalnızca kendini gösterir; telefon, e-posta ve bakiye burada da paylaşılmaz.
-- ---------------------------------------------------------------------------

create function public.list_workers()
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
    and p.id <> (select auth.uid())
  order by p.verified desc, p.created_at
  limit 100;
$$;

-- Yalnızca çağıranın ilanlarına gelen başvurular, başvuranın herkese açık bilgileriyle.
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
  worker_bio text,
  worker_skills text[],
  worker_verified boolean,
  worker_badge_count integer,
  worker_completed_jobs integer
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
    p.bio,
    p.skills,
    p.verified,
    cardinality(p.unlocked_badge_ids),
    (select count(*)::integer from public.applications x where x.user_id = p.id and x.status = 'approved')
  from public.applications a
  join public.jobs j on j.id = a.job_id
  join public.profiles p on p.id = a.user_id
  where j.owner_id = (select auth.uid())
  order by a.created_at desc
  limit 500;
$$;

revoke execute on function public.owns_job(bigint) from public, anon;
revoke execute on function public.has_applied(bigint) from public, anon;
revoke execute on function public.list_workers() from public, anon;
revoke execute on function public.list_incoming_applications() from public, anon;
grant execute on function public.owns_job(bigint) to authenticated;
grant execute on function public.has_applied(bigint) to authenticated;
grant execute on function public.list_workers() to authenticated;
grant execute on function public.list_incoming_applications() to authenticated;
-- Tetikleyici fonksiyonları API üzerinden çağrılamamalı.
revoke execute on function public.notify_application_status() from public, anon, authenticated;
revoke execute on function public.handle_job_invitation() from public, anon, authenticated;

-- ---------------------------------------------------------------------------
-- 5) Storage: job-images bucket'ı
-- Herkese açık okuma (ilan görselleri). Yazma yalnızca kendi klasörüne: <kullanıcı id>/<dosya>.
-- ---------------------------------------------------------------------------

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('job-images', 'job-images', true, 5242880, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do nothing;

create policy "İlan görselini kendi klasörüne yükle"
  on storage.objects for insert to authenticated
  with check (bucket_id = 'job-images' and (storage.foldername(name))[1] = (select auth.uid())::text);

-- Silme işlemi seçme yetkisi de ister; herkese açık URL'ler bu politikadan bağımsız çalışır.
create policy "Kendi ilan görsellerini listele"
  on storage.objects for select to authenticated
  using (bucket_id = 'job-images' and (storage.foldername(name))[1] = (select auth.uid())::text);

create policy "Kendi ilan görselini güncelle"
  on storage.objects for update to authenticated
  using (bucket_id = 'job-images' and (storage.foldername(name))[1] = (select auth.uid())::text)
  with check (bucket_id = 'job-images' and (storage.foldername(name))[1] = (select auth.uid())::text);

create policy "Kendi ilan görselini sil"
  on storage.objects for delete to authenticated
  using (bucket_id = 'job-images' and (storage.foldername(name))[1] = (select auth.uid())::text);
