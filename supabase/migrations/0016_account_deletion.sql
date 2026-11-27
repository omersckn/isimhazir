-- Uygulama içi hesap silme (App Store 5.1.1(v), Google Play hesap silme politikası) ve
-- web üzerinden silme talebi. 0001–0015'ten sonra çalıştırılmalıdır.
--
-- Silme modeli:
--   * Kullanıcı yalnızca KENDİ hesabını silebilir: fonksiyonlar parametre almaz, kimlik auth.uid()'den gelir.
--   * Silme, auth.users satırını kaldırır; geri kalan her şey mevcut "on delete cascade" zinciriyle gider:
--     auth.users → profiles → businesses, jobs (owner_id) → applications → job_assignments,
--     job_invitations, conversations → messages, saved_jobs, reviews (yazdığı ve hakkındaki),
--     notifications/notification_reads, payment_cards, payout_accounts, withdrawals, search_history;
--     ayrıca auth.identities / sessions / refresh_tokens (Supabase auth şeması).
--   * Koruma tetikleyicileri (prevent_job_delete_with_history, guard_job_update vb.) yalnızca
--     anon/authenticated rolleri için çalışır; security definer fonksiyon postgres olarak çalıştığından
--     cascade bunlara takılmaz.
--   * İşletme/ilan devri yoktur (işletme tek sahiplidir): işverenin işletmesi ve tüm ilanları kapatılıp
--     silinir; sonuçlanmamış başvurusu olan işçilere bildirim bırakılır.
--   * Para veya iş sürerken silme ENGELLENİR (kimse alacağını kaybetmesin):
--       - cüzdan bakiyesi > 0 (önce IBAN'a aktarılmalı),
--       - ödeme bekleyen iş (ready_to_pay), açık anlaşmazlık (disputed),
--       - başlamış ama ödemesi yapılmamış iş (işe giriş yapılmış veya iş teslim edilmiş),
--       - sistemdeki son yönetici hesabı.
--     Henüz başlamamış onaylı işler engel değildir: karşı tarafa bildirim gider, kayıt cascade ile kalkar.
--   * Storage (job-images/<uid>/...) dosyaları SQL'den silinemez (Supabase doğrudan silmeyi engeller);
--     istemci, silme RPC'sinden hemen önce Storage API ile kendi klasörünü temizler.

-- ---------------------------------------------------------------------------
-- 1) Engel hesaplama (iç yardımcı; API'ye kapalı)
-- ---------------------------------------------------------------------------

create function public.account_deletion_blockers(p_user_id uuid)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object(
    'balance', coalesce((select balance from public.profiles where id = p_user_id), 0),
    'ready_to_pay', (
      select count(*) from public.job_assignments
      where p_user_id in (worker_id, employer_id) and payout_status = 'ready_to_pay'
    ),
    'disputed', (
      select count(*) from public.job_assignments
      where p_user_id in (worker_id, employer_id) and payout_status = 'disputed'
    ),
    'in_progress', (
      select count(*) from public.job_assignments
      where p_user_id in (worker_id, employer_id)
        and payout_status = 'locked_until_verified'
        and (checked_in_at is not null or work_completed_at is not null)
    ),
    'last_admin', (
      exists (select 1 from public.profiles where id = p_user_id and role = 'admin')
      and not exists (select 1 from public.profiles where role = 'admin' and id <> p_user_id)
    )
  );
$$;

create function public.account_deletion_is_blocked(b jsonb)
returns boolean
language sql
immutable
set search_path = ''
as $$
  select (b->>'balance')::integer > 0
      or (b->>'ready_to_pay')::integer > 0
      or (b->>'disputed')::integer > 0
      or (b->>'in_progress')::integer > 0
      or (b->>'last_admin')::boolean;
$$;

-- ---------------------------------------------------------------------------
-- 2) Silme öncesi özet (salt okunur): onay penceresi neyin silineceğini ve engelleri gösterir
-- ---------------------------------------------------------------------------

create function public.account_deletion_status()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  uid uuid := (select auth.uid());
  b jsonb;
begin
  if uid is null then
    raise exception 'Oturum gerekli' using errcode = '28000';
  end if;
  if not exists (select 1 from public.profiles where id = uid) then
    raise exception 'Profil bulunamadı' using errcode = 'P0002';
  end if;

  b := public.account_deletion_blockers(uid);
  return b || jsonb_build_object(
    'blocked', public.account_deletion_is_blocked(b),
    'has_business', exists (select 1 from public.businesses where owner_id = uid),
    'jobs', (select count(*) from public.jobs where owner_id = uid),
    'applications', (select count(*) from public.applications where user_id = uid),
    'conversations', (select count(*) from public.conversations where uid in (worker_id, employer_id)),
    'reviews', (select count(*) from public.reviews where uid in (reviewer_id, reviewee_id))
  );
