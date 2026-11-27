-- =============================================================================
-- UÇTAN UCA TEST VERİSİ: 10 işçi + 10 işveren hesabı (ELLE çalıştırılır — migration DEĞİLDİR)
-- =============================================================================
-- Ön koşul : 0001–0012 migration'ları çalıştırılmış olmalı (0012: işletmeler ve değerlendirmeler).
-- Çalıştırma: Supabase > SQL Editor'e dosyanın TAMAMINI yapıştırıp bir kez "Run".
--            Tek DO bloğu olduğu için hata olursa hiçbir şey eklenmez.
--            Sondaki SELECT, hesapların özetini (e-posta, üretilen şifre, puan, rozet) tablo olarak döner.
-- Geri alma : supabase/manual/cleanup_test_accounts.sql (yalnızca @isimhazir.test hesaplarını siler).
--
-- GÜVENLİK:
--   * Bu dosyada şifre YOKTUR. Her hesabın şifresi çalıştırma anında rastgele üretilir ve yalnızca
--     sondaki özet tablosunda bir kez gösterilir. Tabloyu repoya, sohbete veya paylaşılan bir belgeye
--     yapıştırmayın; gerekiyorsa parola yöneticisine kaydedin.
--   * Yalnızca test/staging projesinde çalıştırın. Projede @isimhazir.test dışında hesap varsa betik
--     durur; bilerek paylaşılan bir projede çalıştırmak için aşağıdaki v_allow_shared_project değerini
--     true yapmanız gerekir (önerilmez: gerçek kullanıcılar test işletmelerini/ilanlarını görür).
--   * Şifreleri unutursanız veya sızdıysa: supabase/manual/rotate_test_passwords.sql (hesapları silmez).
--
-- Hesaplar (giriş: e-posta + üretilen şifre; e-postalar onaylı oluşturulur):
--   İŞÇİLER    isci01@isimhazir.test … isci10@isimhazir.test
--     01 Elif Arslan (Garsonluk/Catering)   02 Burak Yıldız (Depo/Lojistik)   03 Kaan Doğan (Motorlu Kurye)
--     04 Ayşe Korkmaz (Temizlik)            05 Deniz Aksoy (Mobil/Web Test)   06 Serkan Polat (Güvenlik)
--     07 Zeynep Aydın (Kasiyer)             08 Selin Erdem (Fuar Hostluğu)    09 Hasan Çelik (İnşaat/Saha)
--     10 Merve Güneş (Barista/Mutfak)
--   İŞVERENLER isveren01@isimhazir.test … isveren10@isimhazir.test
--     01 İstanbul Catering & Organizasyon   02 Anadolu Depo Lojistik          03 Hızlı Paket Kurye Hizmetleri
--     04 Ege Profesyonel Temizlik           05 Kodçu Yazılım Test Lab         06 Kalkan Özel Güvenlik
--     07 Merkez Market                      08 Marmara Fuar & Kongre          09 Bursa Yapı İnşaat
--     10 Kahve Durağı Kafe & Mutfak
--
-- Puanlar: her tamamlanan iş için işverenin işçiye verdiği puan/yorum ve (ödenmiş işlerde) işçinin
-- işverene verdiği puan/yorum public.reviews tablosuna yazılır (0012). Rozetler, onaylı iş sayısı ve
-- bakiye aynı geçmişten türetilir. Her işverenin tek işletmesi (public.businesses) oluşturulur ve
-- tüm ilanları ona bağlanır.
-- Tüm tarihler betiğin çalıştırıldığı güne (current_date) göre hesaplanır.
-- =============================================================================

drop table if exists pg_temp.seed_users;
drop table if exists pg_temp.seed_active_jobs;
drop table if exists pg_temp.seed_ratings;
create temp table seed_users (su_kind text, su_num int, su_id uuid, su_email text, su_pw text, su_sector text, primary key (su_kind, su_num));
create temp table seed_active_jobs (aj_emp int, aj_slot int, aj_job_id bigint, primary key (aj_emp, aj_slot));
create temp table seed_ratings (sr_worker int, sr_rating int);

-- "27 Kasım 2026, Cuma"
create or replace function pg_temp.tr_date(d date)
returns text
language sql
immutable
as $f$
  select extract(day from d)::int || ' '
    || (array['Ocak','Şubat','Mart','Nisan','Mayıs','Haziran','Temmuz','Ağustos','Eylül','Ekim','Kasım','Aralık'])[extract(month from d)::int]
    || ' ' || extract(year from d)::int || ', '
    || (array['Pazar','Pazartesi','Salı','Çarşamba','Perşembe','Cuma','Cumartesi'])[extract(dow from d)::int + 1];
$f$;

-- Okunabilir rastgele şifre: "Ih-" + 10 onaltılık karakter + "!" (büyük/küçük harf, rakam, sembol).
create or replace function pg_temp.random_password()
returns text
language sql
volatile
as $f$
  select 'Ih-' || encode(extensions.gen_random_bytes(5), 'hex') || '!';
$f$;

-- Onaylı e-posta/şifre hesabı açar; profil handle_new_user tetikleyicisiyle oluşur.
create or replace function pg_temp.seed_auth_user(p_email text, p_pw text, p_name text, p_phone text, p_type text, p_created timestamptz)
returns uuid
language plpgsql
as $f$
declare
  v_uid uuid := gen_random_uuid();
