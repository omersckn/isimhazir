-- Kullanıcı bazlı kaydedilen ilanlar.
-- Kullanıcı yalnızca kendi kayıtlarını okuyabilir, ekleyebilir ve silebilir (yönetici dahil).

create table public.saved_jobs (
  user_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  job_id bigint not null references public.jobs (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, job_id)
);

-- Birincil anahtar user_id ile başladığı için kullanıcı sorguları onu kullanır;
-- bu indeks ilan silinirken cascade aramasını hızlandırır.
create index saved_jobs_job_id_idx on public.saved_jobs (job_id);

alter table public.saved_jobs enable row level security;

create policy "Kendi kaydettiği ilanları gör"
  on public.saved_jobs for select to authenticated
  using (user_id = (select auth.uid()));
create policy "Kendi adına ilan kaydet"
  on public.saved_jobs for insert to authenticated
  with check (user_id = (select auth.uid()));
create policy "Kendi kaydını sil"
  on public.saved_jobs for delete to authenticated
  using (user_id = (select auth.uid()));

revoke all on public.saved_jobs from anon, authenticated;
grant select, insert, delete on public.saved_jobs to authenticated;
