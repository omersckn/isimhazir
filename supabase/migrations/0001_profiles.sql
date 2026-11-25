-- Kullanıcı profilleri, roller ve satır bazlı güvenlik (RLS).
-- Şifreler burada tutulmaz; kimlik doğrulama Supabase Auth'tadır (auth.users).

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  email text not null default '',
  name text not null default 'Kullanıcı' check (char_length(name) <= 120),
  phone text not null default '' check (char_length(phone) <= 40),
  bio text not null default '' check (char_length(bio) <= 4000),
  -- Küçültülmüş data URL. İleride Supabase Storage'a taşınmalı.
  avatar text check (char_length(avatar) <= 400000),
  skills text[] not null default '{}',
  role text not null default 'worker' check (role in ('worker', 'admin')),
  verified boolean not null default false,
  balance integer not null default 0 check (balance >= 0),
  unlocked_badge_ids integer[] not null default '{}',
  showcased_badge_ids integer[] not null default '{}',
  created_at timestamptz not null default now(),
  constraint showcase_is_unlocked check (
    showcased_badge_ids <@ unlocked_badge_ids and cardinality(showcased_badge_ids) <= 5
  )
);

-- Yönetici kontrolü. security definer: RLS politikaları içinde özyinelemeyi önler.
create function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.profiles where id = (select auth.uid()) and role = 'admin'
  );
$$;

-- Yeni hesap açıldığında profil oluştur.
-- Kayıt sırasında istemciden gelen veriden yalnızca ad ve telefon alınır; rol asla alınmaz.
create function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, email, name, phone)
  values (
    new.id,
    lower(coalesce(new.email, '')),
    coalesce(nullif(left(trim(new.raw_user_meta_data ->> 'name'), 120), ''), 'Kullanıcı'),
    coalesce(left(trim(new.raw_user_meta_data ->> 'phone'), 40), '')
  );
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- E-posta değişikliği onaylandığında profili eşitle.
create function public.handle_user_email_change()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.profiles set email = lower(coalesce(new.email, '')) where id = new.id;
  return new;
end;
$$;

create trigger on_auth_user_email_changed
  after update of email on auth.users
  for each row when (old.email is distinct from new.email)
  execute function public.handle_user_email_change();

-- Yetki alanlarını yalnızca yönetici değiştirebilir.
-- security invoker olmalı: current_user, isteği yapan API rolünü göstersin.
-- (SQL Editor ve security definer fonksiyonlar bu kontrolün dışındadır.)
create function public.protect_profile_columns()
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
    ) then
      raise exception 'Bu işlem için yönetici yetkisi gerekir' using errcode = '42501';
    end if;
  end if;
  return new;
end;
$$;

create trigger protect_profile_columns
  before update on public.profiles
  for each row execute function public.protect_profile_columns();

-- Para çekme simülasyonu: kullanıcı yalnızca kendi bakiyesini sıfırlayabilir.
create function public.withdraw_balance()
returns void
language sql
security definer
set search_path = ''
as $$
  update public.profiles set balance = 0 where id = (select auth.uid());
$$;

alter table public.profiles enable row level security;

create policy "Kendi profilini veya yönetici olarak herkesi gör"
  on public.profiles for select to authenticated
  using (id = (select auth.uid()) or (select public.is_admin()));

create policy "Kendi profilini veya yönetici olarak herkesi güncelle"
  on public.profiles for update to authenticated
  using (id = (select auth.uid()) or (select public.is_admin()))
  with check (id = (select auth.uid()) or (select public.is_admin()));

-- Ekleme ve silme yalnızca auth.users üzerinden (tetikleyici / cascade) yapılır.
revoke all on public.profiles from anon, authenticated;
grant select, update on public.profiles to authenticated;

revoke execute on function public.is_admin() from public, anon;
revoke execute on function public.withdraw_balance() from public, anon;
grant execute on function public.is_admin() to authenticated;
grant execute on function public.withdraw_balance() to authenticated;
