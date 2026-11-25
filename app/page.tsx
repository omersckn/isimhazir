"use client";

import type React from "react";
import { useState, useEffect } from "react";
import { Bell, Star, CheckCircle2, X, Heart, CalendarPlus, Trash2 } from "lucide-react";
import type { JobRating, ToastState } from "@/types";
import {
  THEME_STORAGE_KEY,
  loadApplications,
  loadJobs,
  loadNotifications,
  safeGetItem,
  safeSetItem,
  saveApplications,
  saveJobs,
  saveNotifications,
} from "@/lib/storage";
import { COLORS, FONT_IMPORT } from "@/lib/theme";
import {
  clearSession,
  getSession,
  loadUsers,
  normalizeUserRecord,
  persistSession,
  seedDefaultUser,
  updateUserRecord,
} from "@/lib/users";
import { readFileAsBase64 } from "@/lib/utils";
import { DEFAULT_APPLICATIONS } from "@/data/applications";
import { DEFAULT_JOBS, PAST_JOBS } from "@/data/jobs";
import { MESSAGES } from "@/data/messages";
import { DEFAULT_NOTIFICATIONS } from "@/data/notifications";
import { ModeratorPanelModal } from "@/components/admin/ModeratorPanelModal";
import { LoginScreen } from "@/components/auth/LoginScreen";
import { OnboardingScreen } from "@/components/auth/OnboardingScreen";
import { SplashScreen } from "@/components/auth/SplashScreen";
import { UserTypeScreen } from "@/components/auth/UserTypeScreen";
import { WalletModal } from "@/components/profile/WalletModal";
import { WorkerProfileScreen } from "@/components/profile/WorkerProfileScreen";
import { EditProfileScreen } from "@/components/settings/EditProfileScreen";
import { IdentityVerificationScreen } from "@/components/settings/IdentityVerificationScreen";
import { LanguageNotificationScreen } from "@/components/settings/LanguageNotificationScreen";
import { PaymentMethodsScreen } from "@/components/settings/PaymentMethodsScreen";
import { SettingsScreen } from "@/components/settings/SettingsScreen";
import { SupportCenterScreen } from "@/components/settings/SupportCenterScreen";
import { Toast } from "@/components/ui/Toast";
import { ApplicationsScreen } from "@/components/worker/ApplicationsScreen";
import { ApplicationSuccessScreen } from "@/components/worker/ApplicationSuccessScreen";
import { ChatDetailScreen } from "@/components/worker/ChatDetailScreen";
import { JobDetailScreen } from "@/components/worker/JobDetailScreen";
import { MessagesScreen } from "@/components/worker/MessagesScreen";
import { NotificationsScreen } from "@/components/worker/NotificationsScreen";
import { WorkerHomeScreen } from "@/components/worker/WorkerHomeScreen";

