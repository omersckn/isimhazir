-- Gelen Teklifler: işçinin daveti kabul edip aynı anda ilana başvurması.
-- 0001–0008'den sonra çalıştırılmalıdır.
--
-- Tek işlem (transaction): davet 'accepted' olur ve başvuru oluşturulur; biri başarısız olursa ikisi de geri alınır.
-- security invoker: mevcut RLS kuralları aynen geçerlidir (yalnızca kendi daveti, aktif ilan, işveren hesabı başvuramaz).
-- Reddetme ek bir fonksiyon gerektirmez: "İşçi daveti yanıtlar" politikası (0005) status = 'declined' güncellemesine izin verir.

create function public.accept_job_invitation(p_invitation_id bigint)
returns bigint
language plpgsql
security invoker
set search_path = ''
as $$
declare
  inv record;
  app_id bigint;
begin
  select id, job_id, status into inv
  from public.job_invitations
  where id = p_invitation_id and worker_id = (select auth.uid())
  for update;

  if not found then
    raise exception 'Teklif bulunamadı' using errcode = 'P0002';
  end if;
  if inv.status = 'declined' then
    raise exception 'Bu teklifi daha önce reddettiniz' using errcode = '22023';
  end if;
  if not exists (select 1 from public.jobs where id = inv.job_id and is_active) then
    raise exception 'İlan artık yayında değil' using errcode = '22023';
  end if;

  if inv.status = 'pending' then
    update public.job_invitations set status = 'accepted' where id = inv.id;
  end if;

  -- Daha önce başvurulmuşsa mevcut başvuru kullanılır.
  select id into app_id from public.applications where job_id = inv.job_id and user_id = (select auth.uid());
  if app_id is null then
    -- user_id = auth.uid(), status = 'İnceleniyor' varsayılanlarla dolar; "Başvurunuz İletildi" bildirimi tetikleyiciyle gider (0003).
    insert into public.applications (job_id) values (inv.job_id) returning id into app_id;
  end if;

  return app_id;
end;
$$;

revoke execute on function public.accept_job_invitation(bigint) from public, anon;
grant execute on function public.accept_job_invitation(bigint) to authenticated;
