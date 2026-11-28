import type React from "react";
import { useEffect, useRef, useState } from "react";
import {
  CalendarClock,
  ChevronDown,
  SlidersHorizontal,
  CircleDashed,
  Loader2,
  LocateFixed,
  TrendingUp,
  Search,
  Bell,
  Clock,
  ChevronRight,
  X,
  List,
  Map,
    Radar,
  Trophy,
  ShieldAlert,
} from "lucide-react";
import { COLORS } from "@/lib/theme";
import { parsePay } from "@/lib/utils";
import { isJobExpired } from "@/lib/services/jobs";
import { PROVINCE_NAMES, jobDistance, provinceOf } from "@/lib/geo";
import type { GeoPoint } from "@/lib/geo";
import type { Job, SearchEntry, UserProfile } from "@/types";

// Ana ekranda kullanıcının konumuna göre hesaplanan mesafeyle ilan (bilinmiyorsa -1).
type FeedJob = Job & { distanceKm: number; distanceComputed: boolean };
import { CATEGORIES } from "@/data/categories";
import { formatRating } from "@/lib/services/reviews";
import { shortName } from "@/lib/services/leaderboard";
import { BottomNav } from "@/components/ui/BottomNav";
import { StatusBar } from "@/components/ui/StatusBar";
import { JobCard } from "@/components/worker/JobCard";
import { JobListSkeleton } from "@/components/worker/JobCardSkeleton";
import { LeaderboardModal, useTopWorkers } from "@/components/worker/LeaderboardModal";
import { MapView } from "@/components/worker/MapView";
import { RadarView } from "@/components/worker/RadarView";
import { SearchRefineBar } from "@/components/worker/SearchRefineBar";
import { SORT_OPTIONS } from "@/components/worker/SearchRefineBar";
import type { SearchSort } from "@/components/worker/SearchRefineBar";

// Kaydırmaya duyarlı üst blok: bu kadar aşağı inilince daralır, en tepeye (≤ TOP_PX) dönünce geri gelir.
const COLLAPSE_AFTER_PX = 48;
const TOP_PX = 8;
const SMOOTH_EASE = "cubic-bezier(0.22, 1, 0.36, 1)";

/**
 * Ölçülen gerçek piksel yüksekliğiyle yumuşak daralma/açılma.
 * - İçerik yüksekliği ResizeObserver ile izlenir; max-height her zaman px'tir (none ↔ 0 geçişi animasyon yapmaz).
 * - Geçiş yalnızca aç/kapa anında açıktır; içerik kendi içinde büyüyünce (ör. filtre paneli) gecikmeden izler.
 * - `inert`/`aria-hidden` yalnızca kapanış animasyonu bittikten sonra uygulanır; o ana kadar pointer-events kapalıdır.
 */