export default function App() {
  const [screen, setScreen] = useState("splash");
  const [isDarkMode, setIsDarkMode] = useState(false);
  const [user, setUser] = useState<any>({
    name: "",
    email: "",
    phone: "",
    role: "worker",
    avatar: null,
    bio: "",
    skills: [],
    unlockedBadgeIds: [],
    showcasedBadgeIds: [],
    verified: false,
    balance: 0,
  });
  const [skills, setSkills] = useState<string[]>([]);
  const [showcasedBadgeIds, setShowcasedBadgeIds] = useState<number[]>([]);
  const [jobs, setJobs] = useState<any[]>(DEFAULT_JOBS);
  const [notifications, setNotifications] = useState<any[]>(DEFAULT_NOTIFICATIONS);
  const [applications, setApplications] = useState<any[]>(DEFAULT_APPLICATIONS);

  const [activeJob, setActiveJob] = useState<any>(null);
  const [activeChat, setActiveChat] = useState<any>(null);
  const [jobRatings, setJobRatings] = useState<Record<number, JobRating>>({});
  const [favorites, setFavorites] = useState<Record<number, boolean>>({});
  const [searchHistory, setSearchHistory] = useState<string[]>([]);
  const [toast, setToast] = useState<ToastState>(null);
  const [showWallet, setShowWallet] = useState(false);
  const [showModeratorPanel, setShowModeratorPanel] = useState(false);

  const isNewUser =
    skills.length === 0 &&
    (!user.bio || user.bio.trim() === "") &&
    (!Array.isArray(user.unlockedBadgeIds) || user.unlockedBadgeIds.length === 0);

  const syncUserState = (record: any) => {
    const norm = normalizeUserRecord(record);
    setUser(norm);
    setSkills(norm.skills);
    setShowcasedBadgeIds(norm.showcasedBadgeIds);
  };

  useEffect(() => {
    if (safeGetItem(THEME_STORAGE_KEY) === "dark") setIsDarkMode(true);
    setJobs(loadJobs());
    setNotifications(loadNotifications());
    setApplications(loadApplications());
  }, []);

  useEffect(() => {
    if (screen !== "splash") return;
    const t = setTimeout(() => {
      try {
        const users = seedDefaultUser();
        const sessionEmail = getSession();
        const restored = sessionEmail ? users.find((u: any) => (u.email || "").toLowerCase() === sessionEmail.toLowerCase()) : null;
        if (restored) {
          syncUserState(restored);
          setScreen("workerHome");
        } else {
          setScreen("onboarding");
        }
      } catch {
        setScreen("onboarding");
      }
    }, 1800);
    return () => clearTimeout(t);
  }, [screen]);

  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 2400);
      return () => clearTimeout(t);
    }
  }, [toast]);

  const showToast = (message: string, icon: React.ReactNode = null) => setToast({ message, icon });

  // Aktif kullanıcıya ait bildirimler
  // Genel ("all") bildirimlerde okunma durumu kullanıcı bazında readBy listesinde tutulur.
  const userNotifications = notifications
    .filter((n) => n.targetEmail === "all" || (user.email && n.targetEmail === user.email.toLowerCase()))
    .map((n) =>
      n.targetEmail === "all" ? { ...n, unread: !(n.readBy || []).includes((user.email || "").toLowerCase()) } : n
    );
  const unreadNotifCount = userNotifications.filter((n) => n.unread).length;

  // Aktif kullanıcıya ait başvurular
  const userApplications = applications.filter(
    (a) => user.email && (a.userEmail || "").toLowerCase() === user.email.toLowerCase()
  );

  const toggleDarkMode = (val: boolean) => {
    setIsDarkMode(val);
    safeSetItem(THEME_STORAGE_KEY, val ? "dark" : "light");
  };

  const openJob = (job: any) => {
    setActiveJob(job);
    setScreen("jobDetail");
  };

  const openChat = (chat: any) => {
    setActiveChat(chat);
    setScreen("chatDetail");
  };

  const toggleFavorite = (jobId: number) => {
    const isFav = !!favorites[jobId];
    setFavorites((prev) => {
      const next = { ...prev };
      if (isFav) delete next[jobId];
      else next[jobId] = true;
      return next;
    });
    showToast(isFav ? "Kaydedilenlerden çıkarıldı" : "İlan kaydedildi", !isFav ? <Heart size={14} color="#FFFFFF" fill="#FFFFFF" /> : null);
  };

  const messageEmployer = (job: any) => {
    const existing = MESSAGES.find((m) => m.name === job.company);
    const chat = existing || {
      id: `job-${job.id}`,
      name: job.company,
      initial: job.company.charAt(0),
      color: "#2563EB",
      preview: "",
      time: "",
    };
    openChat(chat);
  };

  const submitJobApplication = (job: any) => {
    if (!job) return;
    const already = userApplications.some((a) => a.jobId === job.id);
    if (!already && user.email) {
      const newApp = {
        id: Date.now(),
        jobId: job.id,
        userEmail: user.email.toLowerCase(),
        title: job.title,
        company: job.company,
        date: "Başvuru: Bugün",
        status: "İnceleniyor",
      };
      const nextApps = [newApp, ...applications];
      setApplications(nextApps);
      saveApplications(nextApps);

      const newNotif = {
        id: Date.now() + 1,
        type: "applications",
        title: "Başvurunuz İletildi",
        desc: `${job.company} - ${job.title} ilanına başvurunuz alındı.`,
        time: "Şimdi",
        targetEmail: user.email.toLowerCase(),
        unread: true,
        isSystem: false,
      };
      const nextNotifs = [newNotif, ...notifications];
      setNotifications(nextNotifs);
      saveNotifications(nextNotifs);
    }
    setActiveJob(job);
    setScreen("applicationSuccess");
    showToast("Başvurunuz gönderildi", <CheckCircle2 size={14} color="#FFFFFF" />);
  };

  const sendSystemNotification = (title: string, desc: string, targetEmail: string) => {
    const newNotif = {
      id: Date.now(),
      type: "system",
      title,
      desc,
      time: "Şimdi",
      targetEmail: targetEmail || "all",
      unread: true,
      isSystem: true,
    };
    const next = [newNotif, ...notifications];
    setNotifications(next);
    saveNotifications(next);
    showToast("Bildirim başarıyla yayınlandı!", <Bell size={14} color="#FFFFFF" />);
  };

  const markReadForCurrentUser = (n: any) => {
    if (n.targetEmail !== "all") return { ...n, unread: false };
    const email = (user.email || "").toLowerCase();
    const readBy: string[] = n.readBy || [];
    return readBy.includes(email) ? n : { ...n, readBy: [...readBy, email] };
  };

  const markAllNotificationsRead = () => {
    const next = notifications.map((n) => {
      if (n.targetEmail === "all" || (user.email && n.targetEmail === user.email.toLowerCase())) {
        return markReadForCurrentUser(n);
      }
      return n;
    });
    setNotifications(next);
    saveNotifications(next);
    showToast("Tüm bildirimler okundu işaretlendi", <CheckCircle2 size={14} color="#FFFFFF" />);
  };

  const handleAddJob = (newJob: any) => {
    const next = [newJob, ...jobs];
    setJobs(next);
    saveJobs(next);
    showToast("Yeni iş ilanı yayına alındı!", <CheckCircle2 size={14} color="#FFFFFF" />);
  };

  const handleDeleteJob = (jobId: number) => {
    const next = jobs.filter((j) => j.id !== jobId);
    setJobs(next);
    saveJobs(next);
    showToast("İlan silindi", <Trash2 size={14} color="#FFFFFF" />);
  };

  const rateJob = (jobId: number, data: JobRating) => {
    setJobRatings((prev) => ({ ...prev, [jobId]: data }));
    showToast("Değerlendirmeniz kaydedildi", <Star size={14} color="#FFFFFF" fill="#FFFFFF" />);
  };

  const addSearchHistory = (q: string) => {
    setSearchHistory((prev) => {
      const filtered = prev.filter((x) => x.toLocaleLowerCase("tr-TR") !== q.toLocaleLowerCase("tr-TR"));
      return [q, ...filtered].slice(0, 5);
    });
  };

  const addToCalendar = (item: any) => {
    showToast(`${item.title} takviminize eklendi!`, <CalendarPlus size={14} color="#FFFFFF" />);
  };

  const toggleSkill = (skill: string) => {
    const next = skills.includes(skill) ? skills.filter((s) => s !== skill) : [...skills, skill];
    setSkills(next);
    setUser((prev: any) => ({ ...prev, skills: next }));
    if (user.email) updateUserRecord(user.email, { skills: next });
  };

  const updateShowcaseIds = (ids: number[]) => {
    setShowcasedBadgeIds(ids);
    setUser((prev: any) => ({ ...prev, showcasedBadgeIds: ids }));
    if (user.email) updateUserRecord(user.email, { showcasedBadgeIds: ids });
    showToast("Rozet vitrini güncellendi", <CheckCircle2 size={14} color="#FFFFFF" />);
  };

  const withdrawUserBalance = () => {
    setUser((prev: any) => ({ ...prev, balance: 0 }));
    if (user.email) updateUserRecord(user.email, { balance: 0 });
  };

  const updateUser = (patch: any): boolean => {
    const prevEmail = user.email;
    let nextEmail = prevEmail;

    if (patch.email !== undefined) {
      const candidate = patch.email.trim().toLowerCase();
      if (!/^\S+@\S+\.\S+$/.test(candidate)) {
        showToast("Geçerli bir e-posta adresi girin", <X size={14} color="#FFFFFF" />);
        return false;
      }
      if (candidate !== prevEmail.toLowerCase()) {
        const taken = loadUsers().some((u: any) => (u.email || "").toLowerCase() === candidate);
        if (taken) {
          showToast("Bu e-posta başka bir hesapta kullanılıyor", <X size={14} color="#FFFFFF" />);
          return false;
        }
      }
      nextEmail = candidate;
    }

    const nextRole = nextEmail === "admin@isimhazir.com" ? "admin" : (user.role || "worker");
    const next = normalizeUserRecord({ ...user, ...patch, email: nextEmail, role: nextRole });
    syncUserState(next);

    let persisted = true;
    if (prevEmail) {
      persisted = updateUserRecord(prevEmail, next);
      if (nextEmail.toLowerCase() !== prevEmail.toLowerCase()) {
        persistSession(nextEmail);

        // Başvuruları ve kişiye özel bildirimleri yeni e-postaya taşı.
        const oldKey = prevEmail.toLowerCase();
        const newKey = nextEmail.toLowerCase();
        const nextApps = applications.map((a) =>
          (a.userEmail || "").toLowerCase() === oldKey ? { ...a, userEmail: newKey } : a
        );
        setApplications(nextApps);
        saveApplications(nextApps);

        const nextNotifs = notifications.map((n) => ({
          ...n,
          targetEmail: n.targetEmail === oldKey ? newKey : n.targetEmail,
          ...(n.readBy && { readBy: n.readBy.map((e: string) => (e === oldKey ? newKey : e)) }),
        }));
        setNotifications(nextNotifs);
        saveNotifications(nextNotifs);
      }
    }

    showToast(
      persisted ? "Profil güncellendi" : "Profil güncellendi (oturum içi)",
      <CheckCircle2 size={14} color="#FFFFFF" />
    );
    return true;
  };

  const handleAuthSuccess = (record: any) => {
    const freshUsers = seedDefaultUser();
    const latest = freshUsers.find((u: any) => u.email.toLowerCase() === record.email.toLowerCase()) || record;
    syncUserState(latest);
    persistSession(latest.email);
    setScreen("workerHome");
    showToast(`Hoş geldin, ${(latest.name || "").split(" ")[0]}!`, <CheckCircle2 size={14} color="#FFFFFF" />);
  };

  const changeAvatar = (base64: string) => {
    setUser((prev: any) => ({ ...prev, avatar: base64 }));
    const persisted = user.email ? updateUserRecord(user.email, { avatar: base64 }) : true;
    showToast(
      persisted ? "Profil fotoğrafı güncellendi" : "Fotoğraf güncellendi (depolama kotası dolu)",
      <CheckCircle2 size={14} color="#FFFFFF" />
    );
  };

  const handleAvatarFile = (file: File) => {
    readFileAsBase64(file)
      .then(changeAvatar)
      .catch(() => showToast("Fotoğraf okunamadı", <X size={14} color="#FFFFFF" />));
  };

  const logout = () => {
    clearSession();
    setActiveJob(null);
    setActiveChat(null);
    setFavorites({});
    setJobRatings({});
    setSearchHistory([]);
    setUser({
      name: "",
      email: "",
      phone: "",
      role: "worker",
      avatar: null,
      bio: "",
      skills: [],
      unlockedBadgeIds: [],
      showcasedBadgeIds: [],
      verified: false,
      balance: 0,
    });
    setSkills([]);
    setShowcasedBadgeIds([]);
    setScreen("login");
  };

  const navigate = (key: string) => {
    if (user.email) {
      const fresh = loadUsers().find((u) => u.email.toLowerCase() === user.email.toLowerCase());
      if (fresh) syncUserState(fresh);
    }
    if (key === "home") setScreen("workerHome");
    if (key === "jobs") setScreen("applications");
    if (key === "chat") setScreen("messages");
    if (key === "alerts") setScreen("notifications");
    if (key === "profile") setScreen("profile");
  };

  const openSettingsItem = (key: string) => {
    const map: Record<string, string> = {
      edit: "settingsEditProfile",
      identity: "settingsIdentity",
      payment: "settingsPayment",
      language: "settingsLangNotif",
      notif: "settingsLangNotif",
      support: "settingsSupport",
    };
    if (map[key]) setScreen(map[key]);
  };

  const openNotification = (n: any) => {
    const next = notifications.map((item) => (item.id === n.id ? markReadForCurrentUser(item) : item));
    setNotifications(next);
    saveNotifications(next);

    if (n.type === "chat" && n.company) {
      const chat = MESSAGES.find((m) => m.name === n.company);
      if (chat) {
        openChat(chat);
        return;
      }
    }
    if (n.type === "applications") {
      setScreen("applications");
    }
  };

  return (
    <div
      className={`w-full min-h-screen flex items-center justify-center py-8 ${isDarkMode ? "dark" : ""}`}
      style={{ background: isDarkMode ? "#020617" : "#E2E8F0" }}
    >
      <style>{`
        ${FONT_IMPORT}
        * { box-sizing: border-box; }
        .no-scrollbar::-webkit-scrollbar { display: none; }
        .no-scrollbar { -ms-overflow-style: none; scrollbar-width: none; }
      `}</style>

      <div
        className="relative overflow-hidden"
        style={{ width: 375, height: 812, borderRadius: 44, border: "10px solid #111827", boxShadow: "0 30px 60px rgba(0,0,0,0.35)", background: COLORS.bg }}
      >
        {screen === "splash" && <SplashScreen />}
        {screen === "onboarding" && <OnboardingScreen onStart={() => setScreen("userType")} />}
        {screen === "userType" && <UserTypeScreen onPickWorker={() => setScreen("login")} />}
        {screen === "login" && <LoginScreen onLogin={handleAuthSuccess} />}
        {screen === "workerHome" && (
          <WorkerHomeScreen
            user={user}
            jobs={jobs}
            unreadCount={unreadNotifCount}
            onOpenJob={openJob}
            onNavigate={navigate}
            favorites={favorites}
            onToggleFavorite={toggleFavorite}
            onQuickApply={submitJobApplication}
            searchHistory={searchHistory}
            onAddSearchHistory={addSearchHistory}
            onOpenModerator={() => setShowModeratorPanel(true)}
          />
        )}
        {screen === "jobDetail" && activeJob && (
          <JobDetailScreen
            job={activeJob}
            onBack={() => setScreen("workerHome")}
            onApply={() => submitJobApplication(activeJob)}
            onMessage={() => messageEmployer(activeJob)}
          />
        )}
        {screen === "applicationSuccess" && (
          <ApplicationSuccessScreen
            job={activeJob}
            onDone={() => setScreen("workerHome")}
            onGoApplications={() => setScreen("applications")}
          />
        )}
        {screen === "messages" && <MessagesScreen onNavigate={navigate} onOpenChat={openChat} unreadCount={unreadNotifCount} />}
        {screen === "chatDetail" && activeChat && <ChatDetailScreen chat={activeChat} onBack={() => setScreen("messages")} />}
        {screen === "notifications" && (
          <NotificationsScreen
            notifications={userNotifications}
            unreadCount={unreadNotifCount}
            onNavigate={navigate}
            onOpenNotification={openNotification}
            onMarkAllRead={markAllNotificationsRead}
          />
        )}
        {screen === "applications" && (
          <ApplicationsScreen
            jobs={jobs}
            applications={userApplications}
            unreadCount={unreadNotifCount}
            onNavigate={navigate}
            jobRatings={jobRatings}
            onRateJob={rateJob}
            favorites={favorites}
            onToggleFavorite={toggleFavorite}
            onOpenJob={openJob}
            onQuickApply={submitJobApplication}
            onAddToCalendar={addToCalendar}
            isNewUser={isNewUser}
          />
        )}
        {screen === "profile" && (
          <WorkerProfileScreen
            user={user}
            skills={skills}
            isNewUser={isNewUser}
            unreadCount={unreadNotifCount}
            onPickAvatar={handleAvatarFile}
            onNavigate={navigate}
            onOpenSettings={() => setScreen("settings")}
            onOpenWallet={() => setShowWallet(true)}
            completedJobsCount={isNewUser ? 0 : PAST_JOBS.length}
            showcasedBadgeIds={showcasedBadgeIds}
            onUpdateShowcase={updateShowcaseIds}
            onOpenModerator={() => setShowModeratorPanel(true)}
          />
        )}
        {screen === "settings" && (
          <SettingsScreen
            user={user}
            isDarkMode={isDarkMode}
            onToggleDarkMode={toggleDarkMode}
            onBack={() => setScreen("profile")}
            onLogout={logout}
            onSelectItem={openSettingsItem}
            onOpenModerator={() => setShowModeratorPanel(true)}
          />
        )}
        {screen === "settingsEditProfile" && (
          <EditProfileScreen
            user={user}
            skills={skills}
            onToggleSkill={toggleSkill}
            onUpdateUser={updateUser}
            onPickAvatar={handleAvatarFile}
            onBack={() => setScreen("settings")}
          />
        )}
        {screen === "settingsIdentity" && <IdentityVerificationScreen verified={!!user.verified} onBack={() => setScreen("settings")} />}
        {screen === "settingsPayment" && <PaymentMethodsScreen onBack={() => setScreen("settings")} />}
        {screen === "settingsLangNotif" && <LanguageNotificationScreen onBack={() => setScreen("settings")} />}
        {screen === "settingsSupport" && <SupportCenterScreen onBack={() => setScreen("settings")} />}

        {showWallet && (
          <WalletModal
            user={user}
            onClose={() => setShowWallet(false)}
            onWithdrawBalance={withdrawUserBalance}
            showToast={showToast}
          />
        )}

        {showModeratorPanel && (
          <ModeratorPanelModal
            currentUser={user}
            onClose={() => setShowModeratorPanel(false)}
            onSyncCurrentUser={syncUserState}
            onSendSystemNotification={sendSystemNotification}
            jobs={jobs}
            onAddJob={handleAddJob}
            onDeleteJob={handleDeleteJob}
            showToast={showToast}
          />
        )}

        <Toast toast={toast} />
      </div>
    </div>
  );
}
