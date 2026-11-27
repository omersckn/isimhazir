-- Veri bütünlüğü korumaları (denetim raporu bulgu 1, 2 ve 4).
-- 0001–0012'den sonra çalıştırılmalıdır.
--
-- 1) İş kaydı (job_assignments) olan ilan API üzerinden silinemez. Silme, başvuru → iş kaydı zincirini
--    cascade ile götürüp ödeme/anlaşmazlık geçmişini ve işçinin cüzdan geçmişini yok ediyordu.
--    Bu ilanlar silinmek yerine yayından kaldırılır (is_active = false).
--    SQL Editor / hesap silme (auth.users → profiles cascade) bu kuralın dışındadır; test hesaplarını
--    kaldıran cleanup_test_accounts.sql çalışmaya devam eder.
-- 2) İşe geliş giriş kodu için yanlış deneme sayacı ve kilit: 5 yanlış denemede 15 dakika kilit,
--    toplam 10 yanlış denemede kodla giriş tamamen kapanır (yalnızca işveren onayıyla devam edilir).
--    Kod yalnızca başvuru hâlâ onaylıysa ve iş kapanmamışsa geçerlidir. worker_check_in artık sonucu
--    jsonb olarak döner: yanlış deneme hata fırlatmadan kaydedilir (exception sayacı geri alırdı).
-- 3) Başvuru durum geçişleri kilitlenir: yalnızca 'İnceleniyor' → 'approved' | 'rejected'.
--    Onaylanmış (iş kaydı açılmış) başvuru reddedilemez, reddedilen geri açılamaz.

-- ---------------------------------------------------------------------------
-- 1) İş kaydı olan ilan silinemez
-- ---------------------------------------------------------------------------

-- RLS'ten bağımsız varlık kontrolü: yönetici başkasının ilanını silerken iş kayıtlarını göremese de çalışır.
create function public.job_has_assignments(p_job_id bigint)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (select 1 from public.job_assignments where job_id = p_job_id);
$$;

-- security invoker: current_user, isteği yapan API rolünü göstersin (yönetici de dahil, API'den silemez).
create function public.prevent_job_delete_with_history()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if current_user in ('anon', 'authenticated')
    and public.job_has_assignments(old.id) then
    raise exception 'Bu ilanda iş ve ödeme geçmişi var; silinemez. İlanı yayından kaldırabilirsin.'
      using errcode = '22023', hint = 'job_has_assignments';
  end if;
  return old;
end;
$$;

create trigger prevent_job_delete_with_history
  before delete on public.jobs
  for each row execute function public.prevent_job_delete_with_history();

-- ---------------------------------------------------------------------------
-- 2) Giriş kodu deneme sınırı
-- ---------------------------------------------------------------------------

alter table public.job_assignments
  add column check_in_failed_attempts smallint not null default 0 check (check_in_failed_attempts >= 0),
  add column check_in_locked_until timestamptz;

-- Mevcut kod-dışı alanlarla birlikte istemci okuyabilsin (kod hâlâ okunamaz).
grant select (check_in_failed_attempts, check_in_locked_until) on public.job_assignments to authenticated;

-- Dönüş tipi değiştiği için önce kaldırılır (void → jsonb).
drop function if exists public.worker_check_in(bigint, text);

-- Sonuç: { ok: boolean, verified: boolean, error?: text, remaining?: int, locked_until?: timestamptz }
create function public.worker_check_in(p_assignment_id bigint, p_code text default null)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  a public.job_assignments;
  code text := nullif(regexp_replace(coalesce(p_code, ''), '\D', '', 'g'), '');
  max_per_window constant int := 5;
  max_total constant int := 10;
  lock_minutes constant int := 15;
  v_attempts int;
  v_locked timestamptz;
