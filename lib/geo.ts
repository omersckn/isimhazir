// ---------------------------------------------------------------------------
// Konum ve mesafe (0015). Harici harita/geocoding servisi kullanılmaz: "Kadıköy, İstanbul" gibi serbest
// metin, aşağıdaki il merkezi / ilçe koordinat tablosuyla eşleştirilir. Koordinatlar yaklaşıktır
// (ilçe merkezi); kesin konum için işletme veya kullanıcı cihaz konumunu (izinle) kullanabilir.
// ---------------------------------------------------------------------------

export type Coords = { lat: number; lng: number };
export type GeoPoint = Coords & { precision: "device" | "exact" | "district" | "province" };

// 81 il merkezi
const PROVINCES: Record<string, [number, number]> = {
  adana: [37.0, 35.32], adiyaman: [37.76, 38.28], afyonkarahisar: [38.76, 30.54], agri: [39.72, 43.05], amasya: [40.65, 35.83],
  ankara: [39.93, 32.86], antalya: [36.89, 30.71], artvin: [41.18, 41.82], aydin: [37.85, 27.85], balikesir: [39.65, 27.88],
  bilecik: [40.14, 29.98], bingol: [38.88, 40.5], bitlis: [38.4, 42.11], bolu: [40.74, 31.61], burdur: [37.72, 30.29],
  bursa: [40.19, 29.06], canakkale: [40.15, 26.41], cankiri: [40.6, 33.62], corum: [40.55, 34.95], denizli: [37.78, 29.09],
  diyarbakir: [37.91, 40.24], edirne: [41.68, 26.56], elazig: [38.68, 39.22], erzincan: [39.75, 39.49], erzurum: [39.9, 41.27],
  eskisehir: [39.78, 30.52], gaziantep: [37.07, 37.38], giresun: [40.91, 38.39], gumushane: [40.46, 39.48], hakkari: [37.58, 43.74],
  hatay: [36.2, 36.16], isparta: [37.76, 30.55], mersin: [36.8, 34.64], istanbul: [41.01, 28.98], izmir: [38.42, 27.14],
  kars: [40.6, 43.1], kastamonu: [41.38, 33.78], kayseri: [38.73, 35.49], kirklareli: [41.73, 27.22], kirsehir: [39.15, 34.16],
  kocaeli: [40.77, 29.92], konya: [37.87, 32.48], kutahya: [39.42, 29.98], malatya: [38.35, 38.31], manisa: [38.61, 27.43],
  kahramanmaras: [37.58, 36.94], mardin: [37.31, 40.74], mugla: [37.22, 28.36], mus: [38.74, 41.49], nevsehir: [38.62, 34.71],
  nigde: [37.97, 34.68], ordu: [40.98, 37.88], rize: [41.02, 40.52], sakarya: [40.78, 30.4], samsun: [41.29, 36.33],
  siirt: [37.93, 41.94], sinop: [42.03, 35.15], sivas: [39.75, 37.02], tekirdag: [40.98, 27.51], tokat: [40.31, 36.55],
  trabzon: [41.0, 39.72], tunceli: [39.11, 39.55], sanliurfa: [37.16, 38.79], usak: [38.68, 29.41], van: [38.49, 43.38],
  yozgat: [39.82, 34.81], zonguldak: [41.45, 31.79], aksaray: [38.37, 34.03], bayburt: [40.26, 40.23], karaman: [37.18, 33.22],
  kirikkale: [39.85, 33.51], batman: [37.88, 41.13], sirnak: [37.52, 42.46], bartin: [41.64, 32.34], ardahan: [41.11, 42.7],
  igdir: [39.92, 44.04], yalova: [40.65, 29.27], karabuk: [41.2, 32.62], kilis: [36.72, 37.12], osmaniye: [37.07, 36.25],
  duzce: [40.84, 31.16],
};

