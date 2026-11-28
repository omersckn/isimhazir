"use client";

import type React from "react";
import { useState, useEffect, useRef, useSyncExternalStore } from "react";
import { Bell, Star, CheckCircle2, X, Heart, CalendarPlus, Trash2, Mail } from "lucide-react";
import type {
  AccountType,
  AppNotification,
  Application,
  Conversation,
  Job,
  JobAssignment,
  JobOffer,
  JobRating,
  NewJob,
  ProfilePatch,
  Review,
  SearchEntry,
  ToastState,
  UserProfile,
} from "@/types";
import {
  MODE_STORAGE_KEY,
  getStoredDarkMode,
  purgeLegacyData,
  safeGetItem,
  safeSetItem,
  setStoredDarkMode,
  subscribeTheme,
} from "@/lib/storage";
import { COLORS, FONT_IMPORT } from "@/lib/theme";
import { birthDateErrorMessage, birthDateIssue, birthDateIssueMessage } from "@/lib/age";
import { authErrorMessage, getSessionUserId, onSignedOut, requestEmailChange, signOut } from "@/lib/services/auth";
import { getProfile, updateProfile, withdrawBalance } from "@/lib/services/profiles";
import { createJob, deleteJob, getJob, listJobs } from "@/lib/services/jobs";
import { AlreadyAppliedError, applicationErrorMessage, applyToJob, listMyApplications, withdrawApplication } from "@/lib/services/applications";
import { payoutErrorMessage } from "@/lib/services/payouts";
import { listMyNotifications, markNotificationsRead, sendSystemNotification, subscribeToNotifications } from "@/lib/services/notifications";
import { MAX_SEARCH_HISTORY, clearSearchHistory, deleteSearch, listSearchHistory, recordSearch, searchKey } from "@/lib/services/searchHistory";
import { type GeoPoint, geocodePlace, requestDeviceLocation } from "@/lib/geo";
import { listSavedJobIds, saveJob, unsaveJob } from "@/lib/services/savedJobs";
import { acceptInvitation, declineInvitation, invitationErrorMessage, listMyInvitations } from "@/lib/services/invitations";
import { assignmentErrorMessage, completedAssignments, listMyAssignments, paidPayouts, workerCheckIn, workerCompleteWork } from "@/lib/services/assignments";
import { getOrCreateConversation, listConversations, subscribeToMessages } from "@/lib/services/messages";
import { listMyGivenReviews, listReviewsFor, reviewErrorMessage, submitReview } from "@/lib/services/reviews";
import { isSchemaOutdatedError, schemaOutdatedMessage } from "@/lib/services/errors";
import { blockErrorMessage, isBlockedError, isHiddenUser, refreshBlocks, resetBlocks, useBlocks } from "@/lib/services/blocks";
import { resizeImage } from "@/lib/utils";
import { downloadIcs } from "@/lib/calendar";
import { ModeratorPanelModal } from "@/components/admin/ModeratorPanelModal";
import { EmployerDashboard } from "@/components/employer/EmployerDashboard";
import { LoginScreen } from "@/components/auth/LoginScreen";
import { OnboardingScreen } from "@/components/auth/OnboardingScreen";
import { SplashScreen } from "@/components/auth/SplashScreen";
import { UserTypeScreen } from "@/components/auth/UserTypeScreen";
import { WalletModal } from "@/components/profile/WalletModal";
import { WorkerProfileScreen } from "@/components/profile/WorkerProfileScreen";
import { EditProfileScreen, type ProfileFormValues } from "@/components/settings/EditProfileScreen";
import { IdentityVerificationScreen } from "@/components/settings/IdentityVerificationScreen";
import { PaymentMethodsScreen } from "@/components/settings/PaymentMethodsScreen";
import { SettingsScreen } from "@/components/settings/SettingsScreen";
import { DeleteAccountSheet } from "@/components/settings/DeleteAccountSheet";
import { LegalSheet } from "@/components/legal/LegalSheet";
import { SupportCenterScreen } from "@/components/settings/SupportCenterScreen";
import { BlockedUsersScreen } from "@/components/blocks/BlockedUsersList";
import { Toast } from "@/components/ui/Toast";
import { ApplicationsScreen, type ApplicationsTab } from "@/components/worker/ApplicationsScreen";
import { ApplicationSuccessScreen } from "@/components/worker/ApplicationSuccessScreen";
import { ChatDetailScreen } from "@/components/chat/ChatDetailScreen";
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
  accountType: "worker",
  avatar: null,
  headline: "",
  location: "",
  birthDate: null,
  bio: "",
  skills: [],
  unlockedBadgeIds: [],
  showcasedBadgeIds: [],
  verified: false,
  balance: 0,
};

// Açılış ekranını profildeki hesap tipi belirler. Yalnızca yöneticiler iki mod arasında geçebilir;
// onların son seçimi cihazda hatırlanır. Yetki kontrolü veritabanındadır (RLS).
const homeScreenFor = (profile: UserProfile) => {
  if (profile.role === "admin") return safeGetItem(MODE_STORAGE_KEY) === "employer" ? "employer" : "workerHome";
  return profile.accountType === "employer" ? "employer" : "workerHome";
};

