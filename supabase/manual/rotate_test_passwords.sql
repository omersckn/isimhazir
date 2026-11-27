-- =============================================================================
-- Test hesabı şifrelerini yenileme (ELLE çalıştırılır — hesapları ve verilerini SİLMEZ)
-- =============================================================================
-- Ne zaman: Şifreler sızdığında (ör. eski bir commit'te açık metin olarak duruyorsa) veya unutulduğunda.
-- Ne yapar: @isimhazir.test hesaplarının her birine yeni rastgele şifre atar, bu hesapların açık
--           oturumlarını kapatır ve yeni şifreleri sondaki tabloda BİR KEZ gösterir.
-- Tabloyu repoya, sohbete veya paylaşılan belgeye yapıştırmayın; gerekiyorsa parola yöneticisine kaydedin.
-- =============================================================================

drop table if exists pg_temp.rotated_passwords;
create temp table rotated_passwords (email text primary key, sifre text);

do $rotate$
declare
  u record;
  v_pw text;
begin
  for u in select id, email from auth.users where email like '%@isimhazir.test' order by email loop
    v_pw := 'Ih-' || encode(extensions.gen_random_bytes(5), 'hex') || '!';
    update auth.users
    set encrypted_password = extensions.crypt(v_pw, extensions.gen_salt('bf')), updated_at = now()
    where id = u.id;
    insert into rotated_passwords values (u.email, v_pw);
  end loop;

  -- Eski şifreyle açılmış oturumlar kapatılır (tablolar Supabase Auth sürümüne göre bulunmayabilir).
  if to_regclass('auth.sessions') is not null then
    delete from auth.sessions where user_id in (select id from auth.users where email like '%@isimhazir.test');
  end if;
  if to_regclass('auth.refresh_tokens') is not null then
    delete from auth.refresh_tokens where user_id in (select id::text from auth.users where email like '%@isimhazir.test');
  end if;

  raise notice 'Şifresi yenilenen test hesabı: %', (select count(*) from rotated_passwords);
end
$rotate$;

select email as eposta, sifre from rotated_passwords order by email;