function useSmoothCollapse(open: boolean, durationMs: number, offsetY: number) {
  // Callback ref (state): ölçülen düğüm render'da ref nesnesi okumadan hook'a bağlanır.
  const [node, setNode] = useState<HTMLDivElement | null>(null);
  const [height, setHeight] = useState<number | null>(null);
  const [animating, setAnimating] = useState(false);
  const [fullyClosed, setFullyClosed] = useState(!open);
  const [prevOpen, setPrevOpen] = useState(open);
  // Aç/kapa değiştiği render'da geçişi hemen etkinleştir (effect'e bırakılırsa ilk kare geçişsiz zıplar).
  if (prevOpen !== open) {
    setPrevOpen(open);
    setAnimating(true);
    if (open) setFullyClosed(false);
  }

  useEffect(() => {
    if (!node || typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(() => setHeight(node.offsetHeight));
    ro.observe(node);
    return () => ro.disconnect();
  }, [node]);

  useEffect(() => {
    if (!animating) return;
    const t = setTimeout(() => {
      setAnimating(false);
      if (!open) setFullyClosed(true);
    }, durationMs + 40);
    return () => clearTimeout(t);
  }, [animating, open, durationMs]);

  const style: React.CSSProperties = {
    overflow: "hidden",
    maxHeight: open ? (height ?? "none") : 0,
    opacity: open ? 1 : 0,
    transform: open ? "translateY(0)" : `translateY(${offsetY}px)`,
    pointerEvents: open ? undefined : "none",
    transition: animating
      ? `max-height ${durationMs}ms ${SMOOTH_EASE}, opacity ${durationMs}ms ${SMOOTH_EASE}, transform ${durationMs}ms ${SMOOTH_EASE}`
      : "none",
    willChange: animating ? "max-height, opacity, transform" : undefined,
  };
  return { attach: setNode, height: height ?? 0, style, hidden: fullyClosed };
}

type QuickFilter = "near" | "highPay" | "thisWeek" | "notApplied";
const NEAR_KM = 10;

interface FeedFilters {
  category: string;
  minPay: number;
  workTypes: string[];
  city: string | null;
  sort: SearchSort;
  quick: Set<QuickFilter>;
}
const DEFAULT_FILTERS: FeedFilters = { category: "all", minPay: 0, workTypes: [], city: null, sort: "recommended", quick: new Set() };
const HIGH_PAY = 1200;
const QUICK_FILTERS: { key: QuickFilter; label: string; icon: React.ElementType }[] = [
  { key: "near", label: `Yakınımdaki (≤${NEAR_KM} km)`, icon: LocateFixed },
  { key: "highPay", label: "Yüksek Ücret (1.200 ₺+)", icon: TrendingUp },
  { key: "thisWeek", label: "Bu Hafta", icon: CalendarClock },
  { key: "notApplied", label: "Başvurmadıklarım", icon: CircleDashed },
];

export function WorkerHomeScreen({
  user,
  jobs,
  loading = false,
  unreadCount,
  messageCount = 0,
  onOpenJob,
  onNavigate,
  favorites,
  onToggleFavorite,
  onQuickApply,
  searchHistory,
  onAddSearchHistory,
  onRemoveSearch,
  onClearSearches,
  onOpenModerator,
  // 0015: mesafe için referans nokta (cihaz konumu veya profil konumu) ve başvurulan ilanlar.
  userPoint = null,
  usingDeviceLocation = false,
  locating = false,
  onRequestLocation,
  appliedJobIds = new Set<number>(),
}: {
  user: Pick<UserProfile, "name" | "role">;
  jobs: Job[];
  loading?: boolean;
  unreadCount: number;
  messageCount?: number;
  onOpenJob: (job: Job) => void;
  onNavigate: (key: string) => void;
  favorites: Record<number, boolean>;
  onToggleFavorite: (jobId: number) => void;
  onQuickApply?: (job: Job) => void;
  searchHistory: SearchEntry[];
  onAddSearchHistory: (query: string) => void;
  onRemoveSearch: (entry: SearchEntry) => void;
  onClearSearches: () => void;
  onOpenModerator: () => void;
  userPoint?: GeoPoint | null;
  usingDeviceLocation?: boolean;
  locating?: boolean;
  onRequestLocation?: () => void;
  appliedJobIds?: Set<number>;
}) {
  const [viewMode, setViewMode] = useState("list");
  const [showLeaderboard, setShowLeaderboard] = useState(false);
  // Gerçek puanlardan liderlik (0014); yeterli değerlendirme yoksa şerit gösterilmez.
  const { workers: topWorkers, loading: topLoading } = useTopWorkers(10);
  // Tek filtre/sıralama durumu: kategori çipleri, hızlı çipler ve SearchRefineBar aynı state'i okur/yazar.
  const [filters, setFilters] = useState<FeedFilters>(DEFAULT_FILTERS);
  const { category: activeCategory, minPay, workTypes, city, sort, quick } = filters;
  const patchFilters = (patch: Partial<FeedFilters>) => setFilters((prev) => ({ ...prev, ...patch }));
  const [searchQuery, setSearchQuery] = useState("");
  const [searchFocused, setSearchFocused] = useState(false);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const lastCommitted = useRef("");
  const point = userPoint as GeoPoint | null;

  // Kaydırmaya duyarlı daralma: yalnızca boolean değiştiğinde render olur; scroll olayları rAF ile kısılır.
  const [headerCollapsed, setHeaderCollapsed] = useState(false);
  const listRef = useRef<HTMLDivElement>(null);
  const { attach: attachHeader, style: headerStyle, hidden: headerHidden, height: headerHeight } = useSmoothCollapse(!headerCollapsed, 500, -16);
  const lastScrollTop = useRef(0);
  const scrollRaf = useRef(0);
  useEffect(() => () => cancelAnimationFrame(scrollRaf.current), []);
  const handleListScroll = () => {
    if (scrollRaf.current) return;
    scrollRaf.current = requestAnimationFrame(() => {
      scrollRaf.current = 0;
      const el = listRef.current;
      if (!el) return;
      const top = el.scrollTop;
      const delta = top - lastScrollTop.current;
      lastScrollTop.current = top;
      if (top <= TOP_PX) {
        setHeaderCollapsed(false);
        return;
      }
      if (delta <= 0 || top <= COLLAPSE_AFTER_PX || searchFocused) return;
      // Liste, başlık gizlenince bile kaydırılabilir kalacak kadar uzun değilse daraltma
      // (aksi halde scrollTop 0'a sıkışıp başlık sürekli açılıp kapanırdı).
      if (el.scrollHeight - el.clientHeight > headerHeight + COLLAPSE_AFTER_PX) setHeaderCollapsed(true);
    });
  };
  const expandHeader = () => {
    setHeaderCollapsed(false);
    listRef.current?.scrollTo({ top: 0, behavior: "smooth" });
  };

  const isAdmin = user.role === "admin";

  const setActiveCategory = (category: string) => patchFilters({ category });
  const toggleQuick = (key: QuickFilter) => {
    if (key === "near" && !quick.has("near") && !usingDeviceLocation) onRequestLocation?.();
    setFilters((prev) => {
      const next = new Set(prev.quick);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return { ...prev, quick: next };
    });
  };
  const toggleWorkType = (wt: string) =>
    setFilters((prev) => ({ ...prev, workTypes: prev.workTypes.includes(wt) ? prev.workTypes.filter((x) => x !== wt) : [...prev.workTypes, wt] }));
  const changeSort = (next: SearchSort) => {
    if (next === "nearest" && !usingDeviceLocation && !point) onRequestLocation?.();
    patchFilters({ sort: next });
  };
  // Aktif filtre sayısı (sıralama ve hızlı çipler dahil); "Filtreleri Sıfırla" hepsini temizler.
  const activeFilterCount =
    (city ? 1 : 0) +
    (activeCategory !== "all" ? 1 : 0) +
    (minPay > 0 ? 1 : 0) +
    (workTypes.length > 0 ? 1 : 0) +
    (sort !== "recommended" ? 1 : 0) +
    quick.size;
  const resetAllFilters = () => setFilters(DEFAULT_FILTERS);
  // Arama kutusunu temizlemek yalnızca arama terimini sıfırlar; filtre/sıralama kalıcıdır.
  const clearSearch = () => {
    setSearchQuery("");
    lastCommitted.current = "";
  };

  // Gerçek mesafe (0015): kullanıcı noktasından ilana; bilinmiyorsa -1. Çalışma tarihi geçmiş ilanlar gösterilmez.
  // Ekran açıldığı an referans alınır (render sırasında Date.now çağrılmaz).
  const [now] = useState(() => Date.now());
  const weekAhead = now + 7 * 24 * 3600_000;
  const visibleJobs: FeedJob[] = (jobs as Job[])
    .filter((j) => !isJobExpired(j, now))
    .map((j) => {
      const d = jobDistance(point, j);
      return { ...j, distanceKm: d ?? -1, distanceComputed: d !== null };
    });

  // Şehir filtresi seçenekleri: mevcut ilanlardaki iller (81 il adlarıyla).
  const cityCounts: Record<string, number> = {};
  const jobProvince: Record<number, string | null> = {};
  for (const j of visibleJobs) {
    const prov = provinceOf(j.location);
    jobProvince[j.id] = prov;
    if (prov) cityCounts[prov] = (cityCounts[prov] ?? 0) + 1;
  }
  const cityOptions = Object.entries(cityCounts)
    .map(([key, count]) => ({ key, label: PROVINCE_NAMES[key] ?? key, count }))
    .sort((a, b) => a.label.localeCompare(b.label, "tr-TR"));

  const filteredJobs = visibleJobs.filter((j) => {
    if (city && jobProvince[j.id] !== city) return false;
    if (activeCategory !== "all" && j.category !== activeCategory) return false;
    if (parsePay(j.pay) < minPay) return false;
    if (workTypes.length > 0 && !workTypes.includes(j.workType)) return false;
    if (quick.has("near") && (j.distanceKm < 0 || j.distanceKm > NEAR_KM)) return false;
    if (quick.has("highPay") && parsePay(j.pay) < HIGH_PAY) return false;
    if (quick.has("thisWeek") && !(j.startsAt && Date.parse(j.startsAt) <= weekAhead)) return false;
    if (quick.has("notApplied") && appliedJobIds.has(j.id)) return false;
    if (searchQuery.trim()) {
      const q = searchQuery.trim().toLocaleLowerCase("tr-TR");
      const haystack = `${j.title} ${j.company} ${j.category} ${j.location}`.toLocaleLowerCase("tr-TR");
      if (!haystack.includes(q)) return false;
    }
    return true;
  });
  // Mesafesi bilinmeyenler (-1) her zaman sonda.
  const byDistance = (a: FeedJob, b: FeedJob) => (a.distanceKm < 0 ? Infinity : a.distanceKm) - (b.distanceKm < 0 ? Infinity : b.distanceKm);
  // İşveren puanı (reviews tetikleyicisiyle ilana yansır); değerlendirmesi olmayanlar sonda.
  const ratingOf = (j: Job) => (j.reviews > 0 ? j.rating : -1);
  // "Önerilen / En Yeni": ilanlar zaten en yeni önce gelir (sıralama kararlıdır).
  if (sort === "nearest") filteredJobs.sort(byDistance);
  else if (sort === "rating") filteredJobs.sort((a, b) => ratingOf(b) - ratingOf(a) || b.reviews - a.reviews);
  else if (sort === "payDesc") filteredJobs.sort((a, b) => parsePay(b.pay) - parsePay(a.pay));
  else if (sort === "payAsc") filteredJobs.sort((a, b) => parsePay(a.pay) - parsePay(b.pay));
  // Yakınımdaki seçiliyse en yakın önce.
  else if (quick.has("near")) filteredJobs.sort(byDistance);
  const headingText = quick.has("near")
    ? "Yakınımdaki İşler"
    : activeCategory === "all"
      ? "Tüm İlanlar"
      : `${activeCategory} İlanları`;
  const recent = (searchHistory as SearchEntry[]) ?? [];
  // Aynı aramanın (Enter + ardından blur) iki kez kaydedilmesini önler.
  const commitSearch = (q: string) => {
    const t = q.trim();
    if (!t || t === lastCommitted.current) return;
    lastCommitted.current = t;
    onAddSearchHistory(t);
  };
  const firstName = (user.name || "").split(" ")[0];
  // Başlık gizliyken aktif arama/filtreyi unutturmayan tek satırlık özet.
  const trimmedQuery = searchQuery.trim();
  const showCompactSummary = headerCollapsed && (!!trimmedQuery || activeFilterCount > 0);
  const { attach: attachSummary, style: summaryStyle, hidden: summaryHidden } = useSmoothCollapse(showCompactSummary, 420, -6);
  const summaryParts = [
    trimmedQuery ? `“${trimmedQuery}”` : null,
    sort !== "recommended" ? (SORT_OPTIONS.find((o) => o.key === sort)?.short ?? null) : null,
    activeFilterCount - (sort !== "recommended" ? 1 : 0) > 0 ? `${activeFilterCount - (sort !== "recommended" ? 1 : 0)} filtre` : null,
    `${filteredJobs.length} ilan`,
  ].filter(Boolean);

  return (
    <div className="w-full h-full flex flex-col relative" style={{ background: COLORS.bg }}>
      <StatusBar />
      <div className="flex-1 min-h-0 flex flex-col [@media(max-height:640px)]:overflow-y-auto [@media(max-height:640px)]:[&>*]:shrink-0">
      {/* Daralabilir üst blok: ölçülen px yükseklik → 0, opacity 1 → 0 ve -16px kayma birlikte 500ms süzülür. */}
      <div
        className="motion-reduce:transition-none!"
        style={headerStyle}
        aria-hidden={headerHidden || undefined}
        inert={headerHidden}
      >
      <div ref={attachHeader} className="flow-root">
      <div className="px-6 pt-3 flex items-center justify-between">
        <div>
          <div className="flex items-center gap-1.5">
            <span style={{ fontFamily: "Poppins", fontWeight: 700, fontSize: 18, color: COLORS.secondary }}>Merhaba {firstName} 👋</span>
            {isAdmin && (
              <span className="px-2 py-0.5 rounded-full" style={{ background: "rgba(239,68,68,0.12)", color: "#EF4444", fontFamily: "Poppins", fontWeight: 700, fontSize: 9 }}>
                YÖNETİCİ
              </span>
            )}
          </div>
          <div style={{ fontFamily: "Poppins", fontWeight: 400, fontSize: 12, color: COLORS.muted }}>Bugün nasıl bir iş arıyorsun?</div>
        </div>
        <div className="flex items-center gap-2">
          {isAdmin && (
            <button
              onClick={onOpenModerator}
              title="Yönetici Paneli"
              className="w-9 h-9 rounded-full flex items-center justify-center cursor-pointer border"
              style={{ background: "rgba(239,68,68,0.1)", borderColor: "#FCA5A5" }}
            >
              <ShieldAlert size={16} color="#EF4444" />
            </button>
          )}
          <button
            onClick={() => onNavigate("alerts")}
            className="w-9 h-9 rounded-full flex items-center justify-center cursor-pointer border relative"
            style={{ background: COLORS.white, borderColor: COLORS.border }}
          >
            <Bell size={16} color={COLORS.secondary} />
            {unreadCount > 0 && (
              <span
                className="absolute -top-1 -right-1 min-w-[16px] h-[16px] px-1 rounded-full flex items-center justify-center"
                style={{ background: "#EF4444", color: "#FFFFFF", fontFamily: "Poppins", fontWeight: 700, fontSize: 9 }}
              >
                {unreadCount > 9 ? "9+" : unreadCount}
              </span>
            )}
          </button>
        </div>
      </div>

      <div className="px-6 mt-3.5">
        <div className="flex items-center gap-2 rounded-xl px-4 py-2.5 border" style={{ background: COLORS.white, borderColor: COLORS.border }}>
          <Search size={16} color={COLORS.textLight} />
          <input
            value={searchQuery}
            ref={searchInputRef}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              if (!e.target.value.trim()) clearSearch();
            }}
            onFocus={() => setSearchFocused(true)}
            onBlur={() => {
              setSearchFocused(false);
              commitSearch(searchQuery);
            }}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.nativeEvent.isComposing) {
                commitSearch(searchQuery);
                (e.target as HTMLInputElement).blur();
              }
            }}
            enterKeyHint="search"
            aria-label="İlan ara"
            placeholder="İş, şirket veya şehir ara..."
            className="flex-1 outline-none bg-transparent min-w-0"
            style={{ fontFamily: "Poppins", fontSize: 13, color: COLORS.secondary, border: "none" }}
          />
          {searchQuery && (
            <button onClick={clearSearch} aria-label="Aramayı temizle" className="flex-shrink-0 cursor-pointer">
              <X size={14} color={COLORS.textLight} />
            </button>
          )}
        </div>
      </div>

      {/* Son Aramalar (Instagram tarzı): tek dokunuşla aramaya dön, tekil sil, hepsini sil. */}
      {searchFocused && !searchQuery && recent.length > 0 && (
        <div
          className="mx-6 mt-2 rounded-2xl border overflow-hidden"
          style={{ background: COLORS.white, borderColor: COLORS.border, boxShadow: "0 4px 12px rgba(0,0,0,0.06)" }}
          // Panel içindeki dokunuşlar arama kutusunun odağını kaybettirmesin.
          onMouseDown={(e) => e.preventDefault()}
        >
          <div className="flex items-center justify-between px-3.5 pt-2.5 pb-1.5">
            <span style={{ fontFamily: "Poppins", fontWeight: 600, fontSize: 12, color: COLORS.secondary }}>Son Aramalar</span>
            <button onClick={() => onClearSearches?.()} className="cursor-pointer" style={{ fontFamily: "Poppins", fontWeight: 600, fontSize: 11, color: COLORS.primary }}>
              Son aramaları sil
            </button>
          </div>
          <ul className="max-h-56 overflow-y-auto">
            {recent.map((entry) => (
              <li key={`${entry.id}:${entry.query}`} className="flex items-center gap-2.5 px-3.5 py-2" style={{ borderTop: `1px solid ${COLORS.border}` }}>
                <Clock size={14} color={COLORS.textLight} className="flex-shrink-0" />
                <button
                  onClick={() => {
                    setSearchQuery(entry.query);
                    commitSearch(entry.query);
                    searchInputRef.current?.blur();
                  }}
                  className="flex-1 min-w-0 text-left truncate cursor-pointer"
                  style={{ fontFamily: "Poppins", fontSize: 13, color: COLORS.secondary }}
                >
                  {entry.query}
                </button>
                <button
                  onClick={() => onRemoveSearch?.(entry)}
                  aria-label={`"${entry.query}" aramasını sil`}
                  className="w-6 h-6 rounded-full flex items-center justify-center flex-shrink-0 cursor-pointer"
                  style={{ background: COLORS.bg }}
                >
                  <X size={12} color={COLORS.muted} />
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Kalıcı Sıralama & Filtre çubuğu: arama yapılsa da yapılmasa da görünür. */}
      <SearchRefineBar
        query={searchQuery.trim()}
        resultCount={filteredJobs.length}
        sort={sort}
        onSortChange={changeSort}
        city={city}
        onCityChange={(c) => patchFilters({ city: c })}
        cityOptions={cityOptions}
        category={activeCategory}
        onCategoryChange={setActiveCategory}
        minPay={minPay}
        onMinPayChange={(v) => patchFilters({ minPay: v })}
        workTypes={workTypes}
        onToggleWorkType={toggleWorkType}
        activeCount={activeFilterCount}
        onReset={resetAllFilters}
        locationMissing={!point}
        locating={locating}
      />

      {/* Hızlı filtreler */}
      <div className="mt-2.5 overflow-x-auto no-scrollbar">
        <div className="flex gap-1.5" style={{ width: "max-content", paddingLeft: 24, paddingRight: 24 }}>
          {QUICK_FILTERS.map((f) => {
            const active = quick.has(f.key);
            const Icon = f.icon;
            return (
              <button
                key={f.key}
                onClick={() => toggleQuick(f.key)}
                aria-pressed={active}
                className="px-3 py-1.5 rounded-full flex items-center gap-1.5 cursor-pointer border"
                style={{
                  background: active ? COLORS.primary : COLORS.white,
                  borderColor: active ? COLORS.primary : COLORS.border,
                  color: active ? "#FFFFFF" : COLORS.secondary,
                  fontFamily: "Poppins",
                  fontWeight: 600,
                  fontSize: 11,
                }}
              >
                {f.key === "near" && locating ? <Loader2 size={12} className="motion-safe:animate-spin" /> : <Icon size={12} />}
                {f.label}
              </button>
            );
          })}
        </div>
      </div>
      {quick.has("near") && !point && !locating && (
        <div className="px-6 mt-1.5" style={{ fontFamily: "Poppins", fontSize: 11, color: COLORS.muted, lineHeight: 1.5 }}>
          Mesafe için konum gerekli: konum iznini ver ya da profilinde konumunu (ör. Kadıköy, İstanbul) yaz.
        </div>
      )}

      {/* Kategoriler */}
      <div className="mt-3.5 overflow-x-auto no-scrollbar">
        <div className="flex gap-3.5" style={{ width: "max-content", paddingLeft: 24, paddingRight: 24 }}>
          {CATEGORIES.map((cat) => {
            const Icon = cat.icon;
            const isActive = activeCategory === cat.key;
            return (
              <button
                key={cat.key}
                onClick={() => setActiveCategory(cat.key)}
                className="flex flex-col items-center gap-1 flex-shrink-0 cursor-pointer"
                style={{ width: 54 }}
              >
                <div className="w-12 h-12 rounded-full flex items-center justify-center" style={{ background: isActive ? COLORS.primary : cat.tint }}>
                  <Icon size={20} color={isActive ? "#FFFFFF" : cat.color} strokeWidth={1.8} />
                </div>
                <span style={{ fontFamily: "Poppins", fontSize: 10, fontWeight: isActive ? 600 : 500, color: isActive ? COLORS.primary : COLORS.muted }}>
                  {cat.label}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* EN YÜKSEK PUANLI ÇALIŞANLAR — İnce Modern Hap Bar (yalnızca gerçek veri varsa) */}
      {topWorkers.length > 0 && (
      <div className="px-6 mt-3">
        <button
          onClick={() => setShowLeaderboard(true)}
          className="w-full py-2 px-3 rounded-xl border flex items-center justify-between cursor-pointer transition"
          style={{
            background: COLORS.white,
            borderColor: COLORS.border,
            boxShadow: "0 1px 2px rgba(0,0,0,0.03)",
          }}
        >
          <div className="flex items-center gap-2 min-w-0">
            <div
              className="w-6 h-6 rounded-lg flex items-center justify-center flex-shrink-0"
              style={{ background: "rgba(249,115,22,0.14)" }}
            >
              <Trophy size={13} color={COLORS.accent} />
            </div>
            <span style={{ fontFamily: "Poppins", fontWeight: 600, fontSize: 11, color: COLORS.secondary, flexShrink: 0 }}>
              En İyi Çalışanlar
            </span>
            <span className="truncate" style={{ fontFamily: "Poppins", fontSize: 11, color: COLORS.muted }}>
              • 👑 {shortName(topWorkers[0].name)} ({formatRating(topWorkers[0].avgRating)})
              {topWorkers[1] ? ` · 🥈 ${shortName(topWorkers[1].name)}` : ""}
            </span>
          </div>
          <div className="flex items-center gap-0.5 flex-shrink-0 ml-2" style={{ color: COLORS.primary }}>
            <span style={{ fontFamily: "Poppins", fontWeight: 600, fontSize: 10 }}>Gör</span>
            <ChevronRight size={13} />
          </div>
        </button>
      </div>
      )}
      </div>
      </div>

      {/* Kompakt durum satırı: başlık gizliyken aktif arama/filtre varsa görünür, dokununca üst blok geri açılır. */}
      <div
        className="motion-reduce:transition-none!"
        style={summaryStyle}
        aria-hidden={summaryHidden || undefined}
        inert={summaryHidden}
      >
        <div ref={attachSummary} className="flow-root">
          <div className="px-6 pt-3">
            <button
              type="button"
              onClick={expandHeader}
              className="w-full flex items-center gap-2 rounded-full border px-3 py-1.5 cursor-pointer"
              style={{ background: COLORS.white, borderColor: COLORS.border, boxShadow: "0 1px 2px rgba(0,0,0,0.04)" }}
            >
              <SlidersHorizontal size={13} color={COLORS.primary} className="flex-shrink-0" />
              <span className="flex-1 min-w-0 truncate text-left" style={{ fontFamily: "Poppins", fontWeight: 500, fontSize: 11, color: COLORS.secondary }}>
                {summaryParts.join(" · ")}
              </span>
              <span className="flex items-center gap-0.5 flex-shrink-0" style={{ fontFamily: "Poppins", fontWeight: 600, fontSize: 10, color: COLORS.primary }}>
                Filtreler <ChevronDown size={12} />
              </span>
            </button>
          </div>
        </div>
      </div>

      <div className="px-6 mt-3.5 flex items-center justify-between">
        <div style={{ fontFamily: "Poppins", fontWeight: 600, fontSize: 13, color: COLORS.secondary }}>{headingText}</div>
        <div className="flex items-center rounded-full p-1 border" style={{ background: COLORS.white, borderColor: COLORS.border }}>
          <button
            onClick={() => setViewMode("list")}
            className="rounded-full flex items-center justify-center cursor-pointer"
            style={{ width: 26, height: 26, background: viewMode === "list" ? COLORS.primary : "transparent" }}
          >
            <List size={13} color={viewMode === "list" ? "#FFFFFF" : COLORS.textLight} />
          </button>
          <button
            onClick={() => setViewMode("map")}
            className="rounded-full flex items-center justify-center cursor-pointer"
            style={{ width: 26, height: 26, background: viewMode === "map" ? COLORS.primary : "transparent" }}
            title="Harita Görünümü"
          >
            <Map size={13} color={viewMode === "map" ? "#FFFFFF" : COLORS.textLight} />
          </button>
          <button
            onClick={() => setViewMode("radar")}
            title="Mesafe Radarı"
            className="rounded-full flex items-center justify-center cursor-pointer"
            style={{ width: 26, height: 26, background: viewMode === "radar" ? COLORS.primary : "transparent" }}
          >
            <Radar size={13} color={viewMode === "radar" ? "#FFFFFF" : COLORS.textLight} />
          </button>
        </div>
      </div>

      <div ref={listRef} onScroll={handleListScroll} className="flex-1 overflow-y-auto px-6 mt-2.5 pb-24 [@media(max-height:640px)]:flex-none [@media(max-height:640px)]:overflow-visible">
        {loading ? (
          <JobListSkeleton />
        ) : viewMode === "map" ? (
          <MapView jobs={filteredJobs} onOpenJob={onOpenJob} />
        ) : viewMode === "radar" ? (
          <RadarView jobs={filteredJobs} onOpenJob={onOpenJob} />
        ) : filteredJobs.length === 0 ? (
          <div className="flex flex-col items-center text-center mt-8 px-4">
            <div className="w-14 h-14 rounded-full flex items-center justify-center mb-3 border" style={{ background: COLORS.white, borderColor: COLORS.border }}>
              <Search size={22} color={COLORS.textLight} />
            </div>
            <div style={{ fontFamily: "Poppins", fontWeight: 600, fontSize: 13, color: COLORS.secondary }}>Bu kriterlere uygun ilan yok</div>
            <div style={{ fontFamily: "Poppins", fontWeight: 400, fontSize: 12, color: COLORS.textLight, marginTop: 4 }}>
              Farklı bir kategori veya filtre deneyebilirsin.
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-y-3 md:gap-x-3 items-stretch">
          {filteredJobs.map((job) => (
            <JobCard
              key={job.id}
              job={job}
              applied={appliedJobIds.has(job.id)}
              isFavorite={!!favorites[job.id]}
              onToggleFavorite={onToggleFavorite}
              onOpen={() => onOpenJob(job)}
              onQuickApply={onQuickApply}
            />
          ))}
          </div>
        )}
      </div>

      </div>

      <BottomNav active="home" onNavigate={onNavigate} unreadCount={unreadCount} messageCount={messageCount} />

      {showLeaderboard && <LeaderboardModal workers={topWorkers} loading={topLoading} onClose={() => setShowLeaderboard(false)} />}
    </div>
  );
}
