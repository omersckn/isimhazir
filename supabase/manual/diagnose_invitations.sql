-- =============================================================================
-- Davet gönderme / kabul tanılaması (SALT OKUNUR — hiçbir veriyi değiştirmez)
-- =============================================================================
-- Supabase > SQL Editor'de çalıştırın. Bekleyen her davet için accept_job_invitation (0009) ve
-- başvuru RLS'i (0006) açısından engel olup olmadığını gösterir; "engel" sütunu boşsa kabul çalışmalıdır.
-- İkinci sorgu, işveren hesaplarının davet gönderebilmesi için gereken koşulları gösterir.
-- =============================================================================

-- 1) Bekleyen davetler: kabul edilebilir mi?
select
  i.id                                   as davet_id,
  w.email                                as isci,
  e.email                                as isveren,
  j.id                                   as ilan_id,
  j.title                                as ilan,
  j.is_active                            as ilan_yayinda,
  w.account_type                         as isci_hesap_tipi,
  w.role                                 as isci_rol,
  exists (select 1 from public.applications a where a.job_id = i.job_id and a.user_id = i.worker_id) as zaten_basvurmus,
  concat_ws(', ',
    case when j.id is null then 'ilan silinmiş' end,
    case when j.id is not null and not j.is_active then 'ilan yayında değil (22023)' end,
    case when w.account_type = 'employer' then 'işçi hesabı işveren tipinde: başvuru RLS reddeder (42501)' end,
    case when j.owner_id = i.worker_id then 'kendi ilanı (42501)' end
  )                                      as engel
from public.job_invitations i
join public.profiles w on w.id = i.worker_id
join public.profiles e on e.id = i.employer_id
left join public.jobs j on j.id = i.job_id
where i.status = 'pending'
order by i.created_at desc;

-- 2) İşveren hesapları: davet gönderebilir mi?
select
  p.email,
  p.account_type,
  p.role,
  b.id is not null                       as isletmesi_var,
  (select count(*) from public.jobs j where j.owner_id = p.id and j.is_active) as aktif_ilan,
  concat_ws(', ',
    case when p.account_type <> 'employer' and p.role <> 'admin' then 'işveren hesabı değil: davet RLS reddeder (42501)' end,
    case when not exists (select 1 from public.jobs j where j.owner_id = p.id and j.is_active) then 'aktif ilanı yok' end,
    case when b.id is null and p.role <> 'admin' then 'işletme profili yok: yeni ilan açamaz (0012)' end
  )                                      as engel
from public.profiles p
left join public.businesses b on b.owner_id = p.id
where p.account_type = 'employer' or p.role = 'admin'
order by p.email;
