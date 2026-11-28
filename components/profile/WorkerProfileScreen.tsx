import { useState } from "react";
import {
  MapPin,
  Star,
  BadgeCheck,
  Award,
  CheckCircle2,
  Settings,
  Globe,
  Download,
  Wallet,
  Shield,
  Sparkle,
  ShieldAlert,
  Building2,
  ChevronRight,
} from "lucide-react";
import type { BadgeView, Review, UserProfile } from "@/types";
import { COLORS } from "@/lib/theme";
import { ALL_BADGES } from "@/data/badges";
import { LANGUAGE_SKILL_NAMES } from "@/data/skills";
import { buildCvHtml, openCv } from "@/lib/cv";
import { BadgeDetailModal } from "@/components/profile/BadgeDetailModal";
import { ShowcaseEditModal } from "@/components/profile/ShowcaseEditModal";
import { Avatar } from "@/components/ui/Avatar";
import { RatingInline, ReviewList } from "@/components/reviews/ReviewList";
import { BottomNav } from "@/components/ui/BottomNav";
import { StatusBar } from "@/components/ui/StatusBar";

export function WorkerProfileScreen({
  user,
  skills,
  isNewUser,
  unreadCount,
  messageCount = 0,
  onPickAvatar,
  onNavigate,
  onOpenSettings,
  onOpenWallet,
  completedJobsCount,
  showcasedBadgeIds,
  onUpdateShowcase,
  onOpenModerator,
  onSwitchToEmployer,
  reviews = [],
  reviewsLoading = false,
  reviewsError = null,
}: {
  user: UserProfile;
  skills: string[];
  isNewUser: boolean;
  unreadCount: number;
  messageCount?: number;
  onPickAvatar: (file: File) => void;
  onNavigate: (key: string) => void;
  onOpenSettings: () => void;
  onOpenWallet: () => void;
  completedJobsCount: number;
  showcasedBadgeIds: number[];
  onUpdateShowcase: (ids: number[]) => void;
  onOpenModerator: () => void;
  // Yalnızca yöneticiler işveren moduna geçebilir.
  onSwitchToEmployer?: () => void;
  reviews?: Review[];
  reviewsLoading?: boolean;
  reviewsError?: string | null;
}) {
  const [cvState, setCvState] = useState<"idle" | "opened" | "downloaded">("idle");
  const languages = skills.filter((s) => LANGUAGE_SKILL_NAMES.includes(s));
  const sectorSkills = skills.filter((s) => !LANGUAGE_SKILL_NAMES.includes(s));
  const [selectedBadge, setSelectedBadge] = useState<BadgeView | null>(null);
  const [isEditingShowcase, setIsEditingShowcase] = useState(false);

  const isAdmin = user.role === "admin";
  const userUnlockedIds = user.unlockedBadgeIds;

  const badgesView = ALL_BADGES.map((b) => ({
    ...b,
    unlocked: userUnlockedIds.includes(b.id),
  }));
  const unlockedIds = badgesView.filter((b) => b.unlocked).map((b) => b.id);
  const effectiveShowcase: number[] = showcasedBadgeIds.filter((id: number) => unlockedIds.includes(id));
  const renderedShowcase = badgesView.filter((b) => effectiveShowcase.includes(b.id));

  const [tempShowcase, setTempShowcase] = useState<number[]>(effectiveShowcase);

  // Profil, yetenekler, rozetler ve işveren yorumlarından yazdırılabilir CV (tarayıcıdan PDF olarak kaydedilir).
  const handleDownloadCV = () => {
    const html = buildCvHtml({ user, skills: sectorSkills, languages, completedJobs: completedJobsCount ?? 0, reviews });
    const fileName = `${(user.name || "cv").trim().replace(/\s+/g, "-")}-CV.html`;
    setCvState(openCv(html, fileName));
    setTimeout(() => setCvState("idle"), 2600);
  };

  const achievements: { emoji: string; label: string }[] = [];
  if (unlockedIds.length > 0 || !isNewUser) {
    if (completedJobsCount >= 1 || unlockedIds.includes(16)) achievements.push({ emoji: "🎉", label: "İlk Görev Tamamlandı" });
    if (completedJobsCount >= 3 || unlockedIds.length >= 5) achievements.push({ emoji: "🌟", label: `${unlockedIds.length} Rozet Kazanıldı` });
    if (unlockedIds.includes(1)) achievements.push({ emoji: "⚡", label: "Hızlı Yanıt Veren" });
  }

  const toggleTempBadge = (id: number) => {
    if (tempShowcase.includes(id)) {
      setTempShowcase(tempShowcase.filter((bId) => bId !== id));
    } else if (tempShowcase.length < 5) {
      setTempShowcase([...tempShowcase, id]);
    }
  };

  const saveShowcase = () => {
    onUpdateShowcase(tempShowcase);
    setIsEditingShowcase(false);
  };

  return (
    <div className="w-full h-full flex flex-col relative" style={{ background: COLORS.bg }}>
      <StatusBar />
      <div className="flex-1 overflow-y-auto pb-24 md:px-24">
        <div className="px-6 pt-3 flex items-center justify-between">
          <div style={{ fontFamily: "Poppins", fontWeight: 700, fontSize: 20, color: COLORS.secondary }}>Profil</div>
          <div className="flex items-center gap-2">
            <button
              onClick={onOpenWallet}
              title="Cüzdanım"
              className="px-2.5 h-9 rounded-full flex items-center gap-1.5 cursor-pointer border"
              style={{ background: COLORS.white, borderColor: COLORS.border }}
            >
              <Wallet size={15} color={COLORS.success} />
              <span style={{ fontFamily: "Poppins", fontWeight: 700, fontSize: 11, color: COLORS.success }}>
                {(user.balance || 0).toLocaleString("tr-TR")} ₺
              </span>
            </button>
            <button
              onClick={onOpenSettings}
              title="Ayarlar"
              className="w-9 h-9 rounded-full flex items-center justify-center cursor-pointer border"
              style={{ background: COLORS.white, borderColor: COLORS.border }}
            >
              <Settings size={16} color={COLORS.secondary} />
            </button>
          </div>
        </div>

        <div className="flex flex-col items-center mt-4 px-6">
          <Avatar name={user.name} photo={user.avatar} size={96} fontSize={32} onPick={onPickAvatar} />
          <div className="mt-3 flex items-center gap-1.5">
            <span style={{ fontFamily: "Poppins", fontWeight: 700, fontSize: 18, color: COLORS.secondary }}>{user.name}</span>
            {isAdmin && (
              <span className="px-2 py-0.5 rounded-full" style={{ background: "rgba(239,68,68,0.12)", color: "#EF4444", fontFamily: "Poppins", fontWeight: 700, fontSize: 9 }}>
                YÖNETİCİ
              </span>
            )}
          </div>
          {user.headline?.trim() && (
            <div className="text-center mt-0.5" style={{ fontFamily: "Poppins", fontWeight: 500, fontSize: 12, color: COLORS.secondary }}>
              {user.headline}
            </div>
          )}
          <div className="flex items-center gap-1 mt-1" style={{ color: COLORS.muted }}>
            <MapPin size={13} />
            <span style={{ fontFamily: "Poppins", fontSize: 12 }}>{user.location?.trim() || "Türkiye"}</span>
          </div>
          {/* İşverenlerin bu işçiye verdiği gerçek puanların ortalaması (0012). */}
          <div className="mt-1">{!reviewsLoading && <RatingInline reviews={reviews} />}</div>

          {user.verified ? (
            <div className="flex items-center gap-1.5 mt-3 px-3 py-1.5 rounded-full" style={{ background: "rgba(16,185,129,0.15)" }}>
              <BadgeCheck size={14} color={COLORS.success} />
              <span style={{ fontFamily: "Poppins", fontWeight: 600, fontSize: 11, color: COLORS.success }}>Doğrulanmış Hesap</span>
            </div>
          ) : (
            <div className="flex items-center gap-1.5 mt-3 px-3 py-1.5 rounded-full" style={{ background: "rgba(148,163,184,0.15)" }}>
              <Shield size={14} color={COLORS.muted} />
              <span style={{ fontFamily: "Poppins", fontWeight: 600, fontSize: 11, color: COLORS.muted }}>Standart Hesap</span>
            </div>
          )}

          {isAdmin && (
            <button
              onClick={onOpenModerator}
              className="mt-4 w-full py-3 rounded-xl flex items-center justify-center gap-2 cursor-pointer border"
              style={{ background: "rgba(239,68,68,0.08)", borderColor: "#FCA5A5", color: "#EF4444", fontFamily: "Poppins", fontWeight: 600, fontSize: 13 }}
            >
              <ShieldAlert size={16} /> Yönetici &amp; Rozet Kontrol Merkezi
            </button>
          )}
          {onSwitchToEmployer && (
            <button
              onClick={onSwitchToEmployer}
              className="mt-3 w-full rounded-2xl p-3.5 flex items-center gap-3 text-left cursor-pointer border"
              style={{ background: COLORS.white, borderColor: COLORS.border, boxShadow: "0 1px 3px rgba(0,0,0,0.06)" }}
            >
              <span className="w-10 h-10 rounded-full flex items-center justify-center flex-shrink-0" style={{ background: "rgba(249,115,22,0.14)" }}>
                <Building2 size={18} color={COLORS.accent} />
              </span>
              <span className="flex-1 min-w-0">
                <span className="block" style={{ fontFamily: "Poppins", fontWeight: 600, fontSize: 13, color: COLORS.secondary }}>İşveren Moduna Geç</span>
                <span className="block" style={{ fontFamily: "Poppins", fontWeight: 400, fontSize: 11, color: COLORS.muted }}>İlan aç, başvuruları yönet, işçi davet et</span>
              </span>
              <ChevronRight size={18} color={COLORS.textLight} />
            </button>
          )}
        </div>

        {/* Rozet Vitrini */}
        <div className="px-6 mt-5">
          <div className="flex items-center justify-between mb-2">
            <div style={{ fontFamily: "Poppins", fontWeight: 600, fontSize: 13, color: COLORS.secondary }}>
              Rozet Vitrini <span style={{ fontSize: 11, color: COLORS.muted, fontWeight: 500 }}>({unlockedIds.length}/20 Açık)</span>
            </div>
            <button
              onClick={() => {
                setTempShowcase(effectiveShowcase);
                setIsEditingShowcase(true);
              }}
              className="cursor-pointer"
              style={{ fontFamily: "Poppins", fontWeight: 600, fontSize: 12, color: COLORS.primary }}
            >
              Vitrini Düzenle
            </button>
          </div>

          {renderedShowcase.length === 0 ? (
            unlockedIds.length === 0 ? (
              <div
                className="flex items-center gap-3 rounded-2xl p-4 border"
                style={{ background: COLORS.white, borderColor: COLORS.border, borderStyle: "dashed" }}
              >
                <div
                  className="w-12 h-12 rounded-2xl flex items-center justify-center flex-shrink-0"
                  style={{ background: "linear-gradient(135deg, #93C5FD, #2563EB)", boxShadow: "0 4px 12px rgba(37,99,235,0.25)" }}
                >
                  <Sparkle size={22} color="#FFFFFF" strokeWidth={2} />
                </div>
                <div>
                  <div style={{ fontFamily: "Poppins", fontWeight: 700, fontSize: 13, color: COLORS.secondary }}>Henüz rozet kazanmadın</div>
                  <div style={{ fontFamily: "Poppins", fontWeight: 400, fontSize: 11, color: COLORS.muted, marginTop: 2, lineHeight: 1.5 }}>
                    İlk görevini tamamladıkça veya yönetici tanımladığında rozetlerin burada görünecek.
                  </div>
                </div>
              </div>
            ) : (
              <span style={{ fontFamily: "Poppins", fontSize: 12, color: COLORS.textLight, padding: "8px 0", display: "block" }}>
                {unlockedIds.length} kazanılmış rozetin var. &quot;Vitrini Düzenle&quot; diyerek sergileyebilirsin.
              </span>
            )
          ) : (
            <div className="flex gap-3 overflow-x-auto no-scrollbar py-1">
              {renderedShowcase.map((badge) => {
                const Icon = badge.icon;
                return (
                  <button
                    key={badge.id}
                    onClick={() => setSelectedBadge(badge)}
                    className="flex flex-col items-center gap-1.5 flex-shrink-0 cursor-pointer relative"
                    style={{ width: 64 }}
                  >
                    <div
                      className="w-14 h-14 rounded-2xl flex items-center justify-center relative"
                      style={{ background: badge.gradient, boxShadow: "0 4px 12px rgba(0,0,0,0.12)" }}
                    >
                      <Icon size={24} color="#FFFFFF" strokeWidth={2} />
                    </div>
                    <span className="text-center truncate w-full" style={{ fontFamily: "Poppins", fontWeight: 600, fontSize: 9, color: COLORS.muted }}>
                      {badge.title}
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {achievements.length > 0 && (
          <div className="px-6 mt-5">
            <div style={{ fontFamily: "Poppins", fontWeight: 600, fontSize: 13, color: COLORS.secondary }}>Başarı Kartı</div>
            <div className="flex flex-wrap gap-2 mt-3">
              {achievements.map((a, i) => (
                <span
                  key={i}
                  className="px-3 py-1.5 rounded-full flex items-center gap-1.5 border"
                  style={{ background: COLORS.white, borderColor: COLORS.border, fontFamily: "Poppins", fontWeight: 600, fontSize: 11, color: COLORS.secondary }}
                >
                  <span>{a.emoji}</span>
                  {a.label}
                </span>
              ))}
            </div>
          </div>
        )}

        <div className="px-6 mt-6">
          <div style={{ fontFamily: "Poppins", fontWeight: 600, fontSize: 13, color: COLORS.secondary }}>Hakkında</div>
          <div style={{ fontFamily: "Poppins", fontWeight: 400, fontSize: 12, color: COLORS.muted, marginTop: 6, lineHeight: 1.7 }}>
            {user.bio || "Henüz bir açıklama eklenmedi. Profilini Düzenle ekranından kendini işverenlere tanıtabilirsin."}
          </div>
        </div>

        <div className="px-6 mt-5">
          <div style={{ fontFamily: "Poppins", fontWeight: 600, fontSize: 13, color: COLORS.secondary }}>Deneyim</div>
          <div className="flex items-center gap-2 mt-2">
            <Award size={15} color={COLORS.primary} />
            <span style={{ fontFamily: "Poppins", fontWeight: 500, fontSize: 12, color: COLORS.muted }}>
              {completedJobsCount > 0 ? `Platformda ${completedJobsCount} tamamlanmış iş` : "Platformda henüz tamamlanmış işin yok"}
            </span>
          </div>
        </div>

        <div className="px-6 mt-5">
          <div className="flex items-center justify-between">
            <div style={{ fontFamily: "Poppins", fontWeight: 600, fontSize: 13, color: COLORS.secondary }}>Yetenekler</div>
          </div>

          <div className="flex items-center justify-between mt-3 mb-1.5">
            <span style={{ fontFamily: "Poppins", fontWeight: 600, fontSize: 11, color: COLORS.textLight }}>SEKTÖREL YETENEKLER</span>
          </div>
          <div className="flex flex-wrap gap-2">
            {sectorSkills.map((s: string) => (
              <span
                key={s}
                className="px-3 py-1.5 rounded-full flex items-center gap-1.5"
                style={{ background: "rgba(37,99,235,0.1)", color: COLORS.primary, fontFamily: "Poppins", fontWeight: 500, fontSize: 11 }}
              >
                {s}
              </span>
            ))}
            {sectorSkills.length === 0 && (
              <span style={{ fontFamily: "Poppins", fontSize: 11, color: COLORS.textLight }}>
                Henüz sektörel yetenek eklenmedi. &quot;Profili Düzenle&quot;den seçebilirsin.
              </span>
            )}
          </div>

          <div style={{ fontFamily: "Poppins", fontWeight: 600, fontSize: 11, color: COLORS.textLight, marginTop: 14, marginBottom: 6 }}>DİL BECERİLERİ</div>
          <div className="flex flex-wrap gap-2">
            {languages.map((l) => (
              <span
                key={l}
                className="px-3 py-1.5 rounded-full flex items-center gap-1.5"
                style={{ background: "rgba(37,99,235,0.1)", color: COLORS.primary, fontFamily: "Poppins", fontWeight: 500, fontSize: 11 }}
              >
                <Globe size={11} />
                {l}
              </span>
            ))}
            {languages.length === 0 && (
              <span style={{ fontFamily: "Poppins", fontSize: 11, color: COLORS.textLight }}>
                Yabancı dil eklenmedi. &quot;Profili Düzenle&quot;den dil becerini seçebilirsin.
              </span>
            )}
          </div>
        </div>

        <div className="px-6 mt-6">
          <div className="flex items-center gap-1.5 mb-2">
            <Star size={14} color={COLORS.accent} fill={COLORS.accent} />
            <span style={{ fontFamily: "Poppins", fontWeight: 600, fontSize: 13, color: COLORS.secondary }}>İşverenlerden Gelen Değerlendirmeler</span>
          </div>
          <ReviewList
            reviews={reviews}
            loading={reviewsLoading}
            error={reviewsError}
            emptyText="Tamamladığın işlerden sonra işverenlerin verdiği puan ve yorumlar burada listelenir; işverenler de seni değerlendirirken bunları görür."
          />
        </div>

        <div className="px-6 mt-6">
          <button
            onClick={handleDownloadCV}
            className="w-full py-3.5 rounded-xl flex items-center justify-center gap-2 cursor-pointer"
            style={{ background: COLORS.secondary, color: COLORS.bg, fontFamily: "Poppins", fontWeight: 600, fontSize: 14 }}
          >
            {cvState !== "idle" ? (
              <>
                <CheckCircle2 size={17} color={COLORS.bg} />
                {cvState === "opened" ? "CV açıldı · Yazdır / PDF olarak kaydet" : "CV indirildi"}
              </>
            ) : (
              <>
                <Download size={17} color={COLORS.bg} />
                CV Olarak İndir
              </>
            )}
          </button>
        </div>
      </div>

      {/* VİTRİN DÜZENLEME MODALI */}
      {isEditingShowcase && (
        <ShowcaseEditModal
          badgesView={badgesView}
          tempShowcase={tempShowcase}
          toggleTempBadge={toggleTempBadge}
          saveShowcase={saveShowcase}
          setIsEditingShowcase={setIsEditingShowcase}
          setSelectedBadge={setSelectedBadge}
        />
      )}

      {/* TEKİL ROZET DETAY MODALI */}
      {selectedBadge && <BadgeDetailModal selectedBadge={selectedBadge} setSelectedBadge={setSelectedBadge} />}

      <BottomNav active="profile" onNavigate={onNavigate} unreadCount={unreadCount} messageCount={messageCount} />
    </div>
  );
}