end;
$$;

-- ---------------------------------------------------------------------------
-- 3) Hesabı kalıcı olarak sil
-- ---------------------------------------------------------------------------

create function public.delete_my_account()
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := (select auth.uid());
  b jsonb;
begin
  if uid is null then
    raise exception 'Oturum gerekli' using errcode = '28000';
  end if;

  -- Profil satırı kilitlenir: aynı anda çalışan bakiye/ödeme işlemleri bu işlemin arkasına sıralanır,
  -- engel kontrolü ile silme arasında yeni bir ödeme araya giremez.
  perform 1 from public.profiles where id = uid for update;
  if not found then
    raise exception 'Profil bulunamadı' using errcode = 'P0002';
  end if;
  perform 1 from public.job_assignments where uid in (worker_id, employer_id) for update;

  b := public.account_deletion_blockers(uid);
  if public.account_deletion_is_blocked(b) then
    raise exception 'Hesap şu anda silinemez; devam eden ödeme, iş veya bakiye var.'
      using errcode = '22023', hint = 'account_deletion_blocked', detail = b::text;
  end if;

  -- İşveren: ilanlarına başvurmuş ve işi henüz başlamamış işçilere bilgi verilir.
  -- (Bildirimler alıcıya aittir; silinen kişinin adı yazılmaz.)
  insert into public.notifications (target_user_id, type, title, body)
  select distinct a.user_id, 'applications', 'İlan Kaldırıldı',
         '"' || j.title || '" ilanı, işveren hesabını kapattığı için yayından kaldırıldı.'
  from public.jobs j
  join public.applications a on a.job_id = j.id
  left join public.job_assignments ja on ja.application_id = a.id
  where j.owner_id = uid
    and a.user_id <> uid
    and a.status in ('İnceleniyor', 'approved')
    and (ja.id is null or ja.payout_status = 'locked_until_verified');

  -- İşçi: onaylanmış ama başlamamış işlerinin işverenine bilgi verilir.
  insert into public.notifications (target_user_id, type, title, body)
  select ja.employer_id, 'applications', 'Onaylı Katılım İptal Oldu',
         'Onayladığın bir çalışan hesabını kapattı; "' || j.title || '" için katılımı iptal oldu. Kontenjanı yeniden açabilirsin.'
  from public.job_assignments ja
  join public.jobs j on j.id = ja.job_id
  where ja.worker_id = uid
    and ja.payout_status = 'locked_until_verified'
    and ja.checked_in_at is null
    and ja.work_completed_at is null;

  -- Kimlik kaydı silinir; profil ve bağlı tüm veriler cascade ile kaldırılır.
  delete from auth.users where id = uid;
end;
$$;

revoke execute on function public.account_deletion_blockers(uuid) from public, anon, authenticated;
revoke execute on function public.account_deletion_is_blocked(jsonb) from public, anon, authenticated;
revoke execute on function public.account_deletion_status() from public, anon;
revoke execute on function public.delete_my_account() from public, anon;
grant execute on function public.account_deletion_status() to authenticated;
grant execute on function public.delete_my_account() to authenticated;

-- ---------------------------------------------------------------------------
-- 4) Web üzerinden silme talebi (/hesap-silme): uygulamaya erişemeyen kullanıcılar için
-- ---------------------------------------------------------------------------

create table public.account_deletion_requests (
  id bigint generated by default as identity primary key,
  email text not null
    check (char_length(email) between 5 and 254 and email ~* '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$'),
  note text not null default '' check (char_length(note) <= 1000),
  request_day date not null default current_date,
  status text not null default 'pending' check (status in ('pending', 'done', 'rejected')),
  created_at timestamptz not null default now()
);

-- Aynı adresten günde tek talep (basit tekrar/spam sınırı).
create unique index account_deletion_requests_daily_idx
  on public.account_deletion_requests (lower(email), request_day);

alter table public.account_deletion_requests enable row level security;

-- Herkes (oturumsuz da) talep bırakabilir ama hiçbir talebi okuyamaz.
create policy "Herkes silme talebi bırakabilir"
  on public.account_deletion_requests for insert to anon, authenticated
  with check (status = 'pending' and request_day = current_date);

create policy "Yöneticiler silme taleplerini görür"
  on public.account_deletion_requests for select to authenticated
  using ((select public.is_admin()));

create policy "Yöneticiler silme talebini sonuçlandırır"
  on public.account_deletion_requests for update to authenticated
  using ((select public.is_admin()))
  with check ((select public.is_admin()));

revoke all on public.account_deletion_requests from anon, authenticated;
grant insert (email, note) on public.account_deletion_requests to anon, authenticated;
grant select on public.account_deletion_requests to authenticated;
grant update (status) on public.account_deletion_requests to authenticated;
