// Yasal metinler (TASLAK). Uygulama içi pencere (LegalSheet) ve web rotaları (/kullanim-kosullari,
// /gizlilik-politikasi, /kvkk-aydinlatma-metni) aynı içeriği kullanır.
// Köşeli parantezli alanlar ([Şirket unvanı] vb.) hukuk müşavirliği / şirket bilgileriyle doldurulacaktır.

export const LEGAL_DRAFT_NOTICE =
  "Bu metin test ve ön-yayın aşaması için hazırlanmış taslak metindir; mağaza yayını ve ticari faaliyet öncesi hukuk müşavirliği tarafından güncellenecektir.";

export const LEGAL_CONTACT_EMAIL = "destek@isimhazir.com";

export type LegalDocKey = "terms" | "privacy" | "kvkk";

export type LegalSection = {
  heading: string;
  body?: string[];
  list?: string[];
};

export type LegalDoc = {
  key: LegalDocKey;
  title: string;
  // Sekmelerde kullanılan kısa ad.
  shortTitle: string;
  path: string;
  version: string;
  updated: string;
  intro: string;
  sections: LegalSection[];
};

const CONTROLLER = "[Şirket unvanı] (\"İşimHazır\" veya \"Platform\")";

const TERMS: LegalDoc = {
  key: "terms",
  title: "Kullanım Koşulları",
  shortTitle: "Koşullar",
  path: "/kullanim-kosullari",
  version: "Taslak v0.1",
  updated: "27 Kasım 2026",
  intro:
    "Bu koşullar, İşimHazır mobil uygulaması ve web sitesinin (birlikte \"Platform\") kullanımını düzenler. Hesap oluşturarak veya Platform'u kullanarak bu koşulları kabul etmiş sayılırsın. Başlıklar taslaktır; nihai hukuki bağlayıcılık avukat onayından sonra oluşacaktır.",
  sections: [
    {
      heading: "1. Taraflar ve Tanımlar",
      body: [`Platform, ${CONTROLLER} tarafından işletilir. Adres: [Adres] · MERSİS: [MERSİS no] · E-posta: ${LEGAL_CONTACT_EMAIL}.`],
      list: [
        "İşçi: Platform'da ilanlara başvuran veya davet alan gerçek kişi kullanıcı.",
        "İşveren: Platform'da işletme profili oluşturan, ilan yayınlayan ve işçi arayan kullanıcı.",
        "İlan: İşverenin yayınladığı; iş tanımı, tarih/saat, ücret ve kontenjan içeren iş teklifi.",
        "İş Kaydı: Onaylanan başvurudan sonra oluşan; işe geliş, teslim ve ödeme adımlarını izleyen kayıt.",
      ],
    },
    {
      heading: "2. Platform'un Rolü: Aracı Hizmet Sağlayıcı",
      body: [
        "İşimHazır, işçi ile işvereni bir araya getiren bir eşleştirme ve aracılık platformudur. Platform; ilanın, işin veya iş ilişkisinin tarafı değildir, işveren veya işçi sıfatı taşımaz ve özel istihdam bürosu olarak faaliyet göstermez. [Avukat değerlendirmesi: 4904 sayılı Kanun ve 6563 sayılı Kanun kapsamındaki nitelendirme.]",
        "İş ilişkisinin kurulması, şartları ve ifası tamamen işçi ile işveren arasındadır. Platform, ilan içeriğinin doğruluğunu veya kullanıcıların niteliklerini garanti etmez; doğrulama rozetleri yalnızca belirtilen kontrolün yapıldığını gösterir.",
      ],
    },
    {
      heading: "3. Üyelik ve Hesap Güvenliği",
      list: [
        "Platform'a yalnızca 18 yaşını doldurmuş kişiler üye olabilir.",
        "Kayıt sırasında doğru, güncel ve sana ait bilgiler vermelisin; her kişi yalnızca bir hesap açabilir.",
        "Şifrenin gizliliğinden sen sorumlusun; hesabında yetkisiz kullanım fark edersen hemen bize bildir.",
        "Hesabını istediğin zaman Ayarlar → Hesabımı Sil adımından veya /hesap-silme sayfasından silebilirsin.",
      ],
    },
    {
      heading: "4. İşverenin Yükümlülükleri",
      list: [
        "İlanda ücret, tarih, saat, konum ve iş tanımını doğru ve eksiksiz belirtmek.",
        "İşçi çalıştırmaya ilişkin tüm yasal yükümlülükleri (ör. sigorta bildirimi, iş sağlığı ve güvenliği, çalışma süreleri, asgari ücret) kendi sorumluluğunda yerine getirmek. [Avukat değerlendirmesi: 4857, 5510 ve 6331 sayılı Kanunlar.]",
        "Ayrımcı, yanıltıcı veya hukuka aykırı ilan yayınlamamak; onaylanan işçiye anlaşılan ücreti zamanında ödemek.",
      ],
    },
    {
      heading: "5. İşçinin Yükümlülükleri",
      list: [
        "Profilinde yetenek, deneyim ve iletişim bilgilerini doğru beyan etmek.",
        "Onaylandığı işe zamanında gelmek; gelemeyecekse işvereni Platform üzerinden önceden bilgilendirmek.",
        "İşe geliş kodunu ve iş teslimini gerçeğe uygun şekilde girmek.",
      ],
    },
    {
      heading: "6. İçerik Kuralları, Şikayet ve Moderasyon",
      body: [
        "İlan, profil, mesaj, fotoğraf ve değerlendirmelerde hakaret, taciz, nefret söylemi, müstehcenlik, dolandırıcılık, kişisel verilerin izinsiz paylaşımı ve hukuka aykırı içeriğe sıfır tolerans uygulanır.",
        "Platform, kurallara aykırı içeriği bildirim almaksızın kaldırabilir, ilgili hesabı geçici olarak kısıtlayabilir veya kapatabilir. Kullanıcılar uygunsuz içeriği şikayet edebilir ve diğer kullanıcıları engelleyebilir; şikayetler en geç 24 saat içinde incelenir. [Şikayet/engelleme özellikleri geliştirme aşamasındadır.]",
      ],
    },
    {
      heading: "7. Ödeme, İşe Geliş Doğrulaması ve Uyuşmazlıklar",
      body: [
        "Ödemeler, işe gelişin doğrulanması ve işin işveren tarafından onaylanmasından sonra lisanslı bir ödeme kuruluşu aracılığıyla yapılır. Platform ödeme kuruluşu değildir ve kullanıcı fonlarını kendi hesabında tutmaz. [Ödeme altyapısı entegrasyonu tamamlanmadan bu madde yürürlüğe girmez; 6493 sayılı Kanun değerlendirmesi avukata bırakılmıştır.]",
        "İşveren bir sorun bildirdiğinde ödeme kilitlenir. Taraflar uyuşmazlığı öncelikle kendi aralarında çözmeye çalışır; Platform çözüm için yardımcı olabilir ancak hakem veya taraf değildir. [Uyuşmazlık süreci ve süreleri belirlenecek.]",
      ],
    },
    {
      heading: "8. Değerlendirmeler",
      body: [
        "Tamamlanan işlerden sonra taraflar birbirini puanlayabilir. Değerlendirmeler gerçek deneyime dayanmalıdır; sahte, karşılık beklenerek yapılan veya kurallara aykırı değerlendirmeler kaldırılabilir.",
      ],
    },
    {
      heading: "9. Sorumluluğun Sınırlandırılması",
      body: [
        "Platform, kullanıcılar arasındaki iş ilişkisinden, işin ifasından, iş kazalarından, ücretin ödenmemesinden veya kullanıcıların beyanlarının doğruluğundan doğan zararlardan, kendi kusuru bulunmadıkça sorumlu değildir.",
        "Platform kesintisiz ve hatasız hizmet garantisi vermez; bakım, teknik arıza veya mücbir sebep hâllerinde hizmet geçici olarak durabilir. Platform'un sorumluluğu, emredici hukuk kurallarının izin verdiği ölçüde [üst sınır belirlenecek] ile sınırlıdır. [Tüketici mevzuatı karşısındaki geçerliliği avukat tarafından değerlendirilecektir.]",
      ],
    },
    {
      heading: "10. Hesabın Askıya Alınması, Sonlandırılması ve Silinmesi",
      body: [
        "Koşulların ihlali hâlinde Platform hesabı askıya alabilir veya kapatabilir. Kullanıcı hesabını dilediği zaman silebilir; devam eden ödeme, iş veya bakiye varsa silme, tarafların haklarını korumak için bunlar sonuçlanana kadar ertelenir.",
      ],
    },
    {
      heading: "11. Fikri Mülkiyet",
      body: [
        "Platform'un yazılımı, tasarımı ve markası İşimHazır'a aittir. Kullanıcı, yüklediği içerik üzerindeki haklarını korur ve bu içeriğin Platform'da gösterilmesi için İşimHazır'a, hesap silinene kadar süreli, ücretsiz ve münhasır olmayan bir kullanım izni verir.",
      ],
    },
    {
      heading: "12. Değişiklikler",
      body: ["Koşullar güncellenebilir. Önemli değişiklikler uygulama içi bildirimle duyurulur; güncellemeden sonra kullanıma devam etmek yeni koşulların kabulü anlamına gelir."],
    },
    {
      heading: "13. Uygulanacak Hukuk ve Yetki",
      body: ["Bu koşullara Türkiye Cumhuriyeti hukuku uygulanır. Tüketici sıfatına sahip kullanıcılar için tüketici hakem heyetleri ve tüketici mahkemeleri yetkilidir. [Yetkili mahkeme/icra daireleri avukat tarafından belirlenecek.]"],
    },
    {
      heading: "14. İletişim",
      body: [`Sorular ve bildirimler için: ${LEGAL_CONTACT_EMAIL}`],
    },
  ],
};

