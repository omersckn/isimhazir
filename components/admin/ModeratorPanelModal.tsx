import { useState } from "react";
import { BadgeCheck, CheckCircle2, X, Wallet, ShieldAlert } from "lucide-react";
import type { ShowToast } from "@/types";
import { COLORS } from "@/lib/theme";
import { normalizeUserRecord, saveUsers, seedDefaultUser } from "@/lib/users";
import { ALL_BADGE_IDS } from "@/data/badges";
import { AnnouncementTab } from "@/components/admin/AnnouncementTab";
import { JobsTab } from "@/components/admin/JobsTab";
import { UsersTab } from "@/components/admin/UsersTab";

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
  currentUser: any;
  onClose: () => void;
  onSyncCurrentUser: (updatedRecord: any) => void;
  onSendSystemNotification: (title: string, desc: string, targetEmail: string) => void;
  jobs: any[];
  onAddJob: (newJob: any) => void;
  onDeleteJob: (jobId: number) => void;
  showToast: ShowToast;
}) {
  const [activeTab, setActiveTab] = useState<"users" | "announce" | "jobs">("users");
  const [allUsers, setAllUsers] = useState<any[]>(() => seedDefaultUser());
  const [selectedEmail, setSelectedEmail] = useState<string>(currentUser.email || "omersckn7@gmail.com");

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

  const selectedUser = allUsers.find((u) => u.email.toLowerCase() === selectedEmail.toLowerCase()) || allUsers[0];
  const selectedUnlocked: number[] = Array.isArray(selectedUser?.unlockedBadgeIds) ? selectedUser.unlockedBadgeIds : [];

  const applyUserPatch = (targetEmail: string, patch: any) => {
    const updatedList = allUsers.map((u) => {
      if (u.email.toLowerCase() !== targetEmail.toLowerCase()) return u;
      return normalizeUserRecord({ ...u, ...patch });
    });
    saveUsers(updatedList);
    setAllUsers(updatedList);

    const updatedTarget = updatedList.find((u) => u.email.toLowerCase() === targetEmail.toLowerCase());
    if (updatedTarget && updatedTarget.email.toLowerCase() === (currentUser.email || "").toLowerCase()) {
      onSyncCurrentUser(updatedTarget);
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
    applyUserPatch(selectedUser.email, {
      unlockedBadgeIds: nextUnlocked,
      showcasedBadgeIds: nextShowcase,
    });
  };

  const unlockAllBadgesForUser = () => {
    if (!selectedUser) return;
    const currentShowcase: number[] = Array.isArray(selectedUser.showcasedBadgeIds) ? selectedUser.showcasedBadgeIds : [];
    const nextShowcase = currentShowcase.length > 0 ? currentShowcase : [1, 2, 6, 19, 20];
    applyUserPatch(selectedUser.email, {
      unlockedBadgeIds: ALL_BADGE_IDS,
      showcasedBadgeIds: nextShowcase.slice(0, 5),
    });
    showToast(`${selectedUser.name} için 20/20 rozet aktif edildi!`, <CheckCircle2 size={14} color="#FFFFFF" />);
  };

  const lockAllBadgesForUser = () => {
    if (!selectedUser) return;
    applyUserPatch(selectedUser.email, {
      unlockedBadgeIds: [],
      showcasedBadgeIds: [],
    });
    showToast(`${selectedUser.name} rozetleri sıfırlandı.`, <X size={14} color="#FFFFFF" />);
  };

  const adjustBalance = (delta: number, reset = false) => {
    if (!selectedUser) return;
    const nextBal = reset ? 0 : Math.max(0, (selectedUser.balance || 0) + delta);
    applyUserPatch(selectedUser.email, { balance: nextBal });
    showToast(`${selectedUser.name} bakiyesi: ${nextBal.toLocaleString("tr-TR")} ₺`, <Wallet size={14} color="#FFFFFF" />);
  };

  const toggleVerified = () => {
    if (!selectedUser) return;
    const nextVer = !selectedUser.verified;
    applyUserPatch(selectedUser.email, { verified: nextVer });
    showToast(nextVer ? "Hesap doğrulandı" : "Doğrulama kaldırıldı", <BadgeCheck size={14} color="#FFFFFF" />);
  };

  const handlePublishAnnouncement = () => {
    if (!annTitle.trim() || !annDesc.trim()) {
      showToast("Lütfen başlık ve mesaj girin", <X size={14} color="#FFFFFF" />);
      return;
    }
    onSendSystemNotification(annTitle.trim(), annDesc.trim(), annTarget);
    setAnnDesc("");
  };

  const handleCreateJob = () => {
    if (!jobTitle.trim() || !jobCompany.trim()) {
      showToast("İlan başlığı ve şirket adı zorunludur", <X size={14} color="#FFFFFF" />);
      return;
    }
    const newJob = {
      id: Date.now(),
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
    onAddJob(newJob);
    setJobTitle("");
    setJobCompany("");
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
          {[
            { key: "users", label: `Hesap & Rozet (${allUsers.length})` },
            { key: "announce", label: "Bildirim Gönder" },
            { key: "jobs", label: `İlanlar (${jobs.length})` },
          ].map((t) => (
            <button
              key={t.key}
              onClick={() => setActiveTab(t.key as any)}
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
              setSelectedEmail={setSelectedEmail}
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
              onDeleteJob={onDeleteJob}
            />
          )}
        </div>
      </div>
    </div>
  );
}