begin
  select * into a from public.job_assignments
  where id = p_assignment_id and worker_id = (select auth.uid())
  for update;
  if not found then
    raise exception 'İş kaydı bulunamadı' using errcode = 'P0002';
  end if;
  if a.payout_status = 'paid' then
    raise exception 'Bu iş tamamlandı' using errcode = '22023';
  end if;
  if not exists (select 1 from public.applications where id = a.application_id and status = 'approved') then
    raise exception 'Bu işin başvurusu onaylı değil; giriş yapılamaz' using errcode = '22023';
  end if;

  -- Kodsuz bildirim: işveren onayı beklenir (deneme sayılmaz).
  if code is null then
    update public.job_assignments
    set checked_in_at = coalesce(checked_in_at, now()), updated_at = now()
    where id = a.id;
    if a.checked_in_at is null then
      perform public.notify_assignment(a.employer_id, 'İşçi İşe Geldi', 'İşçi işe geldiğini bildirdi; Başvurular sekmesinden gelişini onaylayın.');
    end if;
    return jsonb_build_object('ok', true, 'verified', a.check_in_verified_at is not null);
  end if;

  -- Zaten doğrulanmışsa kod tekrar denenmez.
  if a.check_in_verified_at is not null then
    return jsonb_build_object('ok', true, 'verified', true);
  end if;

  if a.check_in_failed_attempts >= max_total then
    return jsonb_build_object('ok', false, 'verified', false,
      'error', 'Çok fazla hatalı deneme nedeniyle kodla giriş kapatıldı. İşverenden gelişini onaylamasını iste.');
  end if;
  if a.check_in_locked_until is not null and a.check_in_locked_until > now() then
    return jsonb_build_object('ok', false, 'verified', false, 'locked_until', a.check_in_locked_until,
      'error', 'Çok fazla hatalı deneme. ' || greatest(1, ceil(extract(epoch from a.check_in_locked_until - now()) / 60))::int
        || ' dakika sonra tekrar dene ya da işverenden gelişini onaylamasını iste.');
  end if;

  if code <> a.check_in_code then
    v_attempts := a.check_in_failed_attempts + 1;
    v_locked := case when v_attempts % max_per_window = 0 then now() + make_interval(mins => lock_minutes) end;
    update public.job_assignments
    set check_in_failed_attempts = v_attempts,
        check_in_locked_until = coalesce(v_locked, check_in_locked_until),
        updated_at = now()
    where id = a.id;

    if v_attempts >= max_total then
      perform public.notify_assignment(a.employer_id, 'Giriş Kodu Kilitlendi',
        'İşçi giriş kodunu ' || max_total || ' kez hatalı girdi; kodla giriş kapatıldı. Sahadaysa gelişini Başvurular sekmesinden onaylayın.');
      return jsonb_build_object('ok', false, 'verified', false,
        'error', 'Giriş kodu hatalı. Çok fazla hatalı deneme nedeniyle kodla giriş kapatıldı; işverenden gelişini onaylamasını iste.');
    end if;
    if v_locked is not null then
      return jsonb_build_object('ok', false, 'verified', false, 'locked_until', v_locked,
        'error', 'Giriş kodu hatalı. Çok fazla hatalı deneme: ' || lock_minutes || ' dakika sonra tekrar dene.');
    end if;
    return jsonb_build_object('ok', false, 'verified', false,
      'remaining', max_per_window - (v_attempts % max_per_window),
      'error', 'Giriş kodu hatalı. ' || (max_per_window - (v_attempts % max_per_window)) || ' deneme hakkın kaldı.');
  end if;

  update public.job_assignments
  set checked_in_at = coalesce(checked_in_at, now()),
      check_in_verified_at = now(),
      check_in_locked_until = null,
      updated_at = now()
  where id = a.id;
  if a.checked_in_at is null then
    perform public.notify_assignment(a.employer_id, 'İşçi İşe Geldi', 'İşçi giriş kodunu doğruladı.');
  end if;
  return jsonb_build_object('ok', true, 'verified', true);
end;
$$;

revoke execute on function public.worker_check_in(bigint, text) from public, anon;
grant execute on function public.worker_check_in(bigint, text) to authenticated;

-- İşveren sahada gelişi onaylarsa kilit kaldırılır (0011'deki fonksiyonun yerini alır; davranış aynı).
create or replace function public.employer_confirm_check_in(p_assignment_id bigint)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  a public.job_assignments;
begin
  select * into a from public.job_assignments
  where id = p_assignment_id and employer_id = (select auth.uid())
  for update;
  if not found then
    raise exception 'İş kaydı bulunamadı' using errcode = 'P0002';
  end if;
  if a.payout_status = 'paid' then
    raise exception 'Bu iş tamamlandı' using errcode = '22023';
  end if;
  if not exists (select 1 from public.applications where id = a.application_id and status = 'approved') then
    raise exception 'Bu işin başvurusu onaylı değil' using errcode = '22023';
  end if;

  update public.job_assignments
  set checked_in_at = coalesce(checked_in_at, now()),
      check_in_verified_at = coalesce(check_in_verified_at, now()),
      check_in_locked_until = null,
      updated_at = now()
  where id = a.id;

  if a.check_in_verified_at is null then
    perform public.notify_assignment(a.worker_id, 'İşe Gelişin Onaylandı', 'İşveren işe gelişini onayladı. İş bitince "İşi Tamamladım" butonuna bas.');
  end if;
end;
$$;

-- ---------------------------------------------------------------------------
-- 3) Başvuru durum geçişleri
-- ---------------------------------------------------------------------------

-- Tüm roller için geçerlidir (yönetici dahil); yalnızca SQL Editor / service rolü veri düzeltmesi yapabilir.
create function public.enforce_application_status_transition()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.status is not distinct from old.status or current_user not in ('anon', 'authenticated') then
    return new;
  end if;
  if old.status = 'approved' then
    raise exception 'Onaylanmış başvurunun durumu değiştirilemez (iş kaydı açıldı).' using errcode = '22023';
  end if;
  if old.status = 'rejected' then
    raise exception 'Reddedilmiş başvuru yeniden açılamaz.' using errcode = '22023';
  end if;
  if old.status <> 'İnceleniyor' or new.status not in ('approved', 'rejected') then
    raise exception 'Geçersiz başvuru durumu geçişi' using errcode = '22023';
  end if;
  return new;
end;
$$;

create trigger enforce_application_status_transition
  before update of status on public.applications
  for each row execute function public.enforce_application_status_transition();

revoke execute on function public.prevent_job_delete_with_history() from public, anon, authenticated;
revoke execute on function public.job_has_assignments(bigint) from public, anon;
grant execute on function public.job_has_assignments(bigint) to authenticated;
revoke execute on function public.enforce_application_status_transition() from public, anon, authenticated;
