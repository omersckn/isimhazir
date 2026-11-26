-- Başvuru yapıldığında kullanıcıya "Başvurunuz İletildi" bildirimi.
-- RLS gereği çalışan notifications tablosuna yazamaz; bildirimi bu tetikleyici oluşturur.
-- security definer: yalnızca sabit metinli, başvuru sahibine yönelik tek bir satır ekler.

create function public.notify_application_created()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  job_title text;
  job_company text;
begin
  select title, company into job_title, job_company from public.jobs where id = new.job_id;

  insert into public.notifications (target_user_id, type, title, body)
  values (
    new.user_id,
    'applications',
    'Başvurunuz İletildi',
    coalesce(job_company, '') || ' - ' || coalesce(job_title, '') || ' ilanına başvurunuz alındı.'
  );
  return new;
end;
$$;

create trigger on_application_created
  after insert on public.applications
  for each row execute function public.notify_application_created();

-- Tetikleyici fonksiyonu API üzerinden çağrılamamalı.
revoke execute on function public.notify_application_created() from public, anon, authenticated;