begin
  insert into auth.users (
    instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
    raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
    confirmation_token, recovery_token, email_change_token_new, email_change
  ) values (
    '00000000-0000-0000-0000-000000000000', v_uid, 'authenticated', 'authenticated', p_email,
    extensions.crypt(p_pw, extensions.gen_salt('bf')), p_created,
    '{"provider":"email","providers":["email"]}'::jsonb,
    jsonb_build_object('name', p_name, 'phone', p_phone, 'account_type', p_type),
    p_created, p_created, '', '', '', ''
  );

  insert into auth.identities (id, user_id, provider_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
  values (
    gen_random_uuid(), v_uid, v_uid::text,
    jsonb_build_object('sub', v_uid::text, 'email', p_email, 'email_verified', true),
    'email', p_created, p_created, p_created
  );

  if not exists (select 1 from public.profiles where id = v_uid) then
    raise exception 'Profil oluşmadı (handle_new_user tetikleyicisi eksik mi?)';
  end if;
  update public.profiles set created_at = p_created where id = v_uid;
  return v_uid;
end;
$f$;

do $seed$
declare
  v_base date := current_date;
  -- Gerçek kullanıcıların olduğu projede çalıştırmak için bilerek true yapın (önerilmez).
  v_allow_shared_project boolean := false;
  v_pw text;

  -- -------------------------------------------------------------------------
  -- İşverenler: profil, kart, ilan varsayılanları, geçmiş ilan başlıkları ve 2 aktif ilan
  -- active.d: bugüne göre gün farkı (negatifse ilan tarihi geçmiştir ve pasif açılır)
  -- -------------------------------------------------------------------------
  v_emps jsonb := $json$[
  {"n":1,"email":"isveren01@isimhazir.test","name":"İstanbul Catering & Organizasyon","contact":"Hakan Öztürk","phone":"0212 555 10 01",
   "headline":"Düğün, gala ve kurumsal catering","loc":"Beşiktaş, İstanbul","cat":"Garson","pay":"900 ₺ / Günlük","hours":"17:00 - 23:30","wt":"Yarı Zamanlı","diff":"Orta","dist":3,"rating":4.8,"reviews":128,"days":520,
   "card":["Visa","4242",12,2029],
   "bio":"2011'den beri İstanbul Avrupa yakasında düğün, nişan, gala ve kurumsal davetlere catering ve servis ekibi sağlıyoruz. Organizasyon başına 10–40 kişilik ekiplerle çalışıyor, servis öncesi kısa brifing ve yemek veriyoruz.",
   "past":["Düğün Servis Garsonu","Kurumsal Gala Garsonu","Kokteyl Servis Personeli","Nişan Organizasyonu Garsonu"],
   "active":[{"t":"Gala Yemeği Servis Garsonu","d":14,"desc":"400 kişilik kurumsal gala yemeğinde set menü servisi yapacak, siyah pantolon ve beyaz gömleği olan deneyimli garsonlar arıyoruz. Servis öncesi 16:30 brifing."},
             {"t":"Hafta Sonu Düğün Garsonu","d":8,"desc":"Kır düğününde açık büfe ve içecek servisi. Ulaşım servisle Beşiktaş'tan sağlanır, yemek verilir."}]},
  {"n":2,"email":"isveren02@isimhazir.test","name":"Anadolu Depo Lojistik","contact":"Murat Kılıç","phone":"0216 555 20 02",
   "headline":"E-ticaret depolama ve sevkiyat","loc":"Tuzla, İstanbul","cat":"Depo","pay":"1.400 ₺ / Günlük","hours":"08:00 - 17:00","wt":"Tam Zamanlı","diff":"Zor / Fiziksel Güç Gerektirir","dist":18,"rating":4.4,"reviews":73,"days":610,
   "card":["Mastercard","5454",8,2028],
   "bio":"Tuzla'daki 12.000 m² depomuzda e-ticaret markaları için depolama, sipariş toplama ve sevkiyat yapıyoruz. Yoğun kampanya dönemlerinde günlük ek personelle çalışıyoruz; iş güvenliği ekipmanı tarafımızdan verilir.",
   "past":["Palet Yükleme Elemanı","Sipariş Toplama Personeli","Sevkiyat Hazırlık Elemanı"],
   "active":[{"t":"Sevkiyat ve Yükleme Elemanı","d":-1,"desc":"Kampanya sevkiyatında koli taşıma, palet streçleme ve araç yükleme. Çelik burunlu ayakkabı ve yelek verilir."},
             {"t":"Forkliftli Depo Düzenleme Elemanı","d":6,"desc":"Raf düzenleme ve sayım günü. Forklift sertifikası olanlar tercih sebebidir; el terminali kullanımı öğretilir."}]},
  {"n":3,"email":"isveren03@isimhazir.test","name":"Hızlı Paket Kurye Hizmetleri","contact":"Emre Aktaş","phone":"0216 555 30 03",
   "headline":"Anadolu yakası paket ve evrak teslimatı","loc":"Kadıköy, İstanbul","cat":"Kurye","pay":"1.050 ₺ / Günlük","hours":"10:00 - 19:00","wt":"Tam Zamanlı","diff":"Orta","dist":7,"rating":4.6,"reviews":94,"days":700,
   "card":["Troy","6011",3,2030],
   "bio":"Kadıköy merkezli kurye firmasıyız; restoran, eczane ve ofislere Anadolu yakası genelinde paket ve evrak teslimatı yapıyoruz. Yakıt desteği ve kask/yağmurluk ekipmanı veriyoruz.",
   "past":["Motorlu Kurye (Gün Boyu)","Akşam Yoğunluğu Kuryesi","Hafta Sonu Paket Kuryesi"],
   "active":[{"t":"Öğle Saati Motorlu Kurye","d":0,"desc":"11:00–15:00 arası restoran siparişleri. Kendi motoru olan, A2 ehliyetli kurye arkadaş arıyoruz; yakıt desteği verilir."},
             {"t":"Yoğun Dönem Ek Motorlu Kurye","d":12,"desc":"Kampanya haftasında Kadıköy–Ataşehir–Üsküdar hattında gün boyu teslimat. Günlük ödeme."}]},
  {"n":4,"email":"isveren04@isimhazir.test","name":"Ege Profesyonel Temizlik","contact":"Gülşen Yalçın","phone":"0232 555 40 04",
   "headline":"Ofis, otel ve ev temizliği","loc":"Konak, İzmir","cat":"Temizlik","pay":"850 ₺ / Günlük","hours":"08:00 - 15:00","wt":"Yarı Zamanlı","diff":"Kolay","dist":15,"rating":4.5,"reviews":61,"days":480,
   "card":["Visa","1881",11,2028],
   "bio":"İzmir genelinde ofis, otel ve konutlara profesyonel temizlik hizmeti veriyoruz. Malzeme ve ekipman bizden; ekiplerimize hijyen ve kimyasal kullanımı eğitimi veriyoruz.",
   "past":["Ofis Genel Temizlik","Ev Derin Temizlik","Mağaza Açılış Temizliği"],
   "active":[{"t":"Ofis Katı Genel Temizlik","d":5,"desc":"Alsancak'ta 3 katlı ofiste genel temizlik, cam ve mutfak alanı. Malzemeler tarafımızdan sağlanır."},
             {"t":"Otel Odası Hazırlık Personeli","d":10,"desc":"Butik otelde oda hazırlığı, çarşaf değişimi ve banyo temizliği. Daha önce kat hizmetlerinde çalışanlar tercih edilir."}]},
  {"n":5,"email":"isveren05@isimhazir.test","name":"Kodçu Yazılım Test Lab","contact":"Onur Şen","phone":"0212 555 50 05",
   "headline":"Mobil ve web uygulamaları için test hizmeti","loc":"Levent, İstanbul","cat":"Teknoloji","pay":"1.500 ₺ / Günlük","hours":"10:00 - 18:00","wt":"Tam Zamanlı","diff":"Orta","dist":6,"rating":4.7,"reviews":37,"days":400,
   "card":["Mastercard","4444",6,2029],
   "bio":"Fintech ve e-ticaret şirketlerinin mobil ve web uygulamalarına manuel ve otomasyon test hizmeti veriyoruz. Test günlerinde cihaz parkurumuzu (20+ Android/iOS cihaz) kullanıyoruz.",
   "past":["Mobil Uygulama Test Uzmanı","Ödeme Akışı Test Günü","Web Sitesi Kullanılabilirlik Testi"],
   "active":[{"t":"Mobil Uygulama Manuel Test Uzmanı","d":9,"desc":"Bankacılık uygulamasının yeni sürümünde test senaryolarını koşacak, hataları Jira'ya raporlayacak test uzmanı arıyoruz."},
             {"t":"Web Panel Regresyon Testi","d":16,"desc":"Yönetim panelinin sürüm öncesi regresyon testi. Temel HTML/tarayıcı geliştirici araçları bilgisi beklenir."}]},
  {"n":6,"email":"isveren06@isimhazir.test","name":"Kalkan Özel Güvenlik","contact":"Tolga Ateş","phone":"0212 555 60 06",
   "headline":"Site, AVM ve etkinlik güvenliği","loc":"Maslak, İstanbul","cat":"Güvenlik","pay":"1.150 ₺ / Günlük","hours":"20:00 - 08:00","wt":"Tam Zamanlı","diff":"Orta","dist":9,"rating":4.6,"reviews":88,"days":900,
   "card":["Visa","3007",9,2029],
   "bio":"Konut siteleri, AVM'ler ve konser/etkinlik alanları için özel güvenlik hizmeti veriyoruz. Görevlendirdiğimiz personelin geçerli ÖGG kimlik kartı olması zorunludur.",
   "past":["Gece Vardiyası Site Güvenliği","Etkinlik Giriş Kontrolü","Otopark Güvenlik Görevlisi"],
   "active":[{"t":"Konser Alanı Giriş Kontrol Görevlisi","d":13,"desc":"Açık hava konserinde turnike, üst araması ve kalabalık yönlendirme. Geçerli ÖGG kartı şart."},
             {"t":"AVM Gece Güvenlik Görevlisi","d":6,"desc":"AVM gece devriyesi ve kamera izleme. 12 saatlik vardiya; yemek ve servis sağlanır."}]},
  {"n":7,"email":"isveren07@isimhazir.test","name":"Merkez Market","contact":"Sevgi Uçar","phone":"0312 555 70 07",
   "headline":"Ankara'da 6 şubeli market zinciri","loc":"Çankaya, Ankara","cat":"Kasiyer","pay":"900 ₺ / Günlük","hours":"10:00 - 19:00","wt":"Tam Zamanlı","diff":"Kolay","dist":4,"rating":4.7,"reviews":112,"days":800,
   "card":["Troy","7720",1,2030],
   "bio":"Çankaya ve Yenimahalle'de 6 şubeyle hizmet veren yerel market zinciriyiz. Kampanya ve hafta sonu yoğunluklarında kasa ve reyon için günlük personel alıyoruz.",
   "past":["Kasiyer (Tam Gün)","Hafta Sonu Kasa Personeli","Kampanya Günü Ek Kasiyer"],
   "active":[{"t":"Hafta Sonu Kasiyer","d":7,"desc":"Kızılay şubemizde ürün okutma, nakit ve kartlı tahsilat. Kasa deneyimi olanlar tercih edilir."},
             {"t":"Ek Kasa Personeli (Kampanya Dönemi)","d":18,"desc":"İndirim haftasında açılan ek kasalarda çalışacak personel. Kısa kasa eğitimi verilir."}]},
  {"n":8,"email":"isveren08@isimhazir.test","name":"Marmara Fuar & Kongre","contact":"Cem Tunalı","phone":"0212 555 80 08",
   "headline":"Fuar, kongre ve lansman organizasyonu","loc":"Yeşilköy, İstanbul","cat":"Etkinlik","pay":"1.300 ₺ / Günlük","hours":"09:00 - 19:00","wt":"Yarı Zamanlı","diff":"Kolay","dist":11,"rating":4.9,"reviews":65,"days":650,
   "card":["Visa","9001",4,2030],"card2":["Troy","5566",10,2028],
   "bio":"Uluslararası fuar, kongre ve ürün lansmanları için karşılama, kayıt ve yönlendirme ekipleri kuruyoruz. Yabancı dil bilen host/hosteslerle çalışmayı önemsiyoruz.",
   "past":["Fuar Karşılama Hostu","Kongre Kayıt Görevlisi","Lansman Etkinliği Hostesi"],
   "active":[{"t":"Teknoloji Fuarı Karşılama Hostu","d":-2,"desc":"Teknoloji fuarında ziyaretçi karşılama ve stant yönlendirme. İngilizce iletişim kurabilen adaylar tercih edilir."},
             {"t":"Uluslararası Kongre Kayıt Masası","d":11,"desc":"Tıp kongresinde kayıt masası, yaka kartı dağıtımı ve salon yönlendirme. İyi derecede İngilizce şart."}]},
  {"n":9,"email":"isveren09@isimhazir.test","name":"Bursa Yapı İnşaat","contact":"Kemal Arıkan","phone":"0224 555 90 09",
   "headline":"Konut ve ticari yapı projeleri","loc":"Nilüfer, Bursa","cat":"İnşaat","pay":"1.250 ₺ / Günlük","hours":"08:00 - 17:00","wt":"Tam Zamanlı","diff":"Zor / Fiziksel Güç Gerektirir","dist":5,"rating":4.3,"reviews":42,"days":750,
   "card":["Mastercard","2718",7,2028],
   "bio":"Nilüfer ve Osmangazi'de konut ve ticari yapı projeleri yürütüyoruz. Şantiyelerimizde saha destek ve malzeme taşıma için günlük personel çalıştırıyoruz; baret, eldiven ve yelek verilir.",
   "past":["Şantiye Saha Destek Elemanı","Malzeme Taşıma Elemanı","İnşaat Sonrası Temizlik"],
   "active":[{"t":"Şantiye Saha Destek Elemanı","d":4,"desc":"Kaba inşaat aşamasında malzeme taşıma, alan düzenleme ve ustalara destek. İş güvenliği eğitimi sahada verilir."},
             {"t":"İnşaat Sonrası Kaba Temizlik","d":8,"desc":"Teslime hazırlanan bloklarda moloz toplama ve kaba temizlik. Fiziksel olarak dayanıklı ekip arkadaşları arıyoruz."}]},
  {"n":10,"email":"isveren10@isimhazir.test","name":"Kahve Durağı Kafe & Mutfak","contact":"Derya Bulut","phone":"0216 555 10 10",
   "headline":"Moda'da üçüncü nesil kahve ve brunch","loc":"Moda, Kadıköy","cat":"Garson","pay":"950 ₺ / Günlük","hours":"08:00 - 16:00","wt":"Yarı Zamanlı","diff":"Kolay","dist":2,"rating":4.8,"reviews":57,"days":430,
   "card":["Visa","6464",2,2029],
   "bio":"Moda'da üçüncü nesil kahve ve hafta sonu brunch'ı sunan 45 kişilik bir kafeyiz. Hafta sonu yoğunluğunda bar ve mutfak için yardımcı arıyoruz.",
   "past":["Barista Yardımcısı","Mutfak Hazırlık Personeli","Kafe Servis Elemanı"],
   "active":[{"t":"Barista Yardımcısı","d":3,"desc":"Espresso bazlı içecek hazırlığı, süt köpürtme ve bar düzeni. Temel barista bilgisi olanlar tercih edilir, eğitim verilir."},
             {"t":"Mutfak Hazırlık Personeli","d":11,"desc":"Brunch mutfağında sebze doğrama, tabak hazırlığı ve bulaşık düzeni. Hijyen belgesi olanlar tercih edilir."}]}
  ]$json$;

  -- -------------------------------------------------------------------------
  -- İşçiler: CV, yetenek, rozet ve geçmiş işler
  -- hist: en yeni iş önce; e = işveren no, t = (isteğe bağlı) ilan başlığı, r = her işten alınan puan
  -- ready_newest: en yeni işin ödemesi henüz gönderilmedi (işveren tarafında ödeme testi için)
  -- extra: puanlanmamış ek geçmiş kaydı (disputed = sorun bildirildi, awaiting = işveren onayı bekliyor)
  -- Rozet kuralları (data/badges.ts): 16 ilk iş, 3 = 5+ iş, 2 = ort. 4.8+, 6 = kimlik doğrulandı,
  -- 8 = 180+ gün üyelik, 9 = 10+ iş ve sorunsuz, 11 = 5+ yeme-içme, 12 = 10+ kurye, 13 = temizlikte tam puan,
  -- 14 = 5+ depo, 15 = etkinlikte yetkinlik, 5 = gece + gündüz vardiyası, 1/10 = iletişim.
  -- -------------------------------------------------------------------------
  v_wks jsonb := $json$[
  {"n":1,"email":"isci01@isimhazir.test","name":"Elif Arslan","phone":"0532 410 11 01","loc":"Beşiktaş, İstanbul","sector":"Garsonluk / Catering",
   "title":"Deneyimli Garson · Catering Servis","days":240,"verified":true,
   "skills":["Müşteri İlişkileri","İletişim Becerisi","POS Kullanımı","Ekip Çalışması","Esnek Saatler"],
   "badges":[16,2,3,11,10,6,8],"show":[2,11,3,10,6],"ready_newest":true,
   "hist":[{"e":1,"r":[5,5,5,4,5,5,5,5]},{"e":10,"t":"Kafe Servis Elemanı","r":[5]}],
   "cv":"Merhaba, ben Elif. 4 yıldır düğün, nişan ve kurumsal davetlerde servis ekiplerinde çalışıyorum.\n\nDENEYİM\n• 2022–2024 · Beşiktaş'ta 120 kişilik bir restoranda tam zamanlı garson, son 8 ay şef garson yardımcısı\n• 2024– · Serbest servis personeli: açık büfe, set menü ve kokteyl servisi; 300+ kişilik salonlarda masa bölgesi sorumluluğu\n\nGÜÇLÜ YÖNLER\n• Servis sırası, üçlü tabak taşıma ve temel şarap servisi\n• POS cihazıyla adisyon açma ve hesap kapatma\n• Yoğun anlarda sakin kalma, misafir taleplerini hızlıca çözme\n\nEĞİTİM & BELGELER\n• Hijyen Eğitimi Sertifikası (2023)\n• Turizm ve Otel İşletmeciliği önlisans (devam ediyor)\n\nUYGUNLUK: Akşam ve hafta sonu vardiyaları, Avrupa yakası."},
  {"n":2,"email":"isci02@isimhazir.test","name":"Burak Yıldız","phone":"0533 420 22 02","loc":"Tuzla, İstanbul","sector":"Depo / Lojistik",
   "title":"Depo & Sevkiyat Elemanı","days":150,"verified":true,
   "skills":["Saha Hizmetleri","Ekip Çalışması","B Sınıfı Ehliyet","Esnek Saatler"],
   "badges":[16,3,14,6],"show":[14,3,6,16],
   "hist":[{"e":2,"r":[5,4,5,4,5,4]},{"e":9,"t":"Malzeme Taşıma Elemanı","r":[5]}],
   "cv":"Depo ve sevkiyat operasyonlarında 3 yıllık deneyime sahibim; ağır yük ve vardiyalı çalışmaya alışığım.\n\nDENEYİM\n• 2021–2023 · Gebze'de bir 3PL deposunda sipariş toplama ve paketleme (günde ortalama 350 kalem)\n• 2023– · Kampanya dönemlerinde günlük depo personeli: palet yükleme, streçleme, araç yükleme ve sayım\n\nYETKİNLİKLER\n• El terminali ile barkodlu toplama, temel WMS ekranları\n• Transpalet kullanımı; Forklift Operatörlüğü Belgesi (2024)\n• B sınıfı ehliyet, Tuzla–Pendik–Gebze arası kendi aracıyla ulaşım\n\nİŞ GÜVENLİĞİ: Temel İSG eğitimi, KKD kullanımına özen.\n\nUYGUNLUK: Tüm vardiyalar, gece vardiyası dahil."},
  {"n":3,"email":"isci03@isimhazir.test","name":"Kaan Doğan","phone":"0535 430 33 03","loc":"Kadıköy, İstanbul","sector":"Motorlu Kurye",
   "title":"Motorlu Kurye · Anadolu Yakası","days":300,"verified":true,
   "skills":["Kurye Tecrübesi","B Sınıfı Ehliyet","Esnek Saatler","Hızlı Öğrenme"],
   "badges":[16,2,3,9,12,6,8],"show":[12,2,9,3,6],
   "hist":[{"e":3,"r":[5,5,4,5,5,5,4,5,5,5,5,5]}],
   "cv":"5 yıldır İstanbul Anadolu yakasında motorlu kurye olarak çalışıyorum; restoran, eczane ve evrak teslimatlarında deneyimliyim.\n\nDENEYİM\n• 2020–2023 · Bir yemek sipariş platformunda tam zamanlı kurye (Kadıköy–Ataşehir bölgesi)\n• 2023– · Serbest kurye: kurumsal evrak, e-ticaret ve acil teslimatlar\n\nEKİPMAN & BELGELER\n• A2 ve B sınıfı ehliyet, 5 yıldır kazasız sürüş\n• Kendi 150 cc motosikletim, kask, mont ve yağmurluk\n• Telefon tutucu ve powerbank; navigasyon ve kurye uygulamalarını rahat kullanırım\n\nGÜÇLÜ YÖNLER\n• Kadıköy, Üsküdar, Ataşehir ve Maltepe ara sokak bilgisi\n• Teslimat fotoğrafı ve imza adımlarını eksiksiz uygulama\n\nUYGUNLUK: Hafta içi tam gün, hafta sonu akşam."},
  {"n":4,"email":"isci04@isimhazir.test","name":"Ayşe Korkmaz","phone":"0536 440 44 04","loc":"Konak, İzmir","sector":"Temizlik",
   "title":"Profesyonel Temizlik Personeli","days":120,"verified":true,
   "skills":["Saha Hizmetleri","Ekip Çalışması","Esnek Saatler"],
   "badges":[16,2,3,13,6],"show":[13,2,3,6,16],"ready_newest":true,
   "hist":[{"e":4,"r":[5,5,5,5,5,5]}],
   "cv":"Ofis, ev ve otel temizliğinde 6 yıllık deneyimim var. Detaylı ve planlı çalışmayı severim.\n\nDENEYİM\n• 2018–2022 · İzmir'de 4 yıldızlı bir otelde kat hizmetleri personeli (günde 14–16 oda)\n• 2022– · Ofis ve konutlarda genel ve derin temizlik, taşınma sonrası temizlik\n\nYETKİNLİKLER\n• Kimyasal seçimi ve doğru seyreltme, renk kodlu bez sistemi\n• Cam, mutfak ve ıslak alan detay temizliği\n• Halı yıkama ve zemin cilalama makinesi kullanımı\n\nBELGELER: Hijyen Eğitimi Sertifikası, Temel İlk Yardım (2024)\n\nUYGUNLUK: Hafta içi sabah vardiyaları, Konak–Karşıyaka–Bornova."},
  {"n":5,"email":"isci05@isimhazir.test","name":"Deniz Aksoy","phone":"0537 450 55 05","loc":"Ataşehir, İstanbul","sector":"Mobil / Web Test",
   "title":"Mobil & Web Test Uzmanı (Junior)","days":35,"verified":true,
   "skills":["Teknik Destek","Hızlı Öğrenme","React","Python","İngilizce"],
   "badges":[16,1,6],"show":[1,6,16],
   "hist":[{"e":5,"r":[5,4,5]}],
   "cv":"Bilgisayar Mühendisliği 4. sınıf öğrencisiyim; yazılım test süreçlerine odaklanıyorum.\n\nDENEYİM\n• 2025 Yaz · Bir e-ticaret şirketinde QA stajyeri: 200+ test senaryosu yazımı ve koşumu\n• Serbest test günleri: Android/iOS uygulamalarında manuel ve keşif testleri\n\nARAÇLAR\n• Jira, TestRail, Postman (REST API testleri), Chrome DevTools\n• Python ile basit otomasyon betikleri, React ile küçük arayüz projeleri\n• Android Studio emülatörleri ve gerçek cihazlarda ekran kaydıyla hata raporlama\n\nDİL: İngilizce (B2), teknik dokümanları rahat okurum.\n\nHEDEF: ISTQB Foundation sertifikası (hazırlanıyorum)."},
  {"n":6,"email":"isci06@isimhazir.test","name":"Serkan Polat","phone":"0538 460 66 06","loc":"Sarıyer, İstanbul","sector":"Güvenlik",
   "title":"Özel Güvenlik Görevlisi (Silahsız)","days":210,"verified":true,
   "skills":["İletişim Becerisi","Saha Hizmetleri","Esnek Saatler","Ekip Çalışması"],
   "badges":[16,3,5,6,8],"show":[5,3,6,8,16],
   "hist":[{"e":6,"r":[4,5,3,4,5,4]},{"e":8,"t":"Fuar Alanı Güvenlik Desteği","r":[4,5]}],
   "extra":[{"pos":3,"e":6,"state":"disputed","note":"Vardiya devrine 40 dakika geç gelindi; devir tutanağı eksik dolduruldu."}],
   "cv":"Geçerli ÖGG kimlik kartına (silahsız) sahibim; site, AVM ve etkinlik güvenliğinde 5 yıllık deneyimim var.\n\nDENEYİM\n• 2019–2022 · Sarıyer'de 400 konutluk bir sitede giriş kontrol ve devriye\n• 2022–2024 · AVM'de X-ray cihazı ve kapı güvenliği, kamera izleme\n• 2024– · Konser ve fuarlarda turnike, üst araması ve kalabalık yönlendirme\n\nYETKİNLİKLER\n• Gece ve gündüz vardiyalarına uyum, 12 saatlik vardiya deneyimi\n• Olay tutanağı yazımı, telsiz kullanımı, acil durum tahliye prosedürleri\n\nBELGELER: ÖGG Kimlik Kartı (geçerli), Temel İlk Yardım, Yangın Eğitimi\n\nUYGUNLUK: Tüm vardiyalar, Avrupa yakası."},
  {"n":7,"email":"isci07@isimhazir.test","name":"Zeynep Aydın","phone":"0539 470 77 07","loc":"Çankaya, Ankara","sector":"Kasiyer",
   "title":"Kasiyer · Perakende","days":95,"verified":true,
   "skills":["POS Kullanımı","Kasa Yönetimi","Müşteri İlişkileri","İletişim Becerisi"],
   "badges":[16,3,10,6],"show":[3,10,6,16],
   "hist":[{"e":7,"r":[5,4,5,5,4]}],
   "cv":"Perakende sektöründe 2 yıllık kasa deneyimim var; hızlı ve hatasız tahsilata önem veririm.\n\nDENEYİM\n• 2023–2025 · Ankara'da bir giyim mağazasında kasiyer ve satış danışmanı\n• 2025– · Market ve mağazalarda yoğun dönem kasiyerliği\n\nYETKİNLİKLER\n• POS ve yazar kasa kullanımı, gün sonu (Z raporu) ve kasa sayımı\n• Nakit, kredi kartı, yemek kartı ve iade/değişim işlemleri\n• Kampanya ve sadakat kartı tanımlama, müşteri itirazlarını sakin yönetme\n\nEĞİTİM: Ankara Üniversitesi İşletme bölümü (devam ediyor)\n\nUYGUNLUK: Hafta sonu tam gün, hafta içi akşam."},
  {"n":8,"email":"isci08@isimhazir.test","name":"Selin Erdem","phone":"0541 480 88 08","loc":"Bakırköy, İstanbul","sector":"Fuar / Etkinlik Hostluğu",
   "title":"Fuar & Kongre Hostesi · İngilizce","days":270,"verified":true,
   "skills":["İngilizce","İletişim Becerisi","Müşteri İlişkileri","Moderatörlük"],
   "badges":[16,2,3,15,10,6,8],"show":[15,2,10,3,6],
   "hist":[{"e":8,"r":[5,5,5,5,4,5]},{"e":1,"t":"Kurumsal Gala Karşılama Görevlisi","r":[5]}],
   "cv":"Uluslararası fuar, kongre ve lansmanlarda 3 yıldır host/hostes olarak görev alıyorum.\n\nDENEYİM\n• İstanbul Fuar Merkezi ve CNR Expo'da 20+ fuarda stant karşılama ve ziyaretçi yönlendirme\n• Tıp ve teknoloji kongrelerinde kayıt masası, yaka kartı ve salon koordinasyonu\n• Ürün lansmanlarında sahne arkası koordinasyonu ve kısa sunum/moderatörlük\n\nDİL: İngilizce (C1), Almanca (A2)\n\nGÜÇLÜ YÖNLER\n• Protokol ve misafir karşılama kuralları, düzgün diksiyon\n• Uzun süre ayakta çalışmaya ve değişen programa hızlı uyum\n\nEĞİTİM: Halkla İlişkiler ve Tanıtım (lisans, 2024 mezun)"},
  {"n":9,"email":"isci09@isimhazir.test","name":"Hasan Çelik","phone":"0542 490 99 09","loc":"Nilüfer, Bursa","sector":"İnşaat / Saha Destek",
   "title":"İnşaat Saha Destek Elemanı","days":60,"verified":false,
   "skills":["Saha Hizmetleri","Ekip Çalışması"],
   "badges":[16],"show":[16],
   "hist":[{"e":9,"r":[4,3,4,5]}],
   "extra":[{"pos":1,"e":9,"state":"awaiting"}],
   "cv":"Bursa'da şantiyelerde saha destek elemanı olarak çalışıyorum; fiziksel işlere dayanıklıyım.\n\nDENEYİM\n• 2024– · Konut şantiyelerinde malzeme taşıma, iskele kurulumuna yardım ve alan düzenleme\n• Daha önce 1 yıl mobilya atölyesinde montaj yardımcısı\n\nYETKİNLİKLER\n• Temel el aletleri ve akülü matkap kullanımı\n• Beton döküm günlerinde ekip içi destek, moloz toplama\n\nBELGELER: Temel İSG eğitimi (16 saat)\n\nNOT: Platformda yeniyim; kimlik doğrulamamı tamamlamak üzereyim.\n\nUYGUNLUK: Hafta içi tam gün, Nilüfer–Osmangazi."},
  {"n":10,"email":"isci10@isimhazir.test","name":"Merve Güneş","phone":"0543 400 10 10","loc":"Moda, Kadıköy","sector":"Barista / Mutfak",
   "title":"Barista & Mutfak Yardımcısı","days":15,"verified":false,
   "skills":["Müşteri İlişkileri","POS Kullanımı","Hızlı Öğrenme"],
   "badges":[16],"show":[16],
   "hist":[{"e":10,"t":"Mutfak Hazırlık Personeli","r":[4]}],
   "cv":"Gastronomi öğrencisiyim; kafe ve mutfak ortamında kendimi geliştirmek istiyorum.\n\nDENEYİM\n• 2025 · Kadıköy'de bir kafede 6 ay yarı zamanlı barista yardımcısı: espresso, filtre kahve, süt köpürtme\n• Okul mutfağında soğuk mutfak ve hazırlık (mise en place) uygulamaları\n\nYETKİNLİKLER\n• Espresso makinesi temizliği ve öğütücü ayarı temelleri\n• Kasa/POS ile sipariş alma\n\nBELGELER: Hijyen Eğitimi Sertifikası (2025)\n\nUYGUNLUK: Hafta sonu sabah ve öğle vardiyaları."}
  ]$json$;

  v_e jsonb; v_w jsonb; v_a jsonb; v_h jsonb; v_x jsonb; v_emp jsonb;
  v_uid uuid; v_eid uuid; v_created timestamptz;
  v_num int; v_slot int; v_jid bigint; v_app_id bigint; v_asg_id bigint; v_amount int;
  v_d date; v_ts timestamptz; v_paid timestamptz;
  v_e_arr int[]; v_t_arr text[]; v_r_arr int[]; v_s_arr text[]; v_n_arr text[];
  v_r int; v_pos int; v_total int; v_step int; v_span int;
  v_title text; v_bal int; v_lines text; v_cnt int; v_avg numeric; v_dist text;
  v_brand text; v_last4 text; v_bio text; v_headline text;
  v_rec record; v_conv bigint; v_bid bigint; v_wr int;
  v_btypes text[] := array['Catering & Organizasyon','Depo / Lojistik','Kurye Firması','Temizlik Şirketi','Yazılım Test Laboratuvarı',
    'Özel Güvenlik Şirketi','Market Zinciri','Fuar & Kongre Organizasyonu','İnşaat Firması','Kafe & Mutfak'];
  -- İşverenin işçiye yorumu (puana göre) ve işçinin işverene yorumu
  v_c5 text[] := array['Çok düzenli ve dakik çalıştı, tekrar çalışmak isteriz.','Ekip uyumu harikaydı, işi eksiksiz teslim etti.',
    'Müşterilerle iletişimi çok iyiydi, teşekkürler.','Talimatları hızlı kavradı, gerektiğinde inisiyatif aldı.','Vardiyanın sonuna kadar aynı enerjiyle çalıştı.'];
  v_c4 text[] := array['İyi iş çıkardı; küçük aksaklıklar oldu ama genel olarak memnun kaldık.','Zamanında geldi, işini yaptı. Biraz daha hızlı olabilir.',
    'Güvenilir bir ekip arkadaşı, birkaç konuda hatırlatma gerekti.'];
  v_c3 text[] := array['Vardiyaya geç başladı, görev dağılımında sık hatırlatma gerekti.'];
  v_cw text[] := array['Ödeme zamanında geldi, ekip çok ilgiliydi.','Brifing netti, çalışma ortamı düzenliydi.',
    'Yemek ve mola düzeni iyiydi, tekrar çalışırım.','İş tanımı ilandan biraz farklıydı ama ödeme sorunsuzdu.'];
begin
  if exists (select 1 from auth.users where email like '%@isimhazir.test') then
    raise exception 'Test hesapları zaten var. Önce supabase/manual/cleanup_test_accounts.sql dosyasını çalıştırın.';
  end if;
  -- Canlı/paylaşılan projeye yanlışlıkla test verisi basılmasını önler.
  if not v_allow_shared_project and exists (select 1 from auth.users where email not like '%@isimhazir.test') then
    raise exception 'Bu projede gerçek kullanıcı hesapları var. Test verisini ayrı bir test/staging projesinde çalıştırın (bilerek devam etmek için v_allow_shared_project := true).';
  end if;

  -- ===================== 1) İşverenler, kartlar, aktif ilanlar =====================
  for v_e in select value from jsonb_array_elements(v_emps) loop
    v_num := (v_e->>'n')::int;
    v_created := (v_base - (v_e->>'days')::int) + time '10:00';
    v_pw := pg_temp.random_password();
    v_uid := pg_temp.seed_auth_user(v_e->>'email', v_pw, v_e->>'name', v_e->>'phone', 'employer', v_created);

    update public.profiles
    set headline = v_e->>'headline', location = v_e->>'loc', bio = v_e->>'bio', verified = true
    where id = v_uid;

    insert into seed_users values ('isveren', v_num, v_uid, v_e->>'email', v_pw, v_e->>'cat');

    insert into public.businesses (owner_id, name, business_type, category, location, description, created_at)
    values (v_uid, v_e->>'name', v_btypes[v_num], v_e->>'cat', v_e->>'loc', v_e->>'bio', v_created)
    returning id into v_bid;

    insert into public.payment_cards (user_id, brand, last4, holder_name, exp_month, exp_year, created_at)
    values (v_uid, v_e->'card'->>0, v_e->'card'->>1, upper(v_e->>'contact'), (v_e->'card'->>2)::smallint, (v_e->'card'->>3)::smallint, v_created + interval '1 day');
    if v_e ? 'card2' then
      insert into public.payment_cards (user_id, brand, last4, holder_name, exp_month, exp_year, created_at)
      values (v_uid, v_e->'card2'->>0, v_e->'card2'->>1, upper(v_e->>'contact'), (v_e->'card2'->>2)::smallint, (v_e->'card2'->>3)::smallint, v_created + interval '2 days');
    end if;

    v_slot := 0;
    for v_a in select value from jsonb_array_elements(v_e->'active') loop
      v_slot := v_slot + 1;
      v_d := v_base + (v_a->>'d')::int;
      insert into public.jobs (title, company, location, pay, rating, reviews, category, work_type, distance_km, hours, date_label, difficulty, description, owner_id, is_active, created_at, business_id)
      values (v_a->>'t', v_e->>'name', v_e->>'loc', v_e->>'pay', (v_e->>'rating')::numeric, (v_e->>'reviews')::int, v_e->>'cat', v_e->>'wt',
              (v_e->>'dist')::numeric, v_e->>'hours', pg_temp.tr_date(v_d), v_e->>'diff', v_a->>'desc', v_uid, (v_a->>'d')::int >= 0,
              least(now() - interval '1 hour', (v_d - 6) + time '09:00'), v_bid)
      returning id into v_jid;
      insert into seed_active_jobs values (v_num, v_slot, v_jid);
    end loop;
  end loop;

  -- ===================== 2) İşçiler ve geçmiş işler =====================
  for v_w in select value from jsonb_array_elements(v_wks) loop
    v_num := (v_w->>'n')::int;
    v_created := (v_base - (v_w->>'days')::int) + time '12:00';
    v_pw := pg_temp.random_password();
    v_uid := pg_temp.seed_auth_user(v_w->>'email', v_pw, v_w->>'name', v_w->>'phone', 'worker', v_created);
    insert into seed_users values ('isci', v_num, v_uid, v_w->>'email', v_pw, v_w->>'sector');

    -- Geçmişi düz listeye çevir (1 = en yeni)
    v_e_arr := '{}'; v_t_arr := '{}'; v_r_arr := '{}'; v_s_arr := '{}'; v_n_arr := '{}';
    for v_h in select value from jsonb_array_elements(v_w->'hist') loop
      for v_r in select value::int from jsonb_array_elements_text(v_h->'r') loop
        v_e_arr := array_append(v_e_arr, (v_h->>'e')::int);
        v_t_arr := array_append(v_t_arr, v_h->>'t');
        v_r_arr := array_append(v_r_arr, v_r);
        v_s_arr := array_append(v_s_arr, 'paid'::text);
        v_n_arr := array_append(v_n_arr, null::text);
      end loop;
    end loop;
    if coalesce((v_w->>'ready_newest')::boolean, false) then
      v_s_arr[1] := 'ready';
    end if;
    for v_x in select value from jsonb_array_elements(coalesce(v_w->'extra', '[]'::jsonb)) loop
      v_pos := (v_x->>'pos')::int;
      v_e_arr := v_e_arr[1:v_pos - 1] || array[(v_x->>'e')::int] || v_e_arr[v_pos:];
      v_t_arr := v_t_arr[1:v_pos - 1] || array[null::text] || v_t_arr[v_pos:];
      v_r_arr := v_r_arr[1:v_pos - 1] || array[null::int] || v_r_arr[v_pos:];
      v_s_arr := v_s_arr[1:v_pos - 1] || array[v_x->>'state'] || v_s_arr[v_pos:];
      v_n_arr := v_n_arr[1:v_pos - 1] || array[v_x->>'note'] || v_n_arr[v_pos:];
    end loop;

    v_total := cardinality(v_e_arr);
    v_span := (v_base - 5) - (v_created::date + 10);
    v_step := greatest(1, v_span / greatest(v_total, 1));
    v_bal := 0;

    for i in 1..v_total loop
      v_d := v_base - 5 - (i - 1) * v_step;
      v_emp := v_emps -> (v_e_arr[i] - 1);
      select su_id into v_eid from seed_users where su_kind = 'isveren' and su_num = v_e_arr[i];
      select id into v_bid from public.businesses where owner_id = v_eid;
      v_title := coalesce(v_t_arr[i], v_emp->'past'->>((i - 1) % jsonb_array_length(v_emp->'past')));

      insert into public.jobs (title, company, location, pay, rating, reviews, category, work_type, distance_km, hours, date_label, difficulty, description, owner_id, is_active, created_at, business_id)
      values (v_title, v_emp->>'name', v_emp->>'loc', v_emp->>'pay', (v_emp->>'rating')::numeric, (v_emp->>'reviews')::int, v_emp->>'cat', v_emp->>'wt',
              (v_emp->>'dist')::numeric, v_emp->>'hours', pg_temp.tr_date(v_d), v_emp->>'diff',
              (v_emp->>'name') || ' bünyesinde tek günlük ' || v_title || ' görevi. (Tamamlanmış test ilanı)', v_eid, false, (v_d - 6) + time '09:00', v_bid)
      returning id into v_jid;

      -- approved başvuru → job_assignments tetikleyiciyle açılır (0011)
      insert into public.applications (job_id, user_id, status, created_at)
      values (v_jid, v_uid, 'approved', (v_d - 5) + time '14:00')
      returning id into v_app_id;

      select id, amount into v_asg_id, v_amount from public.job_assignments where application_id = v_app_id;
      if v_asg_id is null then
        raise exception 'İş kaydı oluşmadı (0011 tetikleyicisi eksik mi?)';
      end if;

      v_ts := v_d + time '09:00';
      select brand, last4 into v_brand, v_last4 from public.payment_cards where user_id = v_eid order by id limit 1;
      v_paid := (v_d + 1) + time '10:30';

      update public.job_assignments set
        created_at = (v_d - 4) + time '10:00',
        checked_in_at = v_ts,
        check_in_verified_at = v_ts + interval '4 minutes',
        work_completed_at = v_ts + interval '8 hours',
        work_approved_at = case when v_s_arr[i] in ('paid', 'ready') then v_ts + interval '9 hours' end,
        issue_note = case when v_s_arr[i] = 'disputed' then v_n_arr[i] end,
        disputed_at = case when v_s_arr[i] = 'disputed' then v_ts + interval '9 hours' end,
        payout_status = case v_s_arr[i] when 'paid' then 'paid' when 'ready' then 'ready_to_pay' when 'disputed' then 'disputed' else 'locked_until_verified' end,
        card_brand = case when v_s_arr[i] = 'paid' then v_brand end,
        card_last4 = case when v_s_arr[i] = 'paid' then v_last4 end,
        paid_at = case when v_s_arr[i] = 'paid' then v_paid end,
        payout_ref = case when v_s_arr[i] = 'paid' then 'TRX-' || to_char(v_paid, 'YYMMDD') || '-' || lpad(v_asg_id::text, 6, '0') end,
        updated_at = case when v_s_arr[i] = 'paid' then v_paid else v_ts + interval '9 hours' end
      where id = v_asg_id;

      if v_s_arr[i] = 'paid' then
        v_bal := v_bal + v_amount;
      end if;

      if v_r_arr[i] is not null then
        insert into seed_ratings values (v_num, v_r_arr[i]);
        -- İşveren → işçi
        insert into public.reviews (assignment_id, reviewer_id, reviewee_id, reviewer_role, rating, comment, job_title, job_company, created_at, updated_at)
        values (v_asg_id, v_eid, v_uid, 'employer', v_r_arr[i],
                case v_r_arr[i] when 5 then v_c5[1 + (i - 1) % cardinality(v_c5)] when 4 then v_c4[1 + (i - 1) % cardinality(v_c4)] else v_c3[1] end,
                v_title, v_emp->>'name', v_ts + interval '10 hours', v_ts + interval '10 hours');
        -- İşçi → işveren (yalnızca ödemesi alınmış işlerde)
        if v_s_arr[i] = 'paid' then
          v_wr := case when (i + v_num) % 4 = 0 then 4 else 5 end;
          insert into public.reviews (assignment_id, reviewer_id, reviewee_id, reviewer_role, rating, comment, job_title, job_company, created_at, updated_at)
          values (v_asg_id, v_uid, v_eid, 'worker', v_wr, v_cw[1 + (i + v_num) % cardinality(v_cw)],
                  v_title, v_emp->>'name', v_paid + interval '2 hours', v_paid + interval '2 hours');
        end if;
      end if;
    end loop;

    v_bio := v_w->>'cv';
    v_headline := left(v_w->>'title', 80);

    update public.profiles set
      headline = v_headline,
      location = v_w->>'loc',
      bio = v_bio,
      skills = array(select jsonb_array_elements_text(v_w->'skills')),
      verified = (v_w->>'verified')::boolean,
      unlocked_badge_ids = array(select value::int from jsonb_array_elements_text(v_w->'badges')),
      showcased_badge_ids = array(select value::int from jsonb_array_elements_text(v_w->'show')),
      balance = v_bal
    where id = v_uid;
  end loop;

  -- ===================== 3) Aktif ilanlarda başvurular ve süren işler =====================
  -- (işçi, işveren, ilan sırası, durum, iş kaydı aşaması)
  for v_rec in
    select * from (values
      (1, 10, 1, 'approved', 'locked'),      -- Elif: giriş koduyla "İşe Geldim" testi
      (3,  3, 1, 'approved', 'checked_in'),  -- Kaan: işveren gelişi onaylar
      (2,  2, 1, 'approved', 'completed'),   -- Burak: işveren "İşi Onayla"
      (8,  8, 1, 'approved', 'ready'),       -- Selin: işveren kayıtlı kartla ödeme gönderir
      (1,  1, 1, 'İnceleniyor', null),
      (10, 1, 1, 'İnceleniyor', null),
      (10,10, 1, 'İnceleniyor', null),
      (2,  2, 2, 'İnceleniyor', null),
      (3,  3, 2, 'İnceleniyor', null),
      (4,  4, 1, 'İnceleniyor', null),
      (4,  4, 2, 'İnceleniyor', null),       -- kabul edilen davetten gelen başvuru
      (5,  5, 1, 'İnceleniyor', null),
      (6,  6, 1, 'İnceleniyor', null),
      (7,  7, 1, 'İnceleniyor', null),
      (8,  8, 2, 'İnceleniyor', null),
      (9,  9, 1, 'İnceleniyor', null),
      (9,  2, 1, 'rejected', null),
      (10, 7, 2, 'rejected', null)
    ) as t(w, e, slot, status, stage)
  loop
    select aj_job_id into v_jid from seed_active_jobs where aj_emp = v_rec.e and aj_slot = v_rec.slot;
    select su_id into v_uid from seed_users where su_kind = 'isci' and su_num = v_rec.w;

    insert into public.applications (job_id, user_id, status, created_at)
    values (v_jid, v_uid, v_rec.status, now() - make_interval(hours => 20 + v_rec.w * 3 + v_rec.slot))
    returning id into v_app_id;

    if v_rec.status = 'approved' then
      select id into v_asg_id from public.job_assignments where application_id = v_app_id;
      if v_rec.stage = 'checked_in' then
        update public.job_assignments set checked_in_at = now() - interval '90 minutes', updated_at = now() - interval '90 minutes' where id = v_asg_id;
      elsif v_rec.stage = 'completed' then
        v_ts := (v_base - 1) + time '08:00';
        update public.job_assignments
        set checked_in_at = v_ts, check_in_verified_at = v_ts + interval '3 minutes',
            work_completed_at = v_ts + interval '9 hours', updated_at = v_ts + interval '9 hours'
        where id = v_asg_id;
      elsif v_rec.stage = 'ready' then
        v_ts := (v_base - 2) + time '09:00';
        update public.job_assignments
        set checked_in_at = v_ts, check_in_verified_at = v_ts + interval '2 minutes',
            work_completed_at = v_ts + interval '10 hours', work_approved_at = v_ts + interval '11 hours',
            payout_status = 'ready_to_pay', updated_at = v_ts + interval '11 hours'
        where id = v_asg_id;
      end if;
    end if;
  end loop;

  -- Tetikleyicilerin ürettiği "Başvurunuz İletildi" bildirimleri (geçmiş işler dahil) temizlenir;
  -- yerine güncel duruma uygun bildirimler eklenir.
  delete from public.notifications where target_user_id in (select su_id from seed_users);

  insert into public.notifications (target_user_id, type, title, body, created_at)
  select u.su_id, n.type, n.title, n.body, now() - n.ago
  from (values
    ('isci', 1, 'applications', 'İşe Kabul Edildiniz', 'Kahve Durağı Kafe & Mutfak - Barista Yardımcısı ilanına başvurunuz onaylandı. Tebrikler!', interval '5 hours'),
    ('isci', 3, 'applications', 'İşe Kabul Edildiniz', 'Hızlı Paket Kurye Hizmetleri - Öğle Saati Motorlu Kurye ilanına başvurunuz onaylandı. Tebrikler!', interval '20 hours'),
    ('isci', 2, 'work', 'İşe Gelişin Onaylandı', 'İşveren işe gelişini onayladı. İş bitince "İşi Tamamladım" butonuna bas.', interval '30 hours'),
    ('isci', 8, 'work', 'İşin Onaylandı', 'İşveren işini onayladı; ödeme transferi onaylandı ve gönderilmeyi bekliyor.', interval '36 hours'),
    ('isci', 9, 'applications', 'Başvurunuz Sonuçlandı', 'Anadolu Depo Lojistik - Sevkiyat ve Yükleme Elemanı ilanı için bu sefer olumlu dönüş yapılamadı.', interval '2 days'),
    ('isci', 10, 'applications', 'Başvurunuz Sonuçlandı', 'Merkez Market - Ek Kasa Personeli (Kampanya Dönemi) ilanı için bu sefer olumlu dönüş yapılamadı.', interval '1 day'),
    ('isveren', 3, 'work', 'İşçi İşe Geldi', 'İşçi işe geldiğini bildirdi; Başvurular sekmesinden gelişini onaylayın.', interval '90 minutes'),
    ('isveren', 2, 'work', 'İş Teslim Edildi', 'İşçi işi tamamladığını bildirdi. İşi onaylayın veya sorun bildirin.', interval '20 hours'),
    ('isveren', 9, 'work', 'İş Teslim Edildi', 'İşçi işi tamamladığını bildirdi. İşi onaylayın veya sorun bildirin.', interval '4 days')
  ) as n(kind, num, type, title, body, ago)
  join seed_users u on u.su_kind = n.kind and u.su_num = n.num;

  -- ===================== 4) İş davetleri (Gelen Teklifler) =====================
  for v_rec in
    select * from (values
      (5, 2, 5, 'pending',  'Test senaryosu deneyimin ilgimizi çekti; regresyon gününde seninle çalışmak isteriz.'),
      (1, 2, 10, 'pending', 'Kafe deneyimin hafta sonu düğün ekibimize çok uyar. Yemek ve servis bizden.'),
      (6, 2, 6, 'pending',  'Gece vardiyası deneyimin için seni AVM ekibimize davet ediyoruz.'),
      (8, 2, 1, 'pending',  'Gala servisindeki puanlarını gördük; kongre karşılama ekibimize katılmak ister misin?'),
      (9, 1, 2, 'pending',  'Depo ve malzeme taşıma deneyimin şantiye ekibimiz için ideal.'),
      (4, 2, 4, 'accepted', 'Tam puanlı temizlik geçmişin için otel ekibimize davet ediyoruz.'),
      (3, 2, 7, 'declined', 'Kampanya haftasında kurye operasyon masasında destek arıyoruz.')
    ) as t(e, slot, w, status, msg)
  loop
    select aj_job_id into v_jid from seed_active_jobs where aj_emp = v_rec.e and aj_slot = v_rec.slot;
    select su_id into v_eid from seed_users where su_kind = 'isveren' and su_num = v_rec.e;
    select su_id into v_uid from seed_users where su_kind = 'isci' and su_num = v_rec.w;
    insert into public.job_invitations (job_id, employer_id, worker_id, message, status, created_at)
    values (v_jid, v_eid, v_uid, v_rec.msg, v_rec.status, now() - make_interval(hours => 6 + v_rec.w * 2));
  end loop;

  -- ===================== 5) Mesajlaşmalar =====================
  for v_rec in
    select * from (values
      (10, 1, 1, 'Merhaba Elif Hanım, başvurunuzu onayladık. Vardiya 08:00''de başlıyor; giriş kodunu kapıda vereceğiz.', 'Teşekkür ederim, 07:50''de orada olurum.', true),
      (3, 1, 3, 'Kaan Bey, merkezde sizi bekliyoruz. Kask ve çantayı buradan alabilirsiniz.', 'Merkeze geldim, motor hazır. İşe geldim bildirimini gönderdim.', false),
      (2, 1, 2, 'Burak, bugünkü sevkiyat için teşekkürler. Akşam işi onaylayacağım.', 'Rica ederim, 3 numaralı rampadaki paletleri de streçledim.', true),
      (8, 1, 8, 'Selin Hanım, fuarda harika iş çıkardınız. Ödemenizi bugün gönderiyoruz.', 'Çok teşekkürler! Bir sonraki fuarda da görev almak isterim.', false),
      (5, 2, 5, 'Merhaba Deniz, regresyon test günü için davet gönderdik. Sorun olursa yazabilirsin.', 'Merhaba, daveti gördüm; test ortamı bilgilerini paylaşabilir misiniz?', true)
    ) as t(e, slot, w, emp_msg, wrk_msg, emp_unread)
  loop
    select aj_job_id into v_jid from seed_active_jobs where aj_emp = v_rec.e and aj_slot = v_rec.slot;
    select su_id into v_eid from seed_users where su_kind = 'isveren' and su_num = v_rec.e;
    select su_id into v_uid from seed_users where su_kind = 'isci' and su_num = v_rec.w;
    insert into public.conversations (job_id, worker_id, employer_id, created_at, updated_at)
    values (v_jid, v_uid, v_eid, now() - interval '3 hours', now() - interval '3 hours')
    returning id into v_conv;
    insert into public.messages (conversation_id, sender_id, body, read_at, created_at)
    values (v_conv, v_eid, v_rec.emp_msg, now() - interval '150 minutes', now() - interval '3 hours');
    insert into public.messages (conversation_id, sender_id, body, read_at, created_at)
    values (v_conv, v_uid, v_rec.wrk_msg, case when v_rec.emp_unread then null else now() - interval '30 minutes' end, now() - interval '2 hours');
  end loop;

  -- 0015 varsa: ilanlara gerçek zaman damgası (iş günü = created_at + 6 gün, saat etiketi İstanbul saatiyle)
  -- ve onaylı kişi sayısına göre kontenjan. 0015 yoksa bu adım atlanır.
  if exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'jobs' and column_name = 'starts_at') then
    execute $q$
      update public.jobs j
      set starts_at = t.s,
          ends_at = case when t.e <= t.s then t.e + interval '1 day' else t.e end,
          capacity = greatest(j.capacity, (select count(*)::int from public.applications a where a.job_id = j.id and a.status = 'approved'), 2)
      from (
        select jj.id,
          ((jj.created_at at time zone 'Europe/Istanbul')::date + 6 + split_part(jj.hours, ' - ', 1)::time) at time zone 'Europe/Istanbul' as s,
          ((jj.created_at at time zone 'Europe/Istanbul')::date + 6 + split_part(jj.hours, ' - ', 2)::time) at time zone 'Europe/Istanbul' as e
        from public.jobs jj
        where jj.owner_id in (select su_id from seed_users) and jj.hours ~ '^\d{2}:\d{2} - \d{2}:\d{2}$'
      ) t
      where t.id = j.id
    $q$;
  end if;

  raise notice 'Test verisi oluşturuldu: % hesap, % ilan, % başvuru, % iş kaydı, % değerlendirme',
    (select count(*) from seed_users),
    (select count(*) from public.jobs where owner_id in (select su_id from seed_users)),
    (select count(*) from public.applications where user_id in (select su_id from seed_users)),
    (select count(*) from public.job_assignments where worker_id in (select su_id from seed_users)),
    (select count(*) from public.reviews where reviewer_id in (select su_id from seed_users));
