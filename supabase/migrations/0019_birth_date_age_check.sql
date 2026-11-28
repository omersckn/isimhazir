-- 18 yaş kontrolü: profillere doğum tarihi ve veritabanı düzeyinde yaş doğrulaması.
-- 0001–0018'den sonra çalıştırılmalıdır.
--
-- Kurallar:
--   * Doğum tarihi 1900-01-01'den önce, bugünden sonra veya 18 yaşından küçük olamaz.
--   * Supabase Auth üzerinden yapılan yeni kayıtlarda doğum tarihi zorunludur (istemci raw_user_meta_data.birth_date gönderir).
--     SQL Editor / manuel tohum betikleri (postgres oturumu) bu zorunluluğun dışındadır; geçersiz/18 altı tarih yine reddedilir.
--   * Mevcut hesaplarda doğum tarihi boş kalabilir; kullanıcı profilden ekleyebilir ama sonradan silemez (yönetici hariç).
-- CHECK kısıtı current_date'e bağlı olamayacağı (yeniden doğrulanmaz) için kontrol tetikleyicilerle yapılır.

alter table public.profiles add column birth_date date;

-- Tek doğrulama noktası. Hata kodu 22023 + 'underage' / 'invalid_birth_date' mesajı istemcide eşlenir.
create function public.assert_valid_birth_date(p_birth_date date)
returns void
language plpgsql
stable
set search_path = ''
as $$
begin
  if p_birth_date is null then
    return;
  end if;
  if p_birth_date < date '1900-01-01' or p_birth_date > current_date then
    raise exception 'invalid_birth_date' using errcode = '22023', hint = 'Geçerli bir doğum tarihi girin.';
  end if;
  if p_birth_date > (current_date - interval '18 years')::date then
    raise exception 'underage' using errcode = '22023', hint = 'Platform yalnızca 18 yaş ve üzeri kullanıcılar içindir.';
  end if;
end;
$$;

revoke execute on function public.assert_valid_birth_date(date) from public, anon;
-- validate_profile_birth_date security invoker olduğu için API rolü çağırabilmeli.
grant execute on function public.assert_valid_birth_date(date) to authenticated;

-- Kayıt: 0006'daki tanımın genişletilmiş hâli. Doğum tarihi metinden güvenli biçimde okunur.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  raw_birth text := nullif(btrim(new.raw_user_meta_data ->> 'birth_date'), '');
  v_birth date;
begin
  if raw_birth is not null then
    if raw_birth !~ '^\d{4}-\d{2}-\d{2}$' then
      raise exception 'invalid_birth_date' using errcode = '22023';
    end if;
    begin
      v_birth := raw_birth::date;
    exception when others then
      raise exception 'invalid_birth_date' using errcode = '22023';
    end;
  elsif session_user = 'supabase_auth_admin' then
    -- Uygulama üzerinden kayıt: doğum tarihi olmadan hesap açılamaz.
    raise exception 'birth_date_required' using errcode = '22023', hint = 'Doğum tarihi zorunludur.';
  end if;

  perform public.assert_valid_birth_date(v_birth);

  insert into public.profiles (id, email, name, phone, account_type, birth_date)
  values (
    new.id,
    lower(coalesce(new.email, '')),
    coalesce(nullif(left(trim(new.raw_user_meta_data ->> 'name'), 120), ''), 'Kullanıcı'),
    coalesce(left(trim(new.raw_user_meta_data ->> 'phone'), 40), ''),
    case when new.raw_user_meta_data ->> 'account_type' = 'employer' then 'employer' else 'worker' end,
    v_birth
  );
  return new;
end;
$$;

-- Profil ekleme/güncelleme: doğum tarihi geçersiz veya 18 altı olamaz; dolu bir tarih yalnızca yönetici tarafından silinebilir.
create function public.validate_profile_birth_date()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if tg_op = 'UPDATE' and new.birth_date is not distinct from old.birth_date then
    return new;
  end if;

  if tg_op = 'UPDATE'
    and new.birth_date is null
    and old.birth_date is not null
    and current_user in ('anon', 'authenticated')
    and not public.is_admin() then
    raise exception 'invalid_birth_date' using errcode = '22023', hint = 'Doğum tarihi kaldırılamaz.';
  end if;

  perform public.assert_valid_birth_date(new.birth_date);
  return new;
end;
$$;

create trigger validate_profile_birth_date
  before insert or update of birth_date on public.profiles
  for each row execute function public.validate_profile_birth_date();