// İlçe / semt → [enlem, boylam, il]
const DISTRICTS: Record<string, [number, number, string]> = {
  // İstanbul
  adalar: [40.87, 29.09, "istanbul"], arnavutkoy: [41.18, 28.74, "istanbul"], atasehir: [40.98, 29.12, "istanbul"],
  avcilar: [40.98, 28.72, "istanbul"], bagcilar: [41.04, 28.86, "istanbul"], bahcelievler: [41.0, 28.86, "istanbul"],
  bakirkoy: [40.98, 28.87, "istanbul"], basaksehir: [41.09, 28.8, "istanbul"], bayrampasa: [41.05, 28.91, "istanbul"],
  besiktas: [41.04, 29.01, "istanbul"], beykoz: [41.13, 29.1, "istanbul"], beylikduzu: [40.98, 28.64, "istanbul"],
  beyoglu: [41.03, 28.98, "istanbul"], buyukcekmece: [41.02, 28.59, "istanbul"], catalca: [41.14, 28.46, "istanbul"],
  cekmekoy: [41.04, 29.18, "istanbul"], esenler: [41.04, 28.88, "istanbul"], esenyurt: [41.03, 28.67, "istanbul"],
  eyupsultan: [41.05, 28.93, "istanbul"], eyup: [41.05, 28.93, "istanbul"], fatih: [41.02, 28.94, "istanbul"],
  gaziosmanpasa: [41.07, 28.91, "istanbul"], gungoren: [41.02, 28.87, "istanbul"], kadikoy: [40.99, 29.03, "istanbul"],
  kagithane: [41.08, 28.97, "istanbul"], kartal: [40.9, 29.19, "istanbul"], kucukcekmece: [41.0, 28.78, "istanbul"],
  maltepe: [40.94, 29.13, "istanbul"], pendik: [40.88, 29.26, "istanbul"], sancaktepe: [41.0, 29.23, "istanbul"],
  sariyer: [41.17, 29.05, "istanbul"], silivri: [41.07, 28.25, "istanbul"], sultanbeyli: [40.96, 29.27, "istanbul"],
  sultangazi: [41.11, 28.87, "istanbul"], sile: [41.18, 29.61, "istanbul"], sisli: [41.06, 28.99, "istanbul"],
  tuzla: [40.82, 29.3, "istanbul"], umraniye: [41.02, 29.12, "istanbul"], uskudar: [41.02, 29.02, "istanbul"],
  zeytinburnu: [40.99, 28.9, "istanbul"], levent: [41.08, 29.01, "istanbul"], maslak: [41.11, 29.02, "istanbul"],
  yesilkoy: [40.96, 28.82, "istanbul"], moda: [40.98, 29.03, "istanbul"], taksim: [41.04, 28.99, "istanbul"],
  mecidiyekoy: [41.07, 28.99, "istanbul"],
  // Ankara
  cankaya: [39.9, 32.86, "ankara"], kecioren: [39.98, 32.86, "ankara"], yenimahalle: [39.97, 32.81, "ankara"],
  mamak: [39.92, 32.92, "ankara"], etimesgut: [39.95, 32.67, "ankara"], sincan: [39.97, 32.58, "ankara"],
  altindag: [39.95, 32.88, "ankara"], pursaklar: [40.04, 32.9, "ankara"], golbasi: [39.79, 32.81, "ankara"],
  polatli: [39.58, 32.15, "ankara"], kizilay: [39.92, 32.85, "ankara"],
  // İzmir
  konak: [38.42, 27.13, "izmir"], karsiyaka: [38.46, 27.11, "izmir"], bornova: [38.47, 27.22, "izmir"],
  buca: [38.39, 27.17, "izmir"], bayrakli: [38.46, 27.16, "izmir"], cigli: [38.49, 27.07, "izmir"],
  gaziemir: [38.32, 27.13, "izmir"], balcova: [38.39, 27.05, "izmir"], narlidere: [38.39, 27.0, "izmir"],
  karabaglar: [38.37, 27.12, "izmir"], alsancak: [38.44, 27.14, "izmir"], torbali: [38.16, 27.36, "izmir"],
  menemen: [38.61, 27.07, "izmir"], urla: [38.32, 26.76, "izmir"], cesme: [38.32, 26.3, "izmir"],
  // Bursa
  osmangazi: [40.2, 29.05, "bursa"], nilufer: [40.21, 28.98, "bursa"], yildirim: [40.19, 29.1, "bursa"],
  inegol: [40.08, 29.51, "bursa"], gemlik: [40.43, 29.15, "bursa"], mudanya: [40.38, 28.88, "bursa"],
  gursu: [40.22, 29.19, "bursa"], kestel: [40.2, 29.21, "bursa"],
  // Antalya
  muratpasa: [36.88, 30.72, "antalya"], konyaalti: [36.87, 30.63, "antalya"], kepez: [36.94, 30.71, "antalya"],
  alanya: [36.54, 32.0, "antalya"], manavgat: [36.79, 31.44, "antalya"],
  // Kocaeli
  izmit: [40.77, 29.92, "kocaeli"], gebze: [40.8, 29.43, "kocaeli"], darica: [40.77, 29.37, "kocaeli"],
};