end
$seed$;

-- =============================================================================
-- Özet: hesaplar, şifreler ve profil durumu
-- =============================================================================
select
  u.su_kind                                                           as tip,
  u.su_email                                                          as eposta,
  u.su_pw                                                             as sifre,
  p.name                                                              as ad,
  u.su_sector                                                         as sektor,
  (select count(*) from seed_ratings r
     where u.su_kind = 'isci' and r.sr_worker = u.su_num)             as puanli_is,
  -- İşveren panelindeki "Onaylı İş" = onaylanmış başvuru sayısı (süren/sorunlu işler dahil)
  (select count(*) from public.applications a
     where a.user_id = u.su_id and a.status = 'approved')             as onayli_is,
  (select count(*) from public.reviews r where r.reviewee_id = u.su_id) as alinan_yorum,
  (select replace(to_char(avg(r.rating), 'FM0.00'), '.', ',')
     from public.reviews r where r.reviewee_id = u.su_id)             as ort_puan,
  p.verified                                                          as dogrulandi,
  p.balance                                                           as bakiye_tl,
  (select string_agg((array['Hızlı Yanıt Veren','Süper Çalışan','Dakik Personel','Seri İşçi','Esnek Güç','Güvenilir Profil',
      'Onaylı Esnaf Dostu','Kıdemli Üye','Kusursuz Sicil','İletişim Uzmanı','Garsonlar Kralı','Hızlı Kurye','Temizlik Gurusu',
      'Depo Canavarı','Etkinlik Akıncısı','İlk Adım','Yevmiye Canavarı','Günün Kurtarıcısı','5 Yıldızlı Yıldız','İşin Hazır Efsanesi'])[b], ', ')
     from unnest(p.unlocked_badge_ids) b)                             as rozetler
from seed_users u
join public.profiles p on p.id = u.su_id
order by u.su_kind, u.su_num;