const PRIVACY: LegalDoc = {
  key: "privacy",
  title: "Gizlilik Politikası",
  shortTitle: "Gizlilik",
  path: "/gizlilik-politikasi",
  version: "Taslak v0.1",
  updated: "27 Kasım 2026",
  intro:
    "Bu politika, İşimHazır'ı kullanırken hangi verilerini topladığımızı, nasıl kullandığımızı, kimlerle paylaştığımızı ve haklarını açıklar. KVKK kapsamındaki ayrıntılar için KVKK Aydınlatma Metni'ne bakabilirsin.",
  sections: [
    {
      heading: "1. Topladığımız Veriler",
      list: [
        "Hesap bilgileri: ad soyad, e-posta, telefon numarası (isteğe bağlı), şifre (yalnızca şifrelenmiş özet olarak saklanır), hesap tipi.",
        "Profil bilgileri: profil fotoğrafı, yetenekler, rozetler, değerlendirmeler ve puanlar.",
        "İşveren bilgileri: işletme adı, sektörü, adresi, açıklaması, logo/kapak ve galeri fotoğrafları, ilanlar.",
        "Kullanım ve işlem verileri: başvurular, kayıtlı ilanlar, davetler, iş kayıtları (işe geliş, teslim, onay), arama geçmişi, bildirimler.",
        "Mesajlar: Platform içi sohbetlerde gönderdiğin mesajlar.",
        "Finansal bilgiler: işçiler için IBAN ve hesap sahibi adı; işverenler için kart markası, son 4 hane ve son kullanma tarihi. Kart numarasının tamamı ve CVV hiçbir zaman saklanmaz.",
        "Konum: yalnızca \"yakınımdaki işler\" gibi bir özelliği kullandığında, iznin alınarak cihaz konumu kullanılır; cihaz konumu sunucuda saklanmaz.",
        "Cihaz tercihleri: tema ve mod tercihi yalnızca cihazında (yerel depolama) tutulur.",
      ],
    },
    {
      heading: "2. Verileri Kullanma Amaçlarımız",
      list: [
        "Hesabını oluşturmak ve oturumunu güvenle yönetmek.",
        "İşçi ile işvereni eşleştirmek; ilan, başvuru, davet ve mesajlaşma özelliklerini sunmak.",
        "İşe gelişi doğrulamak, iş onayını ve ödeme sürecini yürütmek.",
        "Güvenliği sağlamak, kötüye kullanımı ve dolandırıcılığı önlemek, kurallara aykırı içeriği denetlemek.",
        "Yasal yükümlülükleri yerine getirmek ve destek taleplerini yanıtlamak.",
      ],
    },
    {
      heading: "3. Diğer Kullanıcılarla Paylaşılanlar",
      body: [
        "Profil adın, fotoğrafın, yeteneklerin, rozetlerin ve değerlendirmelerin; başvurduğun veya seni davet eden işverenlere ve Platform'daki ilgili kullanıcılara gösterilir. İşletme profilleri ve ilanlar tüm kullanıcılara açıktır. E-posta adresin ve telefon numaran diğer kullanıcılara gösterilmez; iletişim Platform içi mesajlaşma üzerinden yapılır.",
      ],
    },
    {
      heading: "4. Hizmet Sağlayıcılar ve Yurt Dışı Aktarım",
      body: [
        "Verilerini satmayız ve reklam amacıyla paylaşmayız. Platform'u çalıştırmak için şu hizmet sağlayıcılarla çalışırız: veritabanı, kimlik doğrulama ve dosya depolama için Supabase; barındırma için [barındırma sağlayıcısı]; yazı tipleri için Google Fonts; ödeme için [lisanslı ödeme kuruluşu].",
        "Bu sağlayıcıların sunucuları yurt dışında bulunabilir. Yurt dışı aktarım KVKK md. 9'a uygun güvencelerle (ör. standart sözleşme) yapılır. [Sunucu bölgeleri ve aktarım dayanağı netleştirilecek.]",
      ],
    },
    {
      heading: "5. Saklama Süreleri",
      body: [
        "Verilerin hesabın açık olduğu sürece saklanır. Hesabını sildiğinde verilerin derhâl silinir; yasal yükümlülük gereği saklanması zorunlu kayıtlar (ör. ödeme ve fatura kayıtları) yalnızca ilgili mevzuattaki süre boyunca ve bu amaçla saklanır. [Saklama ve imha politikası hazırlanacak.]",
      ],
    },
    {
      heading: "6. Güvenlik",
      body: [
        "Veriler aktarım sırasında şifrelenir (HTTPS). Veritabanında satır düzeyi erişim kurallarıyla her kullanıcı yalnızca yetkili olduğu verilere erişebilir; şifreler yalnızca özet olarak saklanır.",
      ],
    },
    {
      heading: "7. Çocukların Gizliliği",
      body: ["Platform 18 yaş altı kişilere yönelik değildir ve bu kişilerden bilerek veri toplamaz. 18 yaş altı bir kullanıcıya ait hesap tespit edilirse kapatılır."],
    },
    {
      heading: "8. Hesap ve Veri Silme",
      body: [
        "Hesabını uygulamada Ayarlar → Hesabımı Sil (işveren hesabında İşletme Profili → Hesabımı Sil) adımından silebilirsin. Uygulamaya erişemiyorsan /hesap-silme sayfasından talep gönderebilirsin.",
      ],
    },
    {
      heading: "9. Hakların",
      body: [`Verilerine erişme, düzeltme, silme ve itiraz haklarını kullanmak için ${LEGAL_CONTACT_EMAIL} adresine yazabilirsin. Ayrıntılar KVKK Aydınlatma Metni'ndedir.`],
    },
    {
      heading: "10. Değişiklikler",
      body: ["Bu politika güncellenebilir; önemli değişiklikler uygulama içinde duyurulur."],
    },
  ],
};

