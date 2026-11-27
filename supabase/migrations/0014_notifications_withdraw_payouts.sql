-- İşveren bildirimleri, başvuru geri çekme, gerçek liderlik tablosu ve kalıcı IBAN / para çekme kaydı.
-- 0001–0013'ten sonra çalıştırılmalıdır.
--
-- 1) İlan sahibine "Yeni Başvuru" bildirimi (işveren panosundaki bildirim zili için).
-- 2) withdraw_application: işçi yalnızca bekleyen ('İnceleniyor') başvurusunu geri çeker; işverene bildirim gider.
-- 3) list_top_workers: işverenlerin verdiği gerçek puanlardan liderlik tablosu (sahte TOP_WORKERS yerine).
-- 4) payout_accounts: işçinin IBAN'ı (TR + mod-97 doğrulaması, yalnızca sahibi görür).
--    withdrawals + withdraw_balance: bakiye çekimi kayıtlı IBAN gerektirir ve kayıt altına alınır
--    (simülasyon; gerçek banka transferi yapılmaz).

-- ---------------------------------------------------------------------------
-- 1) İşverene yeni başvuru bildirimi
-- ---------------------------------------------------------------------------

create function public.notify_owner_application_created()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  j record;
  worker_name text;
begin
  select owner_id, title into j from public.jobs where id = new.job_id;
  if j.owner_id is null or j.owner_id = new.user_id then
    return new;
  end if;
  select name into worker_name from public.profiles where id = new.user_id;
  insert into public.notifications (target_user_id, type, title, body)
  values (j.owner_id, 'applications', 'Yeni Başvuru',
          coalesce(worker_name, 'Bir işçi') || ' "' || coalesce(j.title, 'ilan') || '" ilanına başvurdu.');
  return new;
end;
$$;

create trigger on_application_created_notify_owner
  after insert on public.applications
  for each row execute function public.notify_owner_application_created();

-- ---------------------------------------------------------------------------
-- 2) Başvuruyu geri çekme
-- ---------------------------------------------------------------------------

-- Yalnızca kendi, bekleyen başvurusu. Onaylanan/reddedilen başvurular (iş kaydı, geçmiş) korunur.
create function public.withdraw_application(p_application_id bigint)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  a public.applications;
  j record;
  worker_name text;
begin
  select * into a from public.applications
  where id = p_application_id and user_id = (select auth.uid())
  for update;
  if not found then
    raise exception 'Başvuru bulunamadı' using errcode = 'P0002';
  end if;
  if a.status <> 'İnceleniyor' then
    raise exception 'Yalnızca bekleyen başvurular geri çekilebilir' using errcode = '22023';
  end if;
  if exists (select 1 from public.job_assignments where application_id = a.id) then
    raise exception 'Bu başvurunun iş kaydı var; geri çekilemez' using errcode = '22023';
  end if;

  select owner_id, title into j from public.jobs where id = a.job_id;
  delete from public.applications where id = a.id;

  if j.owner_id is not null then
    select name into worker_name from public.profiles where id = a.user_id;
    insert into public.notifications (target_user_id, type, title, body)
    values (j.owner_id, 'applications', 'Başvuru Geri Çekildi',
            coalesce(worker_name, 'Bir işçi') || ' "' || coalesce(j.title, 'ilan') || '" ilanına yaptığı başvuruyu geri çekti.');
  end if;
end;
$$;

-- ---------------------------------------------------------------------------
-- 3) Gerçek liderlik tablosu
-- ---------------------------------------------------------------------------

-- İşverenlerin işçilere verdiği puanlar; en az p_min_reviews değerlendirme. Herkese açık profil bilgileri.
create function public.list_top_workers(p_limit integer default 10, p_min_reviews integer default 2)
returns table (
  id uuid,
  name text,
  avatar text,
  headline text,
  showcased_badge_ids integer[],
  avg_rating numeric,
  review_count integer,
  completed_jobs integer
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
    p.showcased_badge_ids,
    round(avg(r.rating)::numeric, 2),
    count(r.id)::integer,
    (select count(*)::integer from public.job_assignments a
      where a.worker_id = p.id and (a.work_approved_at is not null or a.payout_status = 'paid'))
  from public.reviews r
  join public.profiles p on p.id = r.reviewee_id
  where (select auth.uid()) is not null
    and r.reviewer_role = 'employer'
    and p.account_type = 'worker'
    and (p.role = 'worker' or (p.role = 'admin' and p.worker_pool_visible))
  group by p.id
  having count(r.id) >= greatest(1, p_min_reviews)
  order by avg(r.rating) desc, count(r.id) desc, p.created_at
  limit least(greatest(p_limit, 1), 50);
$$;

-- ---------------------------------------------------------------------------
-- 4) IBAN ve para çekme kaydı
-- ---------------------------------------------------------------------------

-- TR IBAN: "TR" + 24 rakam, ISO 13616 mod-97 sağlaması.
create function public.is_valid_tr_iban(p_iban text)
returns boolean
language plpgsql
immutable
set search_path = ''
as $$
declare
  s text := upper(regexp_replace(coalesce(p_iban, ''), '\s', '', 'g'));
  rearranged text;
  numeric_str text := '';
  ch text;
  remainder integer := 0;
  i integer;
