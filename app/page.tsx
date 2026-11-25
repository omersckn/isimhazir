"use client";

import type React from "react";
import { useState, useEffect, useRef } from "react";
import { Bell, Star, CheckCircle2, X, Heart, CalendarPlus, Trash2, Mail } from "lucide-react";
import type { JobRating, ProfilePatch, ToastState, UserProfile } from "@/types";
import {
  THEME_STORAGE_KEY,
  loadApplications,
  loadJobs,
  loadNotifications,
  purgeLegacyData,
  safeGetItem,
  safeSetItem,
  saveApplications,
  saveJobs,
  saveNotifications,
} from "@/lib/storage";
import { COLORS, FONT_IMPORT } from "@/lib/theme";
import { authErrorMessage, getSessionUserId, onSignedOut, requestEmailChange, signOut } from "@/lib/services/auth";
import { getProfile, updateProfile, withdrawBalance } from "@/lib/services/profiles";
import { resizeImage } from "@/lib/utils";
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

const EMPTY_USER: UserProfile = {
  id: "",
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
};

export default function App() {
  const [screen, setScreen] = useState("splash");
  const [isDarkMode, setIsDarkMode] = useState(false);
  const [user, setUser] = useState<UserProfile>(EMPTY_USER);
  const [jobs, setJobs] = useState<any[]>(DEFAULT_JOBS);
  const [notifications, setNotifications] = useState<any[]>(DEFAULT_NOTIFICATIONS);
  const [applications, setApplications] = useState<any[]>([]);

  const [activeJob, setActiveJob] = useState<any>(null);
  const [activeChat, setActiveChat] = useState<any>(null);
  const [jobRatings, setJobRatings] = useState<Record<number, JobRating>>({});
  const [favorites, setFavorites] = useState<Record<number, boolean>>({});
  const [searchHistory, setSearchHistory] = useState<string[]>([]);
  const [toast, setToast] = useState<ToastState>(null);
  const [showWallet, setShowWallet] = useState(false);
  const [showModeratorPanel, setShowModeratorPanel] = useState(false);

  const { skills, showcasedBadgeIds } = user;
  const isNewUser = skills.length === 0 && !user.bio.trim() && user.unlockedBadgeIds.length === 0;

  // Sunucudan geç gelen eski bir yanıtın daha yeni bir yerel değişikliği ezmesini önler.
  const userVersion = useRef(0);
  const applyUser = (next: UserProfile | ((prev: UserProfile) => UserProfile)) => {
    userVersion.current += 1;
    setUser(next);
  };

  const refreshUser = (id: string) => {
    const version = userVersion.current;
    getProfile(id)
      .then((fresh) => {
        if (userVersion.current === version) setUser(fresh);
      })
      .catch(() => {
        // Eldeki veriyle devam edilir.
      });
  };

  useEffect(() => {
    purgeLegacyData();
    if (safeGetItem(THEME_STORAGE_KEY) === "dark") setIsDarkMode(true);
    setJobs(loadJobs());
    setNotifications(loadNotifications());
    setApplications(loadApplications());
  }, []);

  useEffect(() => {
    if (screen !== "splash") return;
    let cancelled = false;
    const restore = async () => {
      try {
        const id = await getSessionUserId();
        return id ? await getProfile(id) : null;
      } catch {
        return null;
      }
    };
    const delay = new Promise((resolve) => setTimeout(resolve, 1800));
    Promise.all([restore(), delay]).then(([profile]) => {
      if (cancelled) return;
      if (profile) {
        applyUser(profile);
        setScreen("workerHome");
      } else {
        setScreen("onboarding");
      }
    });
    return () => {
      cancelled = true;
    };
  }, [screen]);

  const resetSessionState = () => {
    setActiveJob(null);
    setActiveChat(null);
    setFavorites({});
    setJobRatings({});
    setSearchHistory([]);
    setShowWallet(false);
    setShowModeratorPanel(false);
    applyUser(EMPTY_USER);
    setScreen("login");
  };

  useEffect(() => {
    if (!user.id) return;
    return onSignedOut(resetSessionState);
    // resetSessionState yalnızca ref ve state ayarlayıcıları kullanır.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user.id]);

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
    .filter((n) => n.target === "all" || (user.id && n.target === user.id))
    .map((n) => (n.target === "all" ? { ...n, unread: !(n.readBy || []).includes(user.id) } : n));
  const unreadNotifCount = userNotifications.filter((n) => n.unread).length;

  // Aktif kullanıcıya ait başvurular
  const userApplications = applications.filter((a) => user.id && a.userId === user.id);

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
    if (!already && user.id) {
      const newApp = {
        id: Date.now(),
        jobId: job.id,
        userId: user.id,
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
        target: user.id,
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

  const sendSystemNotification = (title: string, desc: string, target: string) => {
    const newNotif = {
      id: Date.now(),
      type: "system",
      title,
      desc,
      time: "Şimdi",
      target: target || "all",
      unread: true,
      isSystem: true,
    };
    const next = [newNotif, ...notifications];
    setNotifications(next);
    saveNotifications(next);
    showToast("Bildirim başarıyla yayınlandı!", <Bell size={14} color="#FFFFFF" />);
  };

  const markReadForCurrentUser = (n: any) => {
    if (n.target !== "all") return { ...n, unread: false };
    const readBy: string[] = n.readBy || [];
    return readBy.includes(user.id) ? n : { ...n, readBy: [...readBy, user.id] };
  };

  const markAllNotificationsRead = () => {
    const next = notifications.map((n) => {
      if (n.target === "all" || (user.id && n.target === user.id)) {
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

  const errorIcon = <X size={14} color="#FFFFFF" />;
  const okIcon = <CheckCircle2 size={14} color="#FFFFFF" />;

  // Arayüzü hemen güncelle, ardından kaydet; kayıt başarısızsa sunucudaki hâle dön.
  const saveProfile = async (patch: ProfilePatch): Promise<boolean> => {
    const id = user.id;
    if (!id) return false;
    applyUser((prev) => ({ ...prev, ...patch }));
    try {
      await updateProfile(id, patch);
      return true;
    } catch {
      showToast("Değişiklik kaydedilemedi", errorIcon);
      refreshUser(id);
      return false;
    }
  };

  const toggleSkill = (skill: string) => {
    const next = skills.includes(skill) ? skills.filter((s) => s !== skill) : [...skills, skill];
    saveProfile({ skills: next });
  };

  const updateShowcaseIds = async (ids: number[]) => {
    if (await saveProfile({ showcasedBadgeIds: ids })) showToast("Rozet vitrini güncellendi", okIcon);
  };

  const withdrawUserBalance = async (): Promise<boolean> => {
    try {
      await withdrawBalance();
      applyUser((prev) => ({ ...prev, balance: 0 }));
      return true;
    } catch {
      showToast("Para aktarılamadı", errorIcon);
      return false;
    }
  };

  const updateUser = async (patch: { name: string; email: string; phone: string; bio: string }): Promise<boolean> => {
    const { email, ...fields } = patch;
    const nextEmail = email.trim().toLowerCase();
    if (!/^\S+@\S+\.\S+$/.test(nextEmail)) {
      showToast("Geçerli bir e-posta adresi girin", errorIcon);
      return false;
    }
    if (!(await saveProfile(fields))) return false;

    if (nextEmail === user.email) {
      showToast("Profil güncellendi", okIcon);
      return true;
    }
    try {
      await requestEmailChange(nextEmail);
      showToast("E-posta değişikliği için gelen kutunuzu onaylayın", <Mail size={14} color="#FFFFFF" />);
      return true;
    } catch (err) {
      showToast(authErrorMessage(err), errorIcon);
      return false;
    }
  };

  const handleAuthSuccess = async (userId: string) => {
    const profile = await getProfile(userId);
    applyUser(profile);
    setScreen("workerHome");
    showToast(`Hoş geldin, ${profile.name.split(" ")[0]}!`, okIcon);
  };

  const handleAvatarFile = async (file: File) => {
    let avatar: string;
    try {
      avatar = await resizeImage(file);
    } catch {
      showToast("Fotoğraf okunamadı", errorIcon);
      return;
    }
    if (await saveProfile({ avatar })) showToast("Profil fotoğrafı güncellendi", okIcon);
  };

  const logout = async () => {
    try {
      await signOut();
    } catch {
      showToast("Çıkış yapılamadı, tekrar deneyin", errorIcon);
      return;
    }
    resetSessionState();
  };

  const navigate = (key: string) => {
    if (user.id) refreshUser(user.id);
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
      className={`w-full h-dvh flex items-center justify-center md:p-6 ${isDarkMode ? "dark" : ""}`}
      style={{ background: isDarkMode ? "#020617" : "#E2E8F0" }}
    >
      <style>{`
        ${FONT_IMPORT}
        * { box-sizing: border-box; }
        .no-scrollbar::-webkit-scrollbar { display: none; }
        .no-scrollbar { -ms-overflow-style: none; scrollbar-width: none; }
      `}</style>

      <div
        className="relative w-full h-full overflow-hidden md:max-w-3xl md:rounded-3xl md:border md:shadow-xl"
        style={{ background: COLORS.bg, borderColor: COLORS.border }}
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
            onSyncCurrentUser={applyUser}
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