// "Kadıköy" → "kadikoy"
export function normalizePlace(value: string): string {
  return value
    .toLocaleLowerCase("tr-TR")
    .replace(/ç/g, "c")
    .replace(/ğ/g, "g")
    .replace(/[ıi̇]/g, "i")
    .replace(/ö/g, "o")
    .replace(/ş/g, "s")
    .replace(/ü/g, "u")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

// Serbest metin konumu ("Kadıköy, İstanbul", "İnegöl / Bursa", "Ankara") koordinata çevirir.
export function geocodePlace(text: string | null | undefined): GeoPoint | null {
  if (!text?.trim()) return null;
  const tokens = text
    .split(/[,/|-]/)
    .map(normalizePlace)
    .filter(Boolean);
  const words = tokens.flatMap((t) => [t, ...t.split(" ")]);
  const province = words.find((w) => PROVINCES[w]);
  // İlçe: ilin de yazıldığı eşleşme önceliklidir (aynı adlı ilçeler için).
  const districtKey =
    words.find((w) => DISTRICTS[w] && (!province || DISTRICTS[w][2] === province)) ?? words.find((w) => DISTRICTS[w]);
  if (districtKey) {
    const [lat, lng] = DISTRICTS[districtKey];
    return { lat, lng, precision: "district" };
  }
  if (province) {
    const [lat, lng] = PROVINCES[province];
    return { lat, lng, precision: "province" };
  }
  return null;
}

// 81 ilin görünen adları (PROVINCES anahtarlarıyla aynı sıra/anahtar).
export const PROVINCE_NAMES: Record<string, string> = {
  adana: "Adana", adiyaman: "Adıyaman", afyonkarahisar: "Afyonkarahisar", agri: "Ağrı", amasya: "Amasya", ankara: "Ankara",
  antalya: "Antalya", artvin: "Artvin", aydin: "Aydın", balikesir: "Balıkesir", bilecik: "Bilecik", bingol: "Bingöl",
  bitlis: "Bitlis", bolu: "Bolu", burdur: "Burdur", bursa: "Bursa", canakkale: "Çanakkale", cankiri: "Çankırı", corum: "Çorum",
  denizli: "Denizli", diyarbakir: "Diyarbakır", edirne: "Edirne", elazig: "Elazığ", erzincan: "Erzincan", erzurum: "Erzurum",
  eskisehir: "Eskişehir", gaziantep: "Gaziantep", giresun: "Giresun", gumushane: "Gümüşhane", hakkari: "Hakkari", hatay: "Hatay",
  isparta: "Isparta", mersin: "Mersin", istanbul: "İstanbul", izmir: "İzmir", kars: "Kars", kastamonu: "Kastamonu",
  kayseri: "Kayseri", kirklareli: "Kırklareli", kirsehir: "Kırşehir", kocaeli: "Kocaeli", konya: "Konya", kutahya: "Kütahya",
  malatya: "Malatya", manisa: "Manisa", kahramanmaras: "Kahramanmaraş", mardin: "Mardin", mugla: "Muğla", mus: "Muş",
  nevsehir: "Nevşehir", nigde: "Niğde", ordu: "Ordu", rize: "Rize", sakarya: "Sakarya", samsun: "Samsun", siirt: "Siirt",
  sinop: "Sinop", sivas: "Sivas", tekirdag: "Tekirdağ", tokat: "Tokat", trabzon: "Trabzon", tunceli: "Tunceli",
  sanliurfa: "Şanlıurfa", usak: "Uşak", van: "Van", yozgat: "Yozgat", zonguldak: "Zonguldak", aksaray: "Aksaray",
  bayburt: "Bayburt", karaman: "Karaman", kirikkale: "Kırıkkale", batman: "Batman", sirnak: "Şırnak", bartin: "Bartın",
  ardahan: "Ardahan", igdir: "Iğdır", yalova: "Yalova", karabuk: "Karabük", kilis: "Kilis", osmaniye: "Osmaniye", duzce: "Düzce",
};

// Serbest metin konumun ili (anahtar, ör. "istanbul"): il adı yazılmamışsa bilinen ilçeden çıkarılır.
export function provinceOf(text: string | null | undefined): string | null {
  if (!text?.trim()) return null;
  const words = text
    .split(/[,/|-]/)
    .map(normalizePlace)
    .filter(Boolean)
    .flatMap((t) => [t, ...t.split(" ")]);
  const province = words.find((w) => PROVINCES[w]);
  if (province) return province;
  const district = words.find((w) => DISTRICTS[w]);
  return district ? DISTRICTS[district][2] : null;
}

// Kuş uçuşu mesafe (km), haversine.
export function distanceKm(a: Coords, b: Coords): number {
  const R = 6371;
  const toRad = (d: number) => (d * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

// İlanın konumu: kayıtlı koordinat (işletmeden) yoksa konum metni.
export function jobPoint(job: { latitude: number | null; longitude: number | null; location: string }): GeoPoint | null {
  if (job.latitude !== null && job.longitude !== null) return { lat: job.latitude, lng: job.longitude, precision: "exact" };
  return geocodePlace(job.location);
}

// Bilinmiyorsa null. İki uç da yalnızca il düzeyindeyse mesafe anlamsızdır (şehir içi) ve null döner.
export function jobDistance(from: GeoPoint | null, job: { latitude: number | null; longitude: number | null; location: string }): number | null {
  if (!from) return null;
  const to = jobPoint(job);
  if (!to) return null;
  if (from.precision === "province" && to.precision === "province") {
    const d = distanceKm(from, to);
    return d < 1 ? null : d;
  }
  return distanceKm(from, to);
}

// "800 m", "3,2 km", "45 km"
export function formatDistance(km: number): string {
  if (km < 1) return `${Math.max(100, Math.round((km * 1000) / 100) * 100)} m`;
  if (km < 10) return `${km.toLocaleString("tr-TR", { maximumFractionDigits: 1 })} km`;
  return `${Math.round(km)} km`;
}

// Cihaz konumu (yalnızca kullanıcı isteyince; saklanmaz).
export function requestDeviceLocation(): Promise<GeoPoint> {
  return new Promise((resolve, reject) => {
    if (typeof navigator === "undefined" || !navigator.geolocation) {
      reject(new Error("Tarayıcın konum özelliğini desteklemiyor"));
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => resolve({ lat: pos.coords.latitude, lng: pos.coords.longitude, precision: "device" }),
      (err) => reject(new Error(err.code === err.PERMISSION_DENIED ? "Konum izni verilmedi" : "Konum alınamadı")),
      { enableHighAccuracy: false, timeout: 10_000, maximumAge: 5 * 60_000 },
    );
  });
}