begin
  if s !~ '^TR[0-9]{24}$' then
    return false;
  end if;
  rearranged := substr(s, 5) || substr(s, 1, 4);
  for i in 1..length(rearranged) loop
    ch := substr(rearranged, i, 1);
    if ch ~ '[A-Z]' then
      numeric_str := numeric_str || (ascii(ch) - 55)::text;
    else
      numeric_str := numeric_str || ch;
    end if;
  end loop;
  for i in 1..length(numeric_str) loop
    remainder := (remainder * 10 + substr(numeric_str, i, 1)::integer) % 97;
  end loop;
  return remainder = 1;
end;
$$;

create table public.payout_accounts (
  id bigint generated by default as identity primary key,
  user_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  iban text not null check (public.is_valid_tr_iban(iban)),
  holder_name text not null check (char_length(btrim(holder_name)) between 2 and 80),
  bank_name text not null default '' check (char_length(bank_name) <= 60),
  created_at timestamptz not null default now(),
  unique (user_id, iban)
);

create index payout_accounts_user_idx on public.payout_accounts (user_id);

-- Kayıtlı IBAN sayısı sınırı (kişi başı 3).
create function public.limit_payout_accounts()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  new.iban := upper(regexp_replace(new.iban, '\s', '', 'g'));
  if (select count(*) from public.payout_accounts where user_id = new.user_id) >= 3 then
    raise exception 'En fazla 3 IBAN kaydedebilirsin' using errcode = '22023';
  end if;
  return new;
end;
$$;

create trigger limit_payout_accounts
  before insert on public.payout_accounts
  for each row execute function public.limit_payout_accounts();

alter table public.payout_accounts enable row level security;

create policy "Kendi IBAN'larını görür"
  on public.payout_accounts for select to authenticated
  using (user_id = (select auth.uid()));
create policy "Kendi adına IBAN ekler"
  on public.payout_accounts for insert to authenticated
  with check (user_id = (select auth.uid()));
create policy "Kendi IBAN'ını siler"
  on public.payout_accounts for delete to authenticated
  using (user_id = (select auth.uid()));

revoke all on public.payout_accounts from anon, authenticated;
grant select, delete on public.payout_accounts to authenticated;
grant insert (iban, holder_name, bank_name) on public.payout_accounts to authenticated;

-- Çekim kaydı: IBAN silinse de kayıt kalır (son 4 hane ve banka kopyası).
create table public.withdrawals (
  id bigint generated by default as identity primary key,
  user_id uuid not null references public.profiles (id) on delete cascade,
  amount integer not null check (amount > 0),
  iban_last4 text not null check (iban_last4 ~ '^[0-9]{4}$'),
  bank_name text not null default '',
  ref text not null,
  created_at timestamptz not null default now()
);

create index withdrawals_user_idx on public.withdrawals (user_id, created_at desc);

alter table public.withdrawals enable row level security;

create policy "Kendi çekimlerini görür"
  on public.withdrawals for select to authenticated
  using (user_id = (select auth.uid()));

-- Yazma yalnızca withdraw_balance ile.
revoke all on public.withdrawals from anon, authenticated;
grant select on public.withdrawals to authenticated;

-- 0001'deki fonksiyonun yerini alır: bakiyenin tamamı seçilen (veya ilk kayıtlı) IBAN'a çekilir ve kaydedilir.
-- Simülasyon: gerçek banka transferi yapılmaz.
drop function if exists public.withdraw_balance();

create function public.withdraw_balance(p_account_id bigint default null)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  me uuid := (select auth.uid());
  v_balance integer;
  acc public.payout_accounts;
  v_ref text;
begin
  if me is null then
    raise exception 'Oturum açmanız gerekiyor' using errcode = '42501';
  end if;

  select * into acc from public.payout_accounts
  where user_id = me and (p_account_id is null or id = p_account_id)
  order by created_at
  limit 1;
  if not found then
    raise exception 'Para çekmek için önce Ayarlar > Ödeme Yöntemleri bölümünden IBAN ekle' using errcode = '22023';
  end if;

  select balance into v_balance from public.profiles where id = me for update;
  if coalesce(v_balance, 0) <= 0 then
    raise exception 'Çekilebilir bakiye bulunmuyor' using errcode = '22023';
  end if;

  v_ref := 'WD-' || to_char(now(), 'YYMMDD') || '-' || upper(encode(extensions.gen_random_bytes(3), 'hex'));
  insert into public.withdrawals (user_id, amount, iban_last4, bank_name, ref)
  values (me, v_balance, right(acc.iban, 4), acc.bank_name, v_ref);
  update public.profiles set balance = 0 where id = me;
  return v_ref;
end;
$$;

-- ---------------------------------------------------------------------------
-- 5) Yetkiler
-- ---------------------------------------------------------------------------

revoke execute on function public.notify_owner_application_created() from public, anon, authenticated;
revoke execute on function public.limit_payout_accounts() from public, anon, authenticated;
revoke execute on function public.withdraw_application(bigint) from public, anon;
revoke execute on function public.list_top_workers(integer, integer) from public, anon;
revoke execute on function public.withdraw_balance(bigint) from public, anon;
grant execute on function public.withdraw_application(bigint) to authenticated;
grant execute on function public.list_top_workers(integer, integer) to authenticated;
grant execute on function public.withdraw_balance(bigint) to authenticated;
grant execute on function public.is_valid_tr_iban(text) to authenticated;
