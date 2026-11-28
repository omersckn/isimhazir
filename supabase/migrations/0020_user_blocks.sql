-- Kullanıcı engelleme (App Store 1.2 / Google Play UGC moderasyonu).
-- 0001–0019'dan sonra çalıştırılmalıdır.
--
-- Güvenlik özeti:
--  * Kullanıcı yalnızca kendi engelleme kayıtlarını görür, ekler ve siler (blocker_id = auth.uid()).
--  * İki kullanıcı arasında HERHANGİ bir yönde engel varsa veritabanı düzeyinde yeni konuşma, mesaj,
--    iş başvurusu (daveti kabul ederek başvuru dahil) ve iş daveti oluşturulamaz (tetikleyiciler).
--  * Karşı tarafın seni engellediği bilgisi tablodan okunamaz; istemci yalnızca gizlenecek kişilerin
--    listesini my_block_relations() ile alır (içerik anında gizlensin diye).

create table public.user_blocks (
  blocker_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  blocked_id uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  constraint user_blocks_pkey primary key (blocker_id, blocked_id),
  constraint user_blocks_not_self check (blocker_id <> blocked_id)
);

-- "Beni kim engelledi" sorgusu ve ters yön kontrolü için.
create index user_blocks_blocked_idx on public.user_blocks (blocked_id);

-- ---------------------------------------------------------------------------
-- 1) Yardımcı: iki kullanıcı arasında herhangi bir yönde engel var mı?
-- security definer: RLS yalnızca kendi kayıtlarını gösterdiği için ters yön de görülebilsin.
-- Rastgele çiftler sorgulanamasın diye API'ye açılmaz; yalnızca tetikleyiciler kullanır.
-- ---------------------------------------------------------------------------
create function public.users_blocked(p_a uuid, p_b uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select p_a is not null and p_b is not null and exists (
    select 1 from public.user_blocks
    where (blocker_id = p_a and blocked_id = p_b)
       or (blocker_id = p_b and blocked_id = p_a)
  );
$$;

-- ---------------------------------------------------------------------------
-- 2) RLS
-- ---------------------------------------------------------------------------
alter table public.user_blocks enable row level security;

create policy "Kullanıcı kendi engellerini görür"
  on public.user_blocks for select to authenticated
  using (blocker_id = (select auth.uid()));

create policy "Kullanıcı kendi adına engeller"
  on public.user_blocks for insert to authenticated
  with check (blocker_id = (select auth.uid()) and blocked_id <> (select auth.uid()));

create policy "Kullanıcı kendi engelini kaldırır"
  on public.user_blocks for delete to authenticated
  using (blocker_id = (select auth.uid()));

-- Güncelleme yok: engel ya vardır ya yoktur. created_at sunucu saatidir.
revoke all on public.user_blocks from anon, authenticated;
grant select, delete on public.user_blocks to authenticated;
grant insert (blocked_id) on public.user_blocks to authenticated;

-- ---------------------------------------------------------------------------
-- 3) Engel varken yeni etkileşim oluşturulamaz
-- Hata: errcode 22023 + hint 'user_blocked'. Mesaj istemcide olduğu gibi gösterilebilir.
-- ---------------------------------------------------------------------------
create function public.block_guard_conversation()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if public.users_blocked(new.worker_id, new.employer_id) then
    raise exception 'Bu kullanıcıyla mesajlaşamazsın.' using errcode = '22023', hint = 'user_blocked';
  end if;
  return new;
end;
$$;

create trigger block_guard_conversation
  before insert on public.conversations
  for each row execute function public.block_guard_conversation();

create function public.block_guard_message()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  w uuid;
  e uuid;
begin
  select c.worker_id, c.employer_id into w, e from public.conversations c where c.id = new.conversation_id;
  if found and public.users_blocked(w, e) then
    raise exception 'Bu kullanıcıyla mesajlaşamazsın.' using errcode = '22023', hint = 'user_blocked';
  end if;
  return new;
end;
$$;

create trigger block_guard_message
  before insert on public.messages
  for each row execute function public.block_guard_message();

-- Başvuru: işçi ile ilan sahibi arasında engel (accept_job_invitation da bu yoldan başvuru ekler).
create function public.block_guard_application()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  owner uuid;
begin
  select j.owner_id into owner from public.jobs j where j.id = new.job_id;
  if public.users_blocked(new.user_id, owner) then
    raise exception 'Bu işverenin ilanlarına başvuru yapamazsın.' using errcode = '22023', hint = 'user_blocked';
  end if;
  return new;
end;
$$;

create trigger block_guard_application
  before insert on public.applications
  for each row execute function public.block_guard_application();

create function public.block_guard_invitation()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if public.users_blocked(new.employer_id, new.worker_id) then
    raise exception 'Bu kullanıcıya iş daveti gönderemezsin.' using errcode = '22023', hint = 'user_blocked';
  end if;
  return new;
end;
$$;

create trigger block_guard_invitation
  before insert on public.job_invitations
  for each row execute function public.block_guard_invitation();

-- ---------------------------------------------------------------------------
-- 4) İstemci için okuma fonksiyonları (yalnızca çağıranın kendi ilişkileri)
-- ---------------------------------------------------------------------------

-- Gizlenecek kullanıcılar: benim engellediklerim (blocked_by_me = true) ve beni engelleyenler.
create function public.my_block_relations()
returns table (user_id uuid, blocked_by_me boolean)
language sql
stable
security definer
set search_path = ''
as $$
  select r.user_id, bool_or(r.mine)
  from (
    select b.blocked_id as user_id, true as mine from public.user_blocks b where b.blocker_id = (select auth.uid())
    union all
    select b.blocker_id, false from public.user_blocks b where b.blocked_id = (select auth.uid())
  ) r
  where (select auth.uid()) is not null
  group by r.user_id;
$$;

-- "Engellenen Kullanıcılar" listesi: profiles RLS'i yalnızca kendini gösterdiği için herkese açık ad/foto
-- buradan döner. İşveren hesaplarında işletme adı ve logosu tercih edilir.
create function public.list_blocked_users()
returns table (
  user_id uuid,
  name text,
  avatar text,
  account_type text,
  blocked_at timestamptz
)
language sql
stable
security definer
set search_path = ''
as $$
  select
    p.id,
    coalesce(nullif(btrim(bz.name), ''), p.name),
    coalesce(bz.logo_url, p.avatar),
    p.account_type,
    b.created_at
  from public.user_blocks b
  join public.profiles p on p.id = b.blocked_id
  left join public.businesses bz on bz.owner_id = p.id
  where b.blocker_id = (select auth.uid())
  order by b.created_at desc
  limit 500;
$$;

revoke execute on function public.users_blocked(uuid, uuid) from public, anon, authenticated;
revoke execute on function public.block_guard_conversation() from public, anon, authenticated;
revoke execute on function public.block_guard_message() from public, anon, authenticated;
revoke execute on function public.block_guard_application() from public, anon, authenticated;
revoke execute on function public.block_guard_invitation() from public, anon, authenticated;
revoke execute on function public.my_block_relations() from public, anon;
revoke execute on function public.list_blocked_users() from public, anon;
grant execute on function public.my_block_relations() to authenticated;
grant execute on function public.list_blocked_users() to authenticated;
