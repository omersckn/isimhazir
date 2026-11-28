import { useEffect, useRef, useState } from "react";
import { BadgeCheck, CheckCircle2, X, Wallet, ShieldAlert } from "lucide-react";
import type { Job, NewJob, ProfilePatch, ShowToast, UserProfile } from "@/types";
import { COLORS } from "@/lib/theme";
import { listProfiles, updateProfile } from "@/lib/services/profiles";
import { ALL_BADGE_IDS } from "@/data/badges";
import { AnnouncementTab } from "@/components/admin/AnnouncementTab";
import { JobsTab } from "@/components/admin/JobsTab";
import { UsersTab } from "@/components/admin/UsersTab";
import { ReportsTab } from "@/components/admin/ReportsTab";
import { listReports } from "@/lib/services/reports";

// ---------------------------------------------------------------------------
// GERÇEK İŞLEVSEL ADMIN / MODERATÖR PANELİ
// ---------------------------------------------------------------------------
export function ModeratorPanelModal({
  currentUser,
  onClose,
  onSyncCurrentUser,
  onSendSystemNotification,
  jobs,
  onAddJob,
  onDeleteJob,
  showToast,
}: {
  currentUser: UserProfile;
  onClose: () => void;
  onSyncCurrentUser: (updated: UserProfile) => void;
  onSendSystemNotification: (title: string, desc: string, target: string) => Promise<boolean>;
  jobs: Job[];
  onAddJob: (newJob: NewJob) => Promise<boolean>;
  onDeleteJob: (jobId: number) => Promise<void>;
  showToast: ShowToast;
}) {
  const [activeTab, setActiveTab] = useState<"users" | "announce" | "jobs" | "reports">("users");
  // Bekleyen şikayet sayısı (0018 yoksa veya yüklenemezse null: sayı gösterilmez).
  const [pendingReports, setPendingReports] = useState<number | null>(null);
  const [allUsers, setAllUsers] = useState<UserProfile[]>([]);
  const [selectedId, setSelectedId] = useState(currentUser.id);
  const [saving, setSaving] = useState(false);
  // Duyuru/ilan isteği sürerken aynı düğmeye tekrar basılmasını engeller.
  const submitting = useRef(false);
  const runOnce = async (task: () => Promise<void>) => {
    if (submitting.current) return;
    submitting.current = true;
    try {
      await task();
    } finally {
      submitting.current = false;
    }
  };

  // Duyuru state'leri
  const [annTitle, setAnnTitle] = useState("Sistem Duyurusu");
  const [annDesc, setAnnDesc] = useState("Profil rozetleri ve görev ödül sistemi güncellenmiştir. Bol kazançlar dileriz!");
  const [annTarget, setAnnTarget] = useState<string>("all");

  // Yeni ilan ekleme state'leri
  const [jobTitle, setJobTitle] = useState("");
  const [jobCompany, setJobCompany] = useState("");
  const [jobLocation, setJobLocation] = useState("İnegöl, Bursa");
  const [jobPay, setJobPay] = useState("1.000");
  const [jobCategory, setJobCategory] = useState("Garson");

  const selectedUser = allUsers.find((u) => u.id === selectedId) || allUsers[0];
  const selectedUnlocked: number[] = selectedUser?.unlockedBadgeIds ?? [];

  useEffect(() => {
    listReports("pending")
      .then((list) => setPendingReports(list.length))
      .catch(() => setPendingReports(null));
  }, []);

  useEffect(() => {
    listProfiles()
      .then(setAllUsers)
      .catch(() => showToast("Hesaplar yüklenemedi", <X size={14} color="#FFFFFF" />));
    // Yalnızca panel açılırken yüklenir.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Yetki kontrolü veritabanındadır (RLS); burada yalnızca sonuç gösterilir.
  const applyUserPatch = async (targetId: string, patch: ProfilePatch): Promise<boolean> => {
    if (saving) return false;
    setSaving(true);
    try {
      const updated = await updateProfile(targetId, patch);
      setAllUsers((list) => list.map((u) => (u.id === updated.id ? updated : u)));
      if (updated.id === currentUser.id) onSyncCurrentUser(updated);
      return true;
    } catch {
      showToast("Değişiklik kaydedilemedi", <X size={14} color="#FFFFFF" />);
      return false;
    } finally {
      setSaving(false);
    }
  };

  const toggleUserBadge = (badgeId: number) => {
    if (!selectedUser) return;
    const has = selectedUnlocked.includes(badgeId);
    const nextUnlocked = has ? selectedUnlocked.filter((id) => id !== badgeId) : [...selectedUnlocked, badgeId];
    const currentShowcase: number[] = Array.isArray(selectedUser.showcasedBadgeIds) ? selectedUser.showcasedBadgeIds : [];
    let nextShowcase = currentShowcase.filter((id) => nextUnlocked.includes(id));
    if (!has && nextShowcase.length < 5 && !nextShowcase.includes(badgeId)) {
      nextShowcase = [...nextShowcase, badgeId];
    }
    applyUserPatch(selectedUser.id, {
      unlockedBadgeIds: nextUnlocked,
      showcasedBadgeIds: nextShowcase,
    });
  };

  const unlockAllBadgesForUser = async () => {
    if (!selectedUser) return;
    const currentShowcase = selectedUser.showcasedBadgeIds;
    const nextShowcase = currentShowcase.length > 0 ? currentShowcase : [1, 2, 6, 19, 20];
    const ok = await applyUserPatch(selectedUser.id, {
      unlockedBadgeIds: ALL_BADGE_IDS,
      showcasedBadgeIds: nextShowcase.slice(0, 5),
    });
    if (ok) showToast(`${selectedUser.name} için 20/20 rozet aktif edildi!`, <CheckCircle2 size={14} color="#FFFFFF" />);
  };

  const lockAllBadgesForUser = async () => {
    if (!selectedUser) return;
    const ok = await applyUserPatch(selectedUser.id, {
      unlockedBadgeIds: [],
      showcasedBadgeIds: [],
    });
    if (ok) showToast(`${selectedUser.name} rozetleri sıfırlandı.`, <X size={14} color="#FFFFFF" />);
  };

  const adjustBalance = async (delta: number, reset = false) => {
    if (!selectedUser) return;
    const nextBal = reset ? 0 : Math.max(0, selectedUser.balance + delta);
    const ok = await applyUserPatch(selectedUser.id, { balance: nextBal });
    if (ok) showToast(`${selectedUser.name} bakiyesi: ${nextBal.toLocaleString("tr-TR")} ₺`, <Wallet size={14} color="#FFFFFF" />);
  };

  const toggleVerified = async () => {
    if (!selectedUser) return;
    const nextVer = !selectedUser.verified;
    const ok = await applyUserPatch(selectedUser.id, { verified: nextVer });
    if (ok) showToast(nextVer ? "Hesap doğrulandı" : "Doğrulama kaldırıldı", <BadgeCheck size={14} color="#FFFFFF" />);
  };

  const handlePublishAnnouncement = () => {
    if (!annTitle.trim() || !annDesc.trim()) {
      showToast("Lütfen başlık ve mesaj girin", <X size={14} color="#FFFFFF" />);
      return;
    }
    runOnce(async () => {
      if (await onSendSystemNotification(annTitle.trim(), annDesc.trim(), annTarget)) setAnnDesc("");
    });
  };

  const handleCreateJob = () => {
    if (!jobTitle.trim() || !jobCompany.trim()) {
      showToast("İlan başlığı ve şirket adı zorunludur", <X size={14} color="#FFFFFF" />);
      return;
    }
    const newJob: NewJob = {
      title: jobTitle.trim(),
      company: jobCompany.trim(),
      location: jobLocation.trim() || "İstanbul",
      pay: `${jobPay.trim() || "1.000"} ₺ / Günlük`,
      rating: 5.0,
      reviews: 1,
      category: jobCategory,
      workType: "Yarı Zamanlı",
      distanceKm: 2,
      hours: "09:00 - 18:00",
      date: "Bugün / Acil",
      difficulty: "Orta",
      description: `${jobCompany.trim()} bünyesinde görev alacak çalışma arkadaşı arıyoruz.`,
    };
    runOnce(async () => {
      if (!(await onAddJob(newJob))) return;
      setJobTitle("");
      setJobCompany("");
    });
  };

  const handleDeleteJob = (jobId: number) => {
    runOnce(() => onDeleteJob(jobId));
  };

  return (
    <div
      className="absolute inset-0 flex flex-col justify-end"
      style={{ background: "rgba(0,0,0,0.68)", zIndex: 90 }}
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl mx-auto rounded-t-3xl px-5 pt-3 pb-6 border-t flex flex-col"
        style={{ paddingBottom: "calc(1.5rem + env(safe-area-inset-bottom, 0px))", background: COLORS.white, borderColor: COLORS.border, height: "90%" }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="w-10 h-1.5 rounded-full mx-auto mb-3 flex-shrink-0" style={{ background: COLORS.border }} />

        <div className="flex items-center justify-between mb-3 flex-shrink-0">
          <div className="flex items-center gap-2">
            <div className="w-9 h-9 rounded-xl flex items-center justify-center" style={{ background: "rgba(239,68,68,0.15)" }}>
              <ShieldAlert size={18} color="#EF4444" />
            </div>
            <div>
              <div style={{ fontFamily: "Poppins", fontWeight: 700, fontSize: 15, color: COLORS.secondary }}>Yönetici &amp; Kontrol Merkezi</div>
              <div style={{ fontFamily: "Poppins", fontSize: 10, color: COLORS.muted }}>Tüm değişiklikler gerçek zamanlı kaydedilir</div>
            </div>
          </div>
          <button onClick={onClose} className="w-7 h-7 rounded-full flex items-center justify-center cursor-pointer" style={{ background: COLORS.bg }}>
            <X size={14} color={COLORS.secondary} />
          </button>
        </div>

        {/* Sekmeler */}
        <div className="flex gap-1.5 p-1 rounded-xl border mb-3 flex-shrink-0" style={{ background: COLORS.bg, borderColor: COLORS.border }}>
          {(
            [
            { key: "users", label: `Hesap & Rozet (${allUsers.length})` },
            { key: "announce", label: "Bildirim Gönder" },
            { key: "jobs", label: `İlanlar (${jobs.length})` },
            { key: "reports", label: pendingReports ? `Şikayetler (${pendingReports})` : "Şikayetler" },
            ] satisfies { key: typeof activeTab; label: string }[]
          ).map((t) => (
            <button
              key={t.key}
              onClick={() => setActiveTab(t.key)}
              className="flex-1 py-2 rounded-lg cursor-pointer transition"
              style={{
                background: activeTab === t.key ? COLORS.white : "transparent",
                color: activeTab === t.key ? COLORS.primary : COLORS.muted,
                fontFamily: "Poppins",
                fontWeight: 600,
                fontSize: 11,
                boxShadow: activeTab === t.key ? "0 1px 2px rgba(0,0,0,0.08)" : "none",
              }}
            >
              {t.label}
            </button>
          ))}
        </div>

        {/* İÇERİK ALANI */}
        <div className="flex-1 overflow-y-auto no-scrollbar pr-0.5">
          {activeTab === "users" && (
            <UsersTab
              allUsers={allUsers}
              selectedUser={selectedUser}
              selectedUnlocked={selectedUnlocked}
              setSelectedId={setSelectedId}
              toggleVerified={toggleVerified}
              adjustBalance={adjustBalance}
              unlockAllBadgesForUser={unlockAllBadgesForUser}
              lockAllBadgesForUser={lockAllBadgesForUser}
              toggleUserBadge={toggleUserBadge}
            />
          )}

          {activeTab === "announce" && (
            <AnnouncementTab
              allUsers={allUsers}
              annTarget={annTarget}
              setAnnTarget={setAnnTarget}
              annTitle={annTitle}
              setAnnTitle={setAnnTitle}
              annDesc={annDesc}
              setAnnDesc={setAnnDesc}
              handlePublishAnnouncement={handlePublishAnnouncement}
            />
          )}

          {activeTab === "jobs" && (
            <JobsTab
              jobs={jobs}
              jobTitle={jobTitle}
              setJobTitle={setJobTitle}
              jobCompany={jobCompany}
              setJobCompany={setJobCompany}
              jobCategory={jobCategory}
              setJobCategory={setJobCategory}
              jobLocation={jobLocation}
              setJobLocation={setJobLocation}
              jobPay={jobPay}
              setJobPay={setJobPay}
              handleCreateJob={handleCreateJob}
              onDeleteJob={handleDeleteJob}
            />
          )}

          {activeTab === "reports" && (
            <ReportsTab allUsers={allUsers} jobs={jobs} onDeleteJob={onDeleteJob} onPendingCount={setPendingReports} showToast={showToast} />
          )}
        </div>
      </div>
    </div>
  );
}
