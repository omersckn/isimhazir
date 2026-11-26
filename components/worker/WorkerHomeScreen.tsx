import { useState } from "react";
import {
  Search,
  Bell,
  Clock,
  ChevronRight,
  X,
  List,
  Map,
  SlidersHorizontal,
  Radar,
  Trophy,
  ShieldAlert,
} from "lucide-react";
import { COLORS } from "@/lib/theme";
import { parsePay } from "@/lib/utils";
import { CATEGORIES } from "@/data/categories";
import { TOP_WORKERS } from "@/data/leaderboard";
import { BottomNav } from "@/components/ui/BottomNav";
import { StatusBar } from "@/components/ui/StatusBar";
import { FilterModal } from "@/components/worker/FilterModal";
import { JobCard } from "@/components/worker/JobCard";
import { JobListSkeleton } from "@/components/worker/JobCardSkeleton";
import { LeaderboardModal } from "@/components/worker/LeaderboardModal";
import { MapView } from "@/components/worker/MapView";
import { RadarView } from "@/components/worker/RadarView";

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
  onOpenModerator,
}: any) {
  const [activeCategory, setActiveCategory] = useState("all");
  const [viewMode, setViewMode] = useState("list");
  const [showFilters, setShowFilters] = useState(false);
  const [showLeaderboard, setShowLeaderboard] = useState(false);
  const [minPay, setMinPay] = useState(0);
  const [workTypes, setWorkTypes] = useState<string[]>([]);
  const [maxDistance, setMaxDistance] = useState<number | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [searchFocused, setSearchFocused] = useState(false);

  const isAdmin = user.role === "admin";

  const toggleWorkType = (wt: string) => {
    setWorkTypes((prev) => (prev.includes(wt) ? prev.filter((x) => x !== wt) : [...prev, wt]));
  };
  const resetFilters = () => {
    setMinPay(0);
    setWorkTypes([]);
    setMaxDistance(null);
  };
  const filtersActive = minPay > 0 || workTypes.length > 0 || maxDistance !== null;

  const filteredJobs = jobs.filter((j: any) => {
    if (activeCategory !== "all" && j.category !== activeCategory) return false;
    if (parsePay(j.pay) < minPay) return false;
    if (workTypes.length > 0 && !workTypes.includes(j.workType)) return false;
    if (maxDistance !== null && j.distanceKm > maxDistance) return false;
    if (searchQuery.trim()) {
      const q = searchQuery.trim().toLocaleLowerCase("tr-TR");
      const haystack = `${j.title} ${j.company} ${j.category} ${j.location}`.toLocaleLowerCase("tr-TR");
      if (!haystack.includes(q)) return false;
    }
    return true;
  });
  const headingText = activeCategory === "all" ? "Yakınımdaki İşler" : `${activeCategory} İlanları`;
  const firstName = (user.name || "").split(" ")[0];

  return (
    <div className="w-full h-full flex flex-col relative" style={{ background: COLORS.bg }}>
      <StatusBar />
      <div className="flex-1 min-h-0 flex flex-col [@media(max-height:640px)]:overflow-y-auto [@media(max-height:640px)]:[&>*]:shrink-0">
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

      <div className="px-6 mt-3.5 flex items-center gap-2">
        <div className="flex-1 flex items-center gap-2 rounded-xl px-4 py-2.5 border" style={{ background: COLORS.white, borderColor: COLORS.border }}>
          <Search size={16} color={COLORS.textLight} />
          <input
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            onFocus={() => setSearchFocused(true)}
            onBlur={() => {
              setSearchFocused(false);
              if (searchQuery.trim()) onAddSearchHistory(searchQuery.trim());
            }}
            placeholder="İş, şirket veya şehir ara..."
            className="flex-1 outline-none bg-transparent min-w-0"
            style={{ fontFamily: "Poppins", fontSize: 13, color: COLORS.secondary, border: "none" }}
          />
          {searchQuery && (
            <button onClick={() => setSearchQuery("")} className="flex-shrink-0 cursor-pointer">
              <X size={14} color={COLORS.textLight} />
            </button>
          )}
        </div>
        <button
          onClick={() => setShowFilters(true)}
          className="relative w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 cursor-pointer border"
          style={{ background: COLORS.white, borderColor: COLORS.border }}
        >
          <SlidersHorizontal size={16} color={COLORS.secondary} />
          {filtersActive && <span className="absolute rounded-full" style={{ width: 8, height: 8, top: 6, right: 6, background: COLORS.accent }} />}
        </button>
      </div>

      {searchFocused && !searchQuery && searchHistory.length > 0 && (
        <div className="px-6 mt-2 flex flex-wrap gap-2">
          {searchHistory.map((h: string) => (
            <button
              key={h}
              onMouseDown={() => setSearchQuery(h)}
              className="px-3 py-1.5 rounded-full flex items-center gap-1 cursor-pointer border"
              style={{ background: COLORS.white, borderColor: COLORS.border }}
            >
              <Clock size={11} color={COLORS.textLight} />
              <span style={{ fontFamily: "Poppins", fontSize: 11, color: COLORS.muted }}>{h}</span>
            </button>
          ))}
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

      {/* HAFTANIN YILDIZLARI — İnce Modern Hap Bar */}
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
              Haftanın Yıldızları
            </span>
            <span className="truncate" style={{ fontFamily: "Poppins", fontSize: 11, color: COLORS.muted }}>
              • 👑 {TOP_WORKERS[0].shortName} ({TOP_WORKERS[0].rating}) · 🥈 {TOP_WORKERS[1].shortName}
            </span>
          </div>
          <div className="flex items-center gap-0.5 flex-shrink-0 ml-2" style={{ color: COLORS.primary }}>
            <span style={{ fontFamily: "Poppins", fontWeight: 600, fontSize: 10 }}>Gör</span>
            <ChevronRight size={13} />
          </div>
        </button>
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

      <div className="flex-1 overflow-y-auto px-6 mt-2.5 pb-24 [@media(max-height:640px)]:flex-none [@media(max-height:640px)]:overflow-visible">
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
          <div className="grid grid-cols-1 md:grid-cols-2 md:gap-x-3 items-start">
          {filteredJobs.map((job: any) => (
            <JobCard
              key={job.id}
              job={job}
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

      {showFilters && (
        <FilterModal
          minPay={minPay}
          setMinPay={setMinPay}
          workTypes={workTypes}
          toggleWorkType={toggleWorkType}
          maxDistance={maxDistance}
          setMaxDistance={setMaxDistance}
          onReset={resetFilters}
          onClose={() => setShowFilters(false)}
          resultCount={filteredJobs.length}
        />
      )}

      {showLeaderboard && <LeaderboardModal onClose={() => setShowLeaderboard(false)} />}
    </div>
  );
}