export default function App() {
  const [screen, setScreen] = useState("splash");
  const isDarkMode = useSyncExternalStore(subscribeTheme, getStoredDarkMode, () => false);
  // Giriş/kayıt ekranının hangi hesap tipi için açıldığı.
  const [loginType, setLoginType] = useState<AccountType>("worker");
  const [user, setUser] = useState<UserProfile>(EMPTY_USER);
  const [jobs, setJobs] = useState<Job[]>([]);
  // Yalnızca oturumdaki kullanıcıya ait kayıtlar (sorgu düzeyinde süzülür).
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [applications, setApplications] = useState<Application[]>([]);

  const [activeJob, setActiveJob] = useState<Job | null>(null);
  const [activeChat, setActiveChat] = useState<Conversation | null>(null);
  // Sohbetten geri dönülecek ekran (Mesajlar veya ilan detayı).
  const [chatBackScreen, setChatBackScreen] = useState("messages");
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [conversationsLoading, setConversationsLoading] = useState(true);
  const [conversationsError, setConversationsError] = useState<string | null>(null);
  const openingChat = useRef(false);
  // Başvurularım ekranının sekmesi: pending | history | saved | offers
  const [applicationsTab, setApplicationsTab] = useState<ApplicationsTab>("pending");
  // İlan detayından geri dönülecek ekran.
  const [jobBackScreen, setJobBackScreen] = useState("workerHome");
  const [offers, setOffers] = useState<JobOffer[]>([]);
  const [offersLoading, setOffersLoading] = useState(true);
  const [offersError, setOffersError] = useState<string | null>(null);
  const [busyOfferIds, setBusyOfferIds] = useState<Set<number>>(new Set());
  const offersVersion = useRef(0);
  // Onaylanan işlerin takibi (0011): işe geliş, teslim, ödeme durumu.
  const [assignments, setAssignments] = useState<JobAssignment[]>([]);
  const [busyAssignmentIds, setBusyAssignmentIds] = useState<Set<number>>(new Set());
  const [assignmentsLoading, setAssignmentsLoading] = useState(true);
  const assignmentsVersion = useRef(0);
  // Verilen değerlendirmeler (0012); anahtar: iş kaydı id'si.
  const [jobRatings, setJobRatings] = useState<Record<number, JobRating>>({});
  // İşçinin aldığı değerlendirmeler (profil ekranı).
  const [myReviews, setMyReviews] = useState<Review[]>([]);
  const [myReviewsLoading, setMyReviewsLoading] = useState(true);
  const [myReviewsError, setMyReviewsError] = useState<string | null>(null);
  const reviewsVersion = useRef(0);
  const [favorites, setFavorites] = useState<Record<number, boolean>>({});
  // Oturum açıldıktan sonraki ilk yükleme bitene kadar true.
  const [dataLoading, setDataLoading] = useState(true);
  // Kalıcı arama geçmişi (0015). İşlemler sırayla gönderilir: silme, yolda olan kaydı ezmesin.
  const [searchHistory, setSearchHistory] = useState<SearchEntry[]>([]);
  const searchVersion = useRef(0);
  const searchOps = useRef<Promise<unknown>>(Promise.resolve());
  // Cihaz konumu: yalnızca kullanıcı "Yakınımdaki" ile isteyince alınır, saklanmaz.
  const [deviceLocation, setDeviceLocation] = useState<GeoPoint | null>(null);
  const [locating, setLocating] = useState(false);
  const [toast, setToast] = useState<ToastState>(null);
  const [showWallet, setShowWallet] = useState(false);
  const [showDeleteAccount, setShowDeleteAccount] = useState(false);
  const [showLegal, setShowLegal] = useState(false);
  const [showModeratorPanel, setShowModeratorPanel] = useState(false);

  // Engellenen (veya seni engelleyen) kullanıcıların içeriği tüm listelerde anında gizlenir (0020).
  const blocks = useBlocks();
  const visibleJobs = blocks.hidden.size ? jobs.filter((j) => !isHiddenUser(blocks, j.ownerId)) : jobs;
  const visibleConversations = blocks.hidden.size ? conversations.filter((c) => !isHiddenUser(blocks, c.otherId)) : conversations;
  const visibleOffers = blocks.hidden.size ? offers.filter((o) => !isHiddenUser(blocks, o.job?.ownerId)) : offers;
  const visibleReviews = blocks.hidden.size ? myReviews.filter((r) => !isHiddenUser(blocks, r.reviewerId)) : myReviews;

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

  const showToast = (message: string, icon: React.ReactNode = null) => setToast({ message, icon });

  const errorIcon = <X size={14} color="#FFFFFF" />;
  const okIcon = <CheckCircle2 size={14} color="#FFFFFF" />;

  // İlan/başvuru/bildirim için aynı koruma: her yerel değişiklik sürümü artırır,
  // o sırada yolda olan eski yükleme yanıtı yok sayılır.
  const dataVersion = useRef(0);
  const touchData = () => {
    dataVersion.current += 1;
  };
  const applyingJobIds = useRef(new Set<number>());
  // Geri çekilmekte olan başvurular (0014).
  const [withdrawingIds, setWithdrawingIds] = useState<Set<number>>(new Set());
  const savingFavoriteIds = useRef(new Set<number>());
  // Her çıkışta artar; önceki oturumdan geç gelen yanıtlar yeni oturumu etkilemez.
  const sessionEpoch = useRef(0);

  const loadUserData = (userId: string, silent = false) => {
    const version = dataVersion.current;
    const epoch = sessionEpoch.current;
    Promise.all([listJobs(), listMyApplications(userId), listMyNotifications(userId), listSavedJobIds(userId)])
      .then(([nextJobs, nextApps, nextNotifs, savedIds]) => {
        if (dataVersion.current !== version) return;
        setJobs(nextJobs);
        setApplications(nextApps);
        setNotifications(nextNotifs);
        setFavorites(Object.fromEntries(savedIds.map((id) => [id, true])));
      })
      .catch(() => {
        if (!silent) showToast("Veriler yüklenemedi", errorIcon);
      })
      .finally(() => {
        if (!silent && sessionEpoch.current === epoch) setDataLoading(false);
      });
  };

  const refreshNotifications = (userId: string) => {
    const version = dataVersion.current;
    listMyNotifications(userId)
      .then((next) => {
        if (dataVersion.current === version) setNotifications(next);
      })
      .catch(() => {
        // Eldeki veriyle devam edilir.
      });
  };

  // Mesajlar diğer verilerden bağımsız yüklenir: 0007 çalıştırılmamışsa yalnızca Mesajlar etkilenir.
  const conversationsVersion = useRef(0);
  const refreshConversations = (userId: string) => {
    const version = ++conversationsVersion.current;
    listConversations(userId)
      .then((next) => {
        if (conversationsVersion.current !== version) return;
        setConversations(next);
        setConversationsError(null);
      })
      .catch((err) => {
        if (conversationsVersion.current !== version) return;
        setConversationsError(
          isSchemaOutdatedError(err)
            ? schemaOutdatedMessage("0007")
            : "Bağlantını kontrol edip tekrar dene.",
        );
      })
      .finally(() => {
        if (conversationsVersion.current === version) setConversationsLoading(false);
      });
  };

  // Gelen Teklifler (iş davetleri) ayrı yüklenir; hata olursa yalnızca bu sekme etkilenir.
  const refreshOffers = (userId: string) => {
    const version = ++offersVersion.current;
    listMyInvitations(userId)
      .then((next) => {
        if (offersVersion.current !== version) return;
        setOffers(next);
        setOffersError(null);
      })
      .catch((err) => {
        if (offersVersion.current !== version) return;
        setOffersError(
          isSchemaOutdatedError(err) ? schemaOutdatedMessage("0005") : "Bağlantını kontrol edip tekrar dene.",
        );
      })
      .finally(() => {
        if (offersVersion.current === version) setOffersLoading(false);
      });
  };

  // Ayrı yüklenir; 0011 çalıştırılmamışsa onaylanan başvurular eski kart görünümüyle kalır.
  const refreshAssignments = () => {
    const version = ++assignmentsVersion.current;
    listMyAssignments()
      .then((next) => {
        if (assignmentsVersion.current === version) setAssignments(next.filter((a) => a.viewerRole === "worker"));
      })
      .catch(() => {
        // Eldeki veriyle devam edilir.
      })
      .finally(() => {
        if (assignmentsVersion.current === version) setAssignmentsLoading(false);
      });
  };

  // Değerlendirmeler ayrı yüklenir; 0012 çalıştırılmamışsa yalnızca değerlendirme alanları etkilenir.
  const refreshReviews = (userId: string) => {
    const version = ++reviewsVersion.current;
    listMyGivenReviews(userId)
      .then((given) => {
        if (reviewsVersion.current === version) setJobRatings(given);
      })
      .catch(() => {
        // Eldeki veriyle devam edilir.
      });
    listReviewsFor(userId)
      .then((received) => {
        if (reviewsVersion.current !== version) return;
        setMyReviews(received);
        setMyReviewsError(null);
      })
      .catch((err) => {
        if (reviewsVersion.current === version) setMyReviewsError(reviewErrorMessage(err, "Değerlendirmeler yüklenemedi"));
      })
      .finally(() => {
        if (reviewsVersion.current === version) setMyReviewsLoading(false);
      });
  };

  const refreshSearchHistory = (userId: string) => {
    const version = ++searchVersion.current;
    listSearchHistory(userId)
      .then((list) => {
        if (searchVersion.current === version) setSearchHistory(list);
      })
      .catch(() => {
        // 0015 çalıştırılmamışsa geçmiş boş kalır.
      });
  };

  useEffect(() => {
    purgeLegacyData();
  }, []);

  // Oturum açılınca (giriş veya geri yükleme) verileri getir.
  useEffect(() => {
    if (user.id) {
      loadUserData(user.id);
      refreshConversations(user.id);
      refreshOffers(user.id);
      refreshAssignments();
      refreshReviews(user.id);
      refreshSearchHistory(user.id);
      refreshBlocks().catch(() => {
        // Liste bir sonraki ekran geçişinde tekrar yüklenir.
      });
    }
    // loadUserData / refreshConversations yalnızca ref, state ayarlayıcıları ve servisleri kullanır.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user.id]);

  // İşçi modunda yeni mesajlar geldikçe konuşma listesi ve rozet yenilenir (işveren panosu kendi aboneliğini kullanır).
  const inWorkerMode = !!user.id && screen !== "employer";
  useEffect(() => {
    if (!inWorkerMode) return;
    const userId = user.id;
    let unsubscribe = () => {};
    try {
      unsubscribe = subscribeToMessages(() => refreshConversations(userId));
    } catch {
      // Realtime kullanılamıyorsa ekran geçişlerindeki yenileme yeterli.
    }
    return unsubscribe;
  }, [inWorkerMode, user.id]);

  // Yeni bildirim anında: zil sayacı/listesi ve ilgili listeler yenilenir (0015, Realtime).
  // Başvuru ve iş kaydı değişiklikleri bildirim ürettiği için ayrı tablo aboneliği gerekmez.
  // Oturum değişince (epoch) eski abonelikten gelen olay yok sayılır; ayrılırken kanal kapatılır.
  useEffect(() => {
    if (!inWorkerMode) return;
    const userId = user.id;
    const epoch = sessionEpoch.current;
    let unsubscribe = () => {};
    try {
      unsubscribe = subscribeToNotifications(userId, (n) => {
        if (sessionEpoch.current !== epoch) return;
        refreshNotifications(userId);
        if (n.type === "applications" || n.type === "work") {
          loadUserData(userId, true);
          refreshAssignments();
        }
        if (n.type === "invitation") refreshOffers(userId);
        if (n.type === "review") refreshReviews(userId);
      });
    } catch {
      // Realtime kullanılamıyorsa ekran geçişlerindeki yenileme yeterli.
    }
    return unsubscribe;
    // Yenileme fonksiyonları yalnızca ref, state ayarlayıcıları ve servisleri kullanır.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [inWorkerMode, user.id]);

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
        setScreen(homeScreenFor(profile));
      } else {
        setScreen("onboarding");
      }
    });
    return () => {
      cancelled = true;
    };
  }, [screen]);

  const switchToEmployer = () => {
    safeSetItem(MODE_STORAGE_KEY, "employer");
    setScreen("employer");
  };

  const switchToWorker = () => {
    safeSetItem(MODE_STORAGE_KEY, "worker");
    setScreen("workerHome");
    if (user.id) loadUserData(user.id, true);
  };

  const resetSessionState = () => {
    setActiveJob(null);
    setActiveChat(null);
    assignmentsVersion.current += 1;
    setAssignments([]);
    setBusyAssignmentIds(new Set());
    setAssignmentsLoading(true);
    offersVersion.current += 1;
    setOffers([]);
    setOffersError(null);
    setOffersLoading(true);
    setBusyOfferIds(new Set());
    setApplicationsTab("pending");
    conversationsVersion.current += 1;
    setConversations([]);
    setConversationsError(null);
    setConversationsLoading(true);
    setFavorites({});
    setJobRatings({});
    reviewsVersion.current += 1;
    setMyReviews([]);
    setMyReviewsError(null);
    setMyReviewsLoading(true);
    setSearchHistory([]);
    searchVersion.current += 1;
    setDeviceLocation(null);
    setShowWallet(false);
    setShowModeratorPanel(false);
    setShowDeleteAccount(false);
    setShowLegal(false);
    resetBlocks();
    touchData();
    sessionEpoch.current += 1;
    setDataLoading(true);
    setJobs([]);
    setApplications([]);
    setNotifications([]);
    applyingJobIds.current.clear();
    savingFavoriteIds.current.clear();
    applyUser(EMPTY_USER);
    // Çıkışta önce hesap tipi sorulur.
    setScreen("userType");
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

  const unreadNotifCount = notifications.filter((n) => n.unread).length;
  const unreadMessageCount = visibleConversations.reduce((sum, c) => sum + c.unreadCount, 0);

  const toggleDarkMode = (val: boolean) => {
    setStoredDarkMode(val);
  };

  const openJob = (job: Job, backScreen = "workerHome") => {
    setActiveJob(job);
    setJobBackScreen(backScreen);
    setScreen("jobDetail");
  };

  const setOfferBusy = (id: number, busy: boolean) =>
    setBusyOfferIds((prev) => {
      const next = new Set(prev);
      if (busy) next.add(id);
      else next.delete(id);
      return next;
    });

  // Teklifi kabul eder ve tek işlemde ilana başvurur (0009); başvuru Bekleyen sekmesine ve işverenin listesine düşer.
  const acceptOffer = async (offer: JobOffer) => {
    if (!user.id || busyOfferIds.has(offer.id)) return;
    const userId = user.id;
    const epoch = sessionEpoch.current;
    setOfferBusy(offer.id, true);
    try {
      await acceptInvitation(offer.id);
      if (sessionEpoch.current !== epoch) return;
      offersVersion.current += 1;
      setOffers((prev) => prev.map((o) => (o.id === offer.id ? { ...o, status: "accepted" } : o)));
      // Yeni başvuru ve "Başvurunuz İletildi" bildirimi.
      loadUserData(userId, true);
      showToast("Teklif kabul edildi, başvurun iletildi", okIcon);
    } catch (err) {
      if (sessionEpoch.current !== epoch) return;
      showToast(invitationErrorMessage(err, "accept"), errorIcon);
      refreshOffers(userId);
    } finally {
      setOfferBusy(offer.id, false);
    }
  };

  const runWorkerAssignment = async (a: JobAssignment, action: () => Promise<void>, success: string) => {
    if (busyAssignmentIds.has(a.id)) return;
    const epoch = sessionEpoch.current;
    setBusyAssignmentIds((prev) => new Set(prev).add(a.id));
    try {
      await action();
      if (sessionEpoch.current !== epoch) return;
      showToast(success, okIcon);
    } catch (err) {
      if (sessionEpoch.current !== epoch) return;
      showToast(assignmentErrorMessage(err, "İşlem tamamlanamadı, tekrar deneyin"), errorIcon);
    } finally {
      setBusyAssignmentIds((prev) => {
        const next = new Set(prev);
        next.delete(a.id);
        return next;
      });
      if (sessionEpoch.current === epoch) refreshAssignments();
    }
  };

  // "İşe Geldim": kod girildiyse anında doğrulanır, girilmediyse işveren onayına düşer.
  const checkInToWork = (a: JobAssignment, code: string) =>
    runWorkerAssignment(
      a,
      () => workerCheckIn(a.id, code),
      code ? "Gelişin doğrulandı, kolay gelsin!" : "İşe geldiğin bildirildi; işveren onayı bekleniyor",
    );

  const completeWork = (a: JobAssignment) =>
    runWorkerAssignment(a, () => workerCompleteWork(a.id), "İş teslim edildi; işveren onayı bekleniyor");

  const declineOffer = async (offer: JobOffer) => {
    if (!user.id || busyOfferIds.has(offer.id)) return;
    const userId = user.id;
    const epoch = sessionEpoch.current;
    setOfferBusy(offer.id, true);
    try {
      await declineInvitation(offer.id);
      if (sessionEpoch.current !== epoch) return;
      offersVersion.current += 1;
      setOffers((prev) => prev.map((o) => (o.id === offer.id ? { ...o, status: "declined" } : o)));
      showToast("Teklif reddedildi", <X size={14} color="#FFFFFF" />);
    } catch {
      if (sessionEpoch.current !== epoch) return;
      showToast("Teklif güncellenemedi", errorIcon);
      refreshOffers(userId);
    } finally {
      setOfferBusy(offer.id, false);
    }
  };

  const openChat = (chat: Conversation, backScreen = "messages") => {
    setActiveChat(chat);
    setChatBackScreen(backScreen);
    setScreen("chatDetail");
  };

  const setFavorite = (jobId: number, saved: boolean) => {
    setFavorites((prev) => {
      const next = { ...prev };
      if (saved) next[jobId] = true;
      else delete next[jobId];
      return next;
    });
  };

  // Arayüzü hemen güncelle; kayıt başarısızsa eski hâline döndür.
  const toggleFavorite = async (jobId: number) => {
    if (!user.id || savingFavoriteIds.current.has(jobId)) return;
    const userId = user.id;
    const epoch = sessionEpoch.current;
    const isFav = !!favorites[jobId];
    savingFavoriteIds.current.add(jobId);
    touchData();
    setFavorite(jobId, !isFav);
    showToast(isFav ? "Kaydedilenlerden çıkarıldı" : "İlan kaydedildi", !isFav ? <Heart size={14} color="#FFFFFF" fill="#FFFFFF" /> : null);
    try {
      if (isFav) await unsaveJob(userId, jobId);
      else await saveJob(userId, jobId);
    } catch {
      if (sessionEpoch.current !== epoch) return;
      touchData();
      setFavorite(jobId, isFav);
      showToast(isFav ? "İlan kaydedilenlerden çıkarılamadı" : "İlan kaydedilemedi", errorIcon);
    } finally {
      savingFavoriteIds.current.delete(jobId);
    }
  };

  // İlan ve işveren için konuşmayı açar (varsa mevcut olanı getirir); mesajlar sohbet ekranından gönderilir.
  const messageEmployer = async (job: Job) => {
    if (!user.id || openingChat.current) return;
    if (!job.ownerId) {
      showToast("Bu ilan için mesajlaşma kullanılamıyor", errorIcon);
      return;
    }
    if (job.ownerId === user.id) {
      showToast("Kendi ilanına mesaj gönderemezsin", errorIcon);
      return;
    }
    const epoch = sessionEpoch.current;
    openingChat.current = true;
    try {
      const chat = await getOrCreateConversation({ userId: user.id, jobId: job.id, workerId: user.id, employerId: job.ownerId });
      if (sessionEpoch.current !== epoch) return;
      openChat(chat, "jobDetail");
    } catch (err) {
      if (sessionEpoch.current !== epoch) return;
      const code = (err as { code?: string } | null)?.code;
      showToast(
        isBlockedError(err)
          ? blockErrorMessage(err, "Bu kullanıcıyla mesajlaşamazsın.")
          : isSchemaOutdatedError(err)
          ? schemaOutdatedMessage("0007")
          : code === "42501"
            ? "Bu ilan için mesaj gönderilemiyor"
            : "Sohbet açılamadı, tekrar deneyin",
        errorIcon,
      );
    } finally {
      openingChat.current = false;
    }
  };

  const submitJobApplication = async (job: Job) => {
    if (!job || !user.id) return;
    if (job.ownerId === user.id) {
      showToast("Kendi ilanına başvuramazsın", errorIcon);
      return;
    }
    const userId = user.id;
    if (!applications.some((a) => a.jobId === job.id)) {
      // Çift tıklamada ikinci istek gönderilmez.
      if (applyingJobIds.current.has(job.id)) return;
      applyingJobIds.current.add(job.id);
      try {
        const created = await applyToJob(job.id);
        touchData();
        setApplications((prev) => [created, ...prev.filter((a) => a.id !== created.id)]);
      } catch (err) {
        if (!(err instanceof AlreadyAppliedError)) {
          showToast(applicationErrorMessage(err, "Başvuru gönderilemedi, tekrar deneyin"), errorIcon);
          return;
        }
        // Başka bir cihazdan başvurulmuş; listeyi eşitle.
        loadUserData(userId, true);
      } finally {
        applyingJobIds.current.delete(job.id);
      }
      // "Başvurunuz İletildi" bildirimi veritabanı tetikleyicisiyle oluşur (0003).
      refreshNotifications(userId);
    }
    setActiveJob(job);
    setScreen("applicationSuccess");
    showToast("Başvurunuz gönderildi", <CheckCircle2 size={14} color="#FFFFFF" />);
  };

  const handleSendNotification = async (title: string, desc: string, target: string): Promise<boolean> => {
    try {
      const created = await sendSystemNotification({ title, body: desc, target: target || "all" });
      if (created.target === "all" || created.target === user.id) {
        touchData();
        setNotifications((prev) => [created, ...prev]);
      }
      showToast("Bildirim başarıyla yayınlandı!", <Bell size={14} color="#FFFFFF" />);
      return true;
    } catch {
      showToast("Bildirim gönderilemedi", errorIcon);
      return false;
    }
  };

  // Arayüzü hemen güncelle; kayıt başarısızsa okunmamış hâle geri al.
  const markRead = async (ids: number[]): Promise<boolean> => {
    if (!user.id || ids.length === 0) return true;
    const idSet = new Set(ids);
    touchData();
    setNotifications((prev) => prev.map((n) => (idSet.has(n.id) ? { ...n, unread: false } : n)));
    try {
      await markNotificationsRead(user.id, ids);
      return true;
    } catch {
      touchData();
      setNotifications((prev) => prev.map((n) => (idSet.has(n.id) ? { ...n, unread: true } : n)));
      return false;
    }
  };

  const markAllNotificationsRead = async () => {
    const ok = await markRead(notifications.filter((n) => n.unread).map((n) => n.id));
    if (ok) showToast("Tüm bildirimler okundu işaretlendi", <CheckCircle2 size={14} color="#FFFFFF" />);
    else showToast("Bildirimler güncellenemedi", errorIcon);
  };

  const handleAddJob = async (newJob: NewJob): Promise<boolean> => {
    try {
      const created = await createJob(newJob);
      touchData();
      setJobs((prev) => [created, ...prev]);
      showToast("Yeni iş ilanı yayına alındı!", <CheckCircle2 size={14} color="#FFFFFF" />);
      return true;
    } catch {
      showToast("İlan yayınlanamadı", errorIcon);
      return false;
    }
  };

  const handleDeleteJob = async (jobId: number) => {
    try {
      await deleteJob(jobId);
    } catch (err) {
      // 0013: iş/ödeme geçmişi olan ilan yönetici tarafından da silinemez; yayından kaldırılmalıdır.
      const e = err as { code?: string; message?: string } | null;
      showToast(e?.code === "22023" && e.message ? e.message : "İlan silinemedi", errorIcon);
      return;
    }
    touchData();
    setJobs((prev) => prev.filter((j) => j.id !== jobId));
    // Başvurular veritabanında "on delete cascade" ile silinir.
    setApplications((prev) => prev.filter((a) => a.jobId !== jobId));
    setFavorite(jobId, false);
    showToast("İlan silindi", <Trash2 size={14} color="#FFFFFF" />);
  };

  // assignmentId: Geçmiş İşlerim'deki iş kaydı. Değerlendirme işverenin profilinde kalıcı olarak görünür.
  const rateJob = async (assignmentId: number, data: JobRating): Promise<boolean> => {
    try {
      await submitReview(assignmentId, data.rating, data.review);
    } catch (err) {
      showToast(reviewErrorMessage(err, "Değerlendirme kaydedilemedi"), errorIcon);
      return false;
    }
    setJobRatings((prev) => ({ ...prev, [assignmentId]: data }));
    showToast("Değerlendirmen kaydedildi", <Star size={14} color="#FFFFFF" fill="#FFFFFF" />);
    return true;
  };

  const queueSearchOp = (op: () => Promise<unknown>) => {
    const next = searchOps.current.then(op, op);
    searchOps.current = next.catch(() => undefined);
    return next;
  };

  // Aynı arama (büyük/küçük harf ve boşluk farkı yok sayılır) üste taşınır; liste 15 ile sınırlı.
  const addSearchHistory = (raw: string) => {
    const query = raw.trim().replace(/\s+/g, " ").slice(0, 80);
    if (query.length < 2 || !user.id) return;
    const userId = user.id;
    const key = searchKey(query);
    searchVersion.current += 1;
    setSearchHistory((prev) => {
      const existing = prev.find((e) => searchKey(e.query) === key);
      return [{ id: existing?.id ?? -Date.now(), query }, ...prev.filter((e) => searchKey(e.query) !== key)].slice(0, MAX_SEARCH_HISTORY);
    });
    queueSearchOp(() => recordSearch(query))
      .then(() => refreshSearchHistory(userId))
      .catch(() => {
        // Geçmiş yalnızca bu oturumda kalır.
      });
  };

  const removeSearchEntry = (entry: SearchEntry) => {
    if (!user.id) return;
    const userId = user.id;
    searchVersion.current += 1;
    setSearchHistory((prev) => prev.filter((e) => searchKey(e.query) !== searchKey(entry.query)));
    queueSearchOp(async () => {
      // Geçici kayıt (id < 0) henüz sunucuda kesin id almamış olabilir: güncel listeden bulunur.
      const id = entry.id > 0 ? entry.id : (await listSearchHistory(userId)).find((e) => searchKey(e.query) === searchKey(entry.query))?.id;
      if (id) await deleteSearch(userId, id);
    }).catch(() => {
      showToast("Arama silinemedi", errorIcon);
      refreshSearchHistory(userId);
    });
  };

  // "Son aramaları sil": arayüz anında boşalır, kayıtlar veritabanından silinir.
  const clearAllSearches = () => {
    if (!user.id) return;
    const userId = user.id;
    searchVersion.current += 1;
    setSearchHistory([]);
    queueSearchOp(() => clearSearchHistory(userId)).catch(() => {
      showToast("Son aramalar silinemedi", errorIcon);
      refreshSearchHistory(userId);
    });
  };

  const requestLocation = async () => {
    if (locating) return;
    setLocating(true);
    try {
      setDeviceLocation(await requestDeviceLocation());
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Konum alınamadı", errorIcon);
    } finally {
      setLocating(false);
    }
  };

  // İş gününü .ics dosyası olarak indirir; takvim uygulaması etkinliği eklemeyi önerir.
  // İlan yayından kalkmış olabileceği için akıştaki listede yoksa tek ilan sorgulanır (başvuran görebilir).
  const addToCalendar = async (app: Application) => {
    try {
      const job = jobs.find((j) => j.id === app.jobId) ?? (await getJob(app.jobId));
      const start = job?.startsAt ? new Date(job.startsAt) : null;
      if (!job || !start) {
        showToast("Bu ilanda takvime eklenecek tarih bilgisi yok", errorIcon);
        return;
      }
      const end = job.endsAt ? new Date(job.endsAt) : new Date(start.getTime() + 8 * 3600_000);
      downloadIcs(
        {
          uid: `job-${job.id}-app-${app.id}@isimhazir`,
          title: `${job.title} · ${job.company}`,
          location: job.location,
          description: `${job.hours} · ${job.pay}`,
          start,
          end,
        },
        `is-gunu-${job.id}.ics`,
      );
      showToast("Takvim dosyası indirildi; açarak etkinliği ekleyebilirsin", <CalendarPlus size={14} color="#FFFFFF" />);
    } catch {
      showToast("Takvim dosyası oluşturulamadı", errorIcon);
    }
  };

  // Arayüzü hemen güncelle, ardından kaydet; kayıt başarısızsa sunucudaki hâle dön.
  const saveProfile = async (patch: ProfilePatch): Promise<boolean> => {
    const id = user.id;
    if (!id) return false;
    applyUser((prev) => ({ ...prev, ...patch }));
    try {
      await updateProfile(id, patch);
      return true;
    } catch (err) {
      showToast(birthDateErrorMessage(err) ?? "Değişiklik kaydedilemedi", errorIcon);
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

  // 0014: kayıtlı IBAN gerekir; çekim kaydedilir (simülasyon).
  const withdrawUserBalance = async (): Promise<boolean> => {
    try {
      await withdrawBalance();
      applyUser((prev) => ({ ...prev, balance: 0 }));
      return true;
    } catch (err) {
      showToast(payoutErrorMessage(err, "Para aktarılamadı"), errorIcon);
      return false;
    }
  };

  // Yalnızca bekleyen başvuru geri çekilir; işverene bildirim gider (0014).
  const withdrawMyApplication = async (app: Application) => {
    if (withdrawingIds.has(app.id)) return;
    const epoch = sessionEpoch.current;
    setWithdrawingIds((prev) => new Set(prev).add(app.id));
    try {
      await withdrawApplication(app.id);
      if (sessionEpoch.current !== epoch) return;
      touchData();
      setApplications((prev) => prev.filter((a) => a.id !== app.id));
      showToast("Başvurun geri çekildi", <CheckCircle2 size={14} color="#FFFFFF" />);
    } catch (err) {
      if (sessionEpoch.current !== epoch) return;
      showToast(applicationErrorMessage(err, "Başvuru geri çekilemedi, tekrar deneyin"), errorIcon);
      if (user.id) loadUserData(user.id, true);
    } finally {
      setWithdrawingIds((prev) => {
        const next = new Set(prev);
        next.delete(app.id);
        return next;
      });
    }
  };

  const updateUser = async (patch: ProfileFormValues): Promise<boolean> => {
    const { email, headline, location, birthDate, ...rest } = patch;
    // Unvan/konum yalnızca değiştiyse gönderilir (0008 çalıştırılmamış veritabanında diğer alanlar yine kaydedilsin).
    const fields: ProfilePatch = { ...rest };
    if (headline.trim() !== user.headline) fields.headline = headline.trim().slice(0, 80);
    if (location.trim() !== user.location) fields.location = location.trim().slice(0, 80);
    // Doğum tarihi yalnızca değiştiyse gönderilir; boşaltılamaz, 18 yaş altına veya ileri tarihe çekilemez.
    const nextBirthDate = birthDate.trim();
    if (nextBirthDate !== (user.birthDate ?? "")) {
      const issue = birthDateIssue(nextBirthDate);
      if (issue) {
        showToast(birthDateIssueMessage(issue), errorIcon);
        return false;
      }
      fields.birthDate = nextBirthDate;
    }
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
    // Yönetici hangi giriş ekranını seçtiyse o modda açılır.
    if (profile.role === "admin") safeSetItem(MODE_STORAGE_KEY, loginType);
    applyUser(profile);
    setScreen(homeScreenFor(profile));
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

  // Hesap silindi (oturum da kapandı): oturum durumu temizlenir ve giriş ekranına dönülür.
  const handleAccountDeleted = () => {
    resetSessionState();
    setScreen("login");
    showToast("Hesabın ve tüm verilerin kalıcı olarak silindi", okIcon);
  };

  const navigate = (key: string) => {
    if (user.id) {
      refreshUser(user.id);
      loadUserData(user.id, true);
      refreshConversations(user.id);
      refreshOffers(user.id);
      refreshAssignments();
      refreshBlocks().catch(() => {
        // Eldeki liste kullanılır.
      });
    }
    if (key === "home") setScreen("workerHome");
    if (key === "jobs") setScreen("applications");
    if (key === "chat") setScreen("messages");
    if (key === "alerts") setScreen("notifications");
    if (key === "profile") {
      // Yeni gelen değerlendirmeler profil açılırken yenilenir.
      if (user.id) refreshReviews(user.id);
      setScreen("profile");
    }
  };

  const openSettingsItem = (key: string) => {
    const map: Record<string, string> = {
      edit: "settingsEditProfile",
      identity: "settingsIdentity",
      payment: "settingsPayment",
      support: "settingsSupport",
      blocked: "settingsBlocked",
    };
    if (key === "legal") setShowLegal(true);
    else if (map[key]) setScreen(map[key]);
  };

  const openNotification = (n: AppNotification) => {
    if (n.unread) markRead([n.id]);

    if (n.type === "chat") {
      setScreen("messages");
      return;
    }
    // "Yeni İş Daveti" → İşler > Gelen Teklifler
    if (n.type === "invitation") {
      if (user.id) refreshOffers(user.id);
      setApplicationsTab("offers");
      setScreen("applications");
      return;
    }
    if (n.type === "review") {
      if (user.id) refreshReviews(user.id);
      setScreen("profile");
      return;
    }
    if (n.type === "applications" || n.type === "work") {
      refreshAssignments();
      // İş takibi ve kabul bildirimleri "Onaylanan", diğerleri "Bekleyen" sekmesini açar.
      setApplicationsTab(n.type === "work" || n.title.includes("Kabul") ? "approved" : "pending");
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
        id="app-frame"
        className="relative w-full h-full overflow-hidden md:max-w-3xl md:rounded-3xl md:border md:shadow-xl"
        style={{ background: COLORS.bg, borderColor: COLORS.border }}
      >
        {screen === "splash" && <SplashScreen />}
        {screen === "onboarding" && <OnboardingScreen onStart={() => setScreen("userType")} />}
        {screen === "userType" && (
          <UserTypeScreen
            initial={loginType}
            onPick={(type) => {
              setLoginType(type);
              setScreen("login");
            }}
          />
        )}
        {screen === "login" && (
          <LoginScreen key={loginType} accountType={loginType} onBack={() => setScreen("userType")} onLogin={handleAuthSuccess} />
        )}
        {screen === "workerHome" && (
          <WorkerHomeScreen
            user={user}
            jobs={visibleJobs}
            loading={dataLoading}
            unreadCount={unreadNotifCount}
            messageCount={unreadMessageCount}
            onOpenJob={openJob}
            onNavigate={navigate}
            favorites={favorites}
            onToggleFavorite={toggleFavorite}
            onQuickApply={submitJobApplication}
            searchHistory={searchHistory}
            onAddSearchHistory={addSearchHistory}
            onRemoveSearch={removeSearchEntry}
            onClearSearches={clearAllSearches}
            userPoint={deviceLocation ?? geocodePlace(user.location)}
            usingDeviceLocation={!!deviceLocation}
            locating={locating}
            onRequestLocation={requestLocation}
            appliedJobIds={new Set(applications.map((a) => a.jobId))}
            onOpenModerator={() => setShowModeratorPanel(true)}
          />
        )}
        {screen === "jobDetail" && activeJob && (
          <JobDetailScreen
            job={activeJob}
            onBack={() => setScreen(jobBackScreen)}
            onApply={() => submitJobApplication(activeJob)}
            onMessage={() => messageEmployer(activeJob)}
            onBlocked={() => {
              setScreen(jobBackScreen);
              showToast("Kullanıcı engellendi", okIcon);
            }}
            applied={applications.some((a) => a.jobId === activeJob?.id)}
            isOwnJob={!!activeJob?.ownerId && activeJob.ownerId === user.id}
          />
        )}
        {screen === "applicationSuccess" && (
          <ApplicationSuccessScreen
            job={activeJob}
            onDone={() => setScreen("workerHome")}
            onGoApplications={() => {
              setApplicationsTab("pending");
              setScreen("applications");
            }}
          />
        )}
        {screen === "messages" && (
          <MessagesScreen
            conversations={visibleConversations}
            loading={conversationsLoading}
            error={conversationsError}
            onNavigate={navigate}
            onOpenChat={(c) => openChat(c)}
            unreadCount={unreadNotifCount}
            messageCount={unreadMessageCount}
          />
        )}
        {screen === "chatDetail" && activeChat && (
          <ChatDetailScreen
            key={activeChat.id}
            conversation={activeChat}
            userId={user.id}
            onBack={() => {
              refreshConversations(user.id);
              setScreen(chatBackScreen === "jobDetail" && activeJob ? "jobDetail" : "messages");
            }}
            onChanged={() => refreshConversations(user.id)}
            onError={(msg) => showToast(msg, errorIcon)}
          />
        )}
        {screen === "notifications" && (
          <NotificationsScreen
            notifications={notifications}
            unreadCount={unreadNotifCount}
            messageCount={unreadMessageCount}
            onNavigate={navigate}
            onOpenNotification={openNotification}
            onMarkAllRead={markAllNotificationsRead}
          />
        )}
        {screen === "applications" && (
          <ApplicationsScreen
            jobs={visibleJobs}
            applications={applications}
            unreadCount={unreadNotifCount}
            messageCount={unreadMessageCount}
            onNavigate={navigate}
            jobRatings={jobRatings}
            onRateJob={rateJob}
            favorites={favorites}
            onToggleFavorite={toggleFavorite}
            onOpenJob={(job: Job) => openJob(job, "applications")}
            onQuickApply={submitJobApplication}
            onAddToCalendar={addToCalendar}
            tab={applicationsTab}
            onTabChange={setApplicationsTab}
            offers={visibleOffers}
            offersLoading={offersLoading}
            offersError={offersError}
            busyOfferIds={busyOfferIds}
            onOpenOfferJob={(job: Job) => openJob(job, "applications")}
            onAcceptOffer={acceptOffer}
            onDeclineOffer={declineOffer}
            assignments={assignments}
            assignmentsLoading={assignmentsLoading}
            busyAssignmentIds={busyAssignmentIds}
            onCheckIn={checkInToWork}
            onCompleteWork={completeWork}
            onWithdrawApplication={withdrawMyApplication}
            withdrawingIds={withdrawingIds}
          />
        )}
        {screen === "profile" && (
          <WorkerProfileScreen
            user={user}
            skills={skills}
            isNewUser={isNewUser}
            unreadCount={unreadNotifCount}
            messageCount={unreadMessageCount}
            onPickAvatar={handleAvatarFile}
            onNavigate={navigate}
            onOpenSettings={() => setScreen("settings")}
            onOpenWallet={() => {
              // Bakiye ve işlem geçmişi pencere açılırken güncellenir.
              refreshUser(user.id);
              refreshAssignments();
              setShowWallet(true);
            }}
            completedJobsCount={completedAssignments(assignments).length}
            reviews={visibleReviews}
            reviewsLoading={myReviewsLoading}
            reviewsError={myReviewsError}
            showcasedBadgeIds={showcasedBadgeIds}
            onUpdateShowcase={updateShowcaseIds}
            onOpenModerator={() => setShowModeratorPanel(true)}
            onSwitchToEmployer={user.role === "admin" ? switchToEmployer : undefined}
          />
        )}
        {screen === "employer" && user.id && (
          <EmployerDashboard
            user={user}
            showToast={showToast}
            onSwitchToWorker={user.role === "admin" ? switchToWorker : undefined}
            onLogout={logout}
            onDeleteAccount={() => setShowDeleteAccount(true)}
            onJobsChanged={() => loadUserData(user.id, true)}
          />
        )}
        {screen === "settings" && (
          <SettingsScreen
            user={user}
            isDarkMode={isDarkMode}
            onToggleDarkMode={toggleDarkMode}
            onBack={() => setScreen("profile")}
            onLogout={logout}
            onDeleteAccount={() => setShowDeleteAccount(true)}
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
        {screen === "settingsPayment" && user.id && (
          <PaymentMethodsScreen userId={user.id} defaultHolder={user.name} onBack={() => setScreen("settings")} showToast={showToast} />
        )}
        {screen === "settingsSupport" && <SupportCenterScreen onBack={() => setScreen("settings")} />}
        {screen === "settingsBlocked" && (
          <BlockedUsersScreen onBack={() => setScreen("settings")} onToast={(msg, ok) => showToast(msg, ok ? okIcon : errorIcon)} />
        )}

        {showWallet && (
          <WalletModal
            user={user}
            onClose={() => setShowWallet(false)}
            onWithdrawBalance={withdrawUserBalance}
            onOpenPaymentMethods={() => {
              setShowWallet(false);
              setScreen("settingsPayment");
            }}
            showToast={showToast}
            payouts={paidPayouts(assignments)}
            payoutsLoading={assignmentsLoading}
          />
        )}

        {showModeratorPanel && (
          <ModeratorPanelModal
            currentUser={user}
            onClose={() => setShowModeratorPanel(false)}
            onSyncCurrentUser={applyUser}
            onSendSystemNotification={handleSendNotification}
            jobs={jobs}
            onAddJob={handleAddJob}
            onDeleteJob={handleDeleteJob}
            showToast={showToast}
          />
        )}

        {showLegal && <LegalSheet onClose={() => setShowLegal(false)} />}

        {showDeleteAccount && user.id && (
          <DeleteAccountSheet
            userId={user.id}
            email={user.email}
            onClose={() => setShowDeleteAccount(false)}
            onDeleted={handleAccountDeleted}
          />
        )}

        <Toast toast={toast} />
      </div>
    </div>
  );
}