const KVKK: LegalDoc = {
  key: "kvkk",
  title: "KVKK Aydınlatma Metni",
  shortTitle: "KVKK",
  path: "/kvkk-aydinlatma-metni",
  version: "Taslak v0.1",
  updated: "27 Kasım 2026",
  intro:
    "6698 sayılı Kişisel Verilerin Korunması Kanunu (\"KVKK\") md. 10 ve Aydınlatma Yükümlülüğünün Yerine Getirilmesinde Uyulacak Usul ve Esaslar Hakkında Tebliğ uyarınca, kişisel verilerinin işlenmesine ilişkin seni bilgilendiririz.",
  sections: [
    {
      heading: "1. Veri Sorumlusu",
      body: [`${CONTROLLER} · Adres: [Adres] · MERSİS: [MERSİS no] · E-posta: ${LEGAL_CONTACT_EMAIL} · KEP: [KEP adresi]`],
    },
    {
      heading: "2. İşlenen Kişisel Veri Kategorileri",
      list: [
        "Kimlik: ad soyad.",
        "İletişim: e-posta adresi, telefon numarası.",
        "Görsel kayıt: profil fotoğrafı, işletme fotoğrafları.",
        "Mesleki deneyim: yetenekler, rozetler, tamamlanan işler, değerlendirmeler.",
        "Müşteri işlem: ilanlar, başvurular, davetler, iş kayıtları, mesajlar, arama geçmişi, bildirimler.",
        "Finans: IBAN ve hesap sahibi adı; kart markası, son 4 hane ve son kullanma tarihi; cüzdan bakiyesi ve çekim kayıtları.",
        "Lokasyon: işletme adresi; izin verildiğinde anlık cihaz konumu (sunucuda saklanmaz).",
        "İşlem güvenliği: oturum bilgileri, şifre özeti, işe geliş kodu deneme kayıtları.",
      ],
    },
    {
      heading: "3. İşleme Amaçları",
      list: [
        "Üyelik işlemlerinin yürütülmesi ve hesabın yönetilmesi,",
        "İşçi–işveren eşleştirme, ilan, başvuru, davet ve mesajlaşma hizmetlerinin sunulması,",
        "İşe gelişin doğrulanması, iş onayı ve ödeme süreçlerinin yürütülmesi,",
        "Bilgi güvenliği, kötüye kullanımın ve dolandırıcılığın önlenmesi, içerik denetimi,",
        "Talep ve şikayetlerin yanıtlanması, yetkili kurumlara bilgi verilmesi ve hukuki yükümlülüklerin yerine getirilmesi.",
      ],
    },
    {
      heading: "4. Hukuki Sebepler",
      list: [
        "KVKK md. 5/2-c: Sözleşmenin kurulması veya ifasıyla doğrudan ilgili olması (üyelik, eşleştirme, iş kaydı, ödeme).",
        "KVKK md. 5/2-ç: Veri sorumlusunun hukuki yükümlülüğünü yerine getirmesi.",
        "KVKK md. 5/2-e: Bir hakkın tesisi, kullanılması veya korunması (uyuşmazlık kayıtları).",
        "KVKK md. 5/2-f: Temel hak ve özgürlüklere zarar vermemek kaydıyla meşru menfaat (güvenlik, kötüye kullanımın önlenmesi).",
        "Açık rıza: yalnızca yukarıdaki sebeplere dayanmayan işlemler için ayrıca alınır. [Açık rıza gerektiren işlemler avukat tarafından belirlenecek.]",
      ],
    },
    {
      heading: "5. Toplama Yöntemi",
      body: ["Kişisel verilerin; mobil uygulama ve web sitesi üzerinden, senin girdiğin formlar, yüklediğin içerikler ve Platform'u kullanımın sırasında elektronik ortamda, otomatik yollarla toplanır."],
    },
    {
      heading: "6. Aktarım",
      body: [
        "Kişisel verilerin; hizmetin sunulması için Platform'daki ilgili kullanıcılarla (ör. başvurduğun işveren), barındırma, veritabanı ve depolama hizmeti aldığımız tedarikçilerle (Supabase, [barındırma sağlayıcısı]), ödeme süreçleri için [lisanslı ödeme kuruluşu] ile ve talep hâlinde yetkili kamu kurum ve kuruluşlarıyla KVKK md. 8 ve 9'a uygun olarak paylaşılabilir.",
        "Tedarikçi sunucularının yurt dışında bulunması hâlinde aktarım, KVKK md. 9 kapsamındaki uygun güvencelerle yapılır. [Aktarım dayanağı ve ülkeler netleştirilecek.]",
      ],
    },
    {
      heading: "7. KVKK md. 11 Kapsamındaki Hakların",
      list: [
        "Kişisel verilerinin işlenip işlenmediğini öğrenme ve işlenmişse bilgi talep etme,",
        "İşlenme amacını ve amacına uygun kullanılıp kullanılmadığını öğrenme,",
        "Yurt içinde veya yurt dışında aktarıldığı üçüncü kişileri bilme,",
        "Eksik veya yanlış işlenmişse düzeltilmesini isteme,",
        "KVKK md. 7 şartları çerçevesinde silinmesini veya yok edilmesini isteme,",
        "Düzeltme ve silme işlemlerinin aktarılan üçüncü kişilere bildirilmesini isteme,",
        "Münhasıran otomatik sistemlerle analiz edilmesi sonucu aleyhine bir sonucun ortaya çıkmasına itiraz etme,",
        "Kanuna aykırı işleme nedeniyle zarara uğraman hâlinde zararın giderilmesini talep etme.",
      ],
    },
    {
      heading: "8. Başvuru Yöntemi",
      body: [
        `Haklarını kullanmak için talebini ${LEGAL_CONTACT_EMAIL} adresine kayıtlı e-postandan veya [Adres] adresine yazılı olarak iletebilirsin. Talebin, Veri Sorumlusuna Başvuru Usul ve Esasları Hakkında Tebliğ uyarınca en geç 30 gün içinde ücretsiz olarak sonuçlandırılır.`,
      ],
    },
  ],
};

export const LEGAL_DOCS: Record<LegalDocKey, LegalDoc> = { terms: TERMS, privacy: PRIVACY, kvkk: KVKK };
export const LEGAL_DOC_ORDER: LegalDocKey[] = ["terms", "privacy", "kvkk"];
