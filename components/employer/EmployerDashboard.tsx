import type React from "react";
import { useEffect, useRef, useState } from "react";
import { AlertTriangle, Bell, Briefcase, Building2, CheckCircle2, CreditCard, Inbox, LogOut, MessageCircle, RefreshCw, Repeat, Send, Star, Trash2, Users, X } from "lucide-react";
import type {
  AppNotification,
  ApplicationDecision,
  Business,
  BusinessInput,
  Conversation,
  IncomingApplication,
  Job,
  JobAssignment,
  JobPatch,
  JobRating,
  NewJob,
  PublicWorker,
  ShowToast,
  UserProfile,
} from "@/types";
import { COLORS } from "@/lib/theme";
import { createJob, deleteJob, jobErrorMessage, listMyPostedJobs, removeJobImages, setJobActive, updateJob } from "@/lib/services/jobs";
import { listIncomingApplications, updateApplicationStatus } from "@/lib/services/applications";
import { AlreadyInvitedError, invitationErrorMessage, listActiveWorkers, listSentInvitations, sendJobInvitation } from "@/lib/services/invitations";
import { isSchemaOutdatedError } from "@/lib/services/errors";
import { blockErrorMessage, isBlockedError, isHiddenUser, useBlocks } from "@/lib/services/blocks";
import { getOrCreateConversation, listConversations, subscribeToMessages } from "@/lib/services/messages";
import { businessErrorMessage, businessImageUrls, getBusinessByOwner, saveMyBusiness } from "@/lib/services/businesses";
import { listMyGivenReviews, reviewErrorMessage, submitReview } from "@/lib/services/reviews";
import { listMyNotifications, markNotificationsRead, subscribeToNotifications } from "@/lib/services/notifications";
import {
  assignmentErrorMessage,
  employerApproveWork,
  employerConfirmCheckIn,
  employerReportIssue,
  employerSendPayout,
  formatAmount,
  listMyAssignments,
} from "@/lib/services/assignments";
import { ChatDetailScreen } from "@/components/chat/ChatDetailScreen";
import { PayoutSheet } from "@/components/employer/PayoutSheet";
import { StatusBar } from "@/components/ui/StatusBar";
import { ApplicationsTab } from "@/components/employer/ApplicationsTab";
import { BusinessFormSheet } from "@/components/employer/BusinessFormSheet";
import { EmployerProfileTab } from "@/components/employer/EmployerProfileTab";
import { EmployerNotificationsSheet } from "@/components/employer/EmployerNotificationsSheet";
import { RatingModal } from "@/components/worker/RatingModal";
import { JobFormSheet } from "@/components/employer/JobFormSheet";
import { MessagesTab } from "@/components/employer/MessagesTab";
import { MyJobsTab } from "@/components/employer/MyJobsTab";
import { WorkersTab } from "@/components/employer/WorkersTab";
import { font } from "@/components/employer/ui";
import { LegalSheet } from "@/components/legal/LegalSheet";

type Tab = "jobs" | "applications" | "workers" | "messages" | "profile";

const SCHEMA_HINT = "Veritabanı güncel değil: SQL Editor'de 0005 ve 0006 migration'larını çalıştırın.";

// Sık karşılaşılan sunucu hatalarını kullanıcıya anlaşılır şekilde açıklar.
function describeError(error: unknown, fallback: string): string {
  if (isSchemaOutdatedError(error)) return SCHEMA_HINT;
  if ((error as { code?: string } | null)?.code === "42501") return "Bu işlem için işveren hesabı gerekir.";
  return fallback;
}

const TAB_TITLES: Record<Tab, { title: string; subtitle: string }> = {
  jobs: { title: "İlanlarım", subtitle: "İlan aç, yayına al veya yayından kaldır" },
  applications: { title: "Başvurular", subtitle: "Başvuranları incele, onayla veya reddet" },
  workers: { title: "İşçiler & Davet", subtitle: "Sektörüne uygun işçileri bul ve davet et" },
  messages: { title: "Mesajlar", subtitle: "İşçilerle yazış, sorularını yanıtla" },
  profile: { title: "İşletme Profili", subtitle: "İşletmeni tanıt, fotoğraf ekle, yorumları gör" },
};

const BUSINESS_SCHEMA_HINT = "İşletme profili için SQL Editor'de 0012 migration'ını çalıştırın.";

const MESSAGES_SCHEMA_HINT = "Veritabanı güncel değil: SQL Editor'de 0007 migration'ını çalıştırın.";

// Alt navigasyon: işçi modundaki BottomNav ile aynı görünüm.
function EmployerBottomNav({
  active,
  onChange,
  pendingCount,
  messageCount,
}: {
  active: Tab;
  onChange: (t: Tab) => void;
  pendingCount: number;
  messageCount: number;
}) {
  const items: { key: Tab; label: string; icon: React.ElementType; badge?: number }[] = [
    { key: "jobs", label: "İlanlarım", icon: Briefcase },
    { key: "applications", label: "Başvurular", icon: Inbox, badge: pendingCount },
    { key: "workers", label: "İşçiler", icon: Users },
    { key: "messages", label: "Mesajlar", icon: MessageCircle, badge: messageCount },
    { key: "profile", label: "Profil", icon: Building2 },
  ];
  return (
    <div
      className="absolute bottom-0 left-0 right-0 flex justify-between px-3 py-2 border-t"
      style={{ background: COLORS.white, borderColor: COLORS.border, zIndex: 40, paddingBottom: "calc(0.5rem + env(safe-area-inset-bottom, 0px))" }}
    >
      {items.map((it) => {
        const isActive = active === it.key;
        const Icon = it.icon;
        return (
          <button
            key={it.key}
            onClick={() => onChange(it.key)}
            aria-current={isActive ? "page" : undefined}
            className="flex flex-col items-center gap-0.5 flex-1 cursor-pointer relative"
            style={{ color: isActive ? COLORS.primary : COLORS.textLight }}
          >
            <div className="relative">
              <Icon size={20} strokeWidth={isActive ? 2.4 : 2} />
              {it.badge && it.badge > 0 ? (
                <span
                  className="absolute -top-1.5 -right-2 min-w-[15px] h-[15px] px-1 rounded-full flex items-center justify-center"
                  style={{ background: "#EF4444", color: "#FFFFFF", fontFamily: "Poppins", fontWeight: 700, fontSize: 9 }}
                >
                  {it.badge > 9 ? "9+" : it.badge}
                </span>
              ) : null}
            </div>
            <span style={{ fontFamily: "Poppins", fontSize: 10, fontWeight: isActive ? 600 : 500 }}>{it.label}</span>
          </button>
        );
      })}
    </div>
  );
}

export function EmployerDashboard({
  user,
  showToast,
  onSwitchToWorker,
  onLogout,
  onDeleteAccount,
  onJobsChanged,
}: {
  user: UserProfile;
  showToast: ShowToast;
  // Yalnızca yöneticiler iki mod arasında geçebilir.
  onSwitchToWorker?: () => void;
  onLogout: () => void;
  onDeleteAccount: () => void;
  // İşçi akışındaki ilan listesinin yenilenmesi için.
  onJobsChanged: () => void;
}) {
  const [tab, setTab] = useState<Tab>("jobs");
  const [showLegal, setShowLegal] = useState(false);
  const [jobs, setJobs] = useState<Job[]>([]);
  const [applications, setApplications] = useState<IncomingApplication[]>([]);
  const [invitations, setInvitations] = useState<Set<string>>(new Set());
  const [workers, setWorkers] = useState<PublicWorker[]>([]);
  const [loading, setLoading] = useState(true);
  const [workersLoading, setWorkersLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [busyIds, setBusyIds] = useState<Set<number>>(new Set());
  const [loadError, setLoadError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [conversationsLoading, setConversationsLoading] = useState(true);
  const [conversationsError, setConversationsError] = useState<string | null>(null);
  const [activeChat, setActiveChat] = useState<Conversation | null>(null);
  // Onaylanan başvuruların iş takibi (0011); anahtar: başvuru id'si.
  const [assignments, setAssignments] = useState<JobAssignment[]>([]);
  const [assignmentBusyIds, setAssignmentBusyIds] = useState<Set<number>>(new Set());
  const [payoutTarget, setPayoutTarget] = useState<JobAssignment | null>(null);
  // Tek işletme profili (0012): ilanlar bu işletme adına açılır.
  const [business, setBusiness] = useState<Business | null>(null);
  const [businessLoading, setBusinessLoading] = useState(true);
  const [businessError, setBusinessError] = useState<string | null>(null);
  const [showBusinessForm, setShowBusinessForm] = useState(false);
  // İşverenin işçilere verdiği değerlendirmeler; anahtar: iş kaydı id'si.
  const [givenReviews, setGivenReviews] = useState<Record<number, JobRating>>({});
  const [rateTarget, setRateTarget] = useState<JobAssignment | null>(null);
  const [reviewsReloadKey, setReviewsReloadKey] = useState(0);
  // Bildirimler: işe geliş, teslim, başvuru, değerlendirme ve duyurular (notifications tablosu).
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [notificationsLoading, setNotificationsLoading] = useState(true);
  const [notificationsError, setNotificationsError] = useState<string | null>(null);
  const [showNotifications, setShowNotifications] = useState(false);
  const notificationsVersion = useRef(0);
  // Düzenlenen ilan (0015).
  const [editingJob, setEditingJob] = useState<Job | null>(null);
  const assignmentsVersion = useRef(0);
  const conversationsVersion = useRef(0);
  const openingChat = useRef(false);
  const workersRequested = useRef(false);
  const togglingIds = useRef(new Set<number>());

  const errorIcon = <X size={14} color="#FFFFFF" />;
  const okIcon = <CheckCircle2 size={14} color="#FFFFFF" />;

  // Engellenen (veya seni engelleyen) işçilerin kartları ve konuşmaları anında gizlenir (0020).
  const blocks = useBlocks();
  const visibleWorkers = blocks.hidden.size ? workers.filter((w) => !isHiddenUser(blocks, w.id)) : workers;
  const visibleConversations = blocks.hidden.size ? conversations.filter((c) => !isHiddenUser(blocks, c.otherId)) : conversations;

  useEffect(() => {
    let cancelled = false;
    // Parçalar birbirinden bağımsız yüklenir; biri hata verirse diğerleri yine gösterilir.
    Promise.allSettled([listMyPostedJobs(user.id), listIncomingApplications(), listSentInvitations(user.id)]).then(
      ([jobsResult, appsResult, sentResult]) => {
        if (cancelled) return;
        if (jobsResult.status === "fulfilled") setJobs(jobsResult.value);
        if (appsResult.status === "fulfilled") setApplications(appsResult.value);
        if (sentResult.status === "fulfilled") setInvitations(new Set(sentResult.value.map((i) => `${i.job_id}:${i.worker_id}`)));

        const failures = [jobsResult, appsResult, sentResult].filter((r): r is PromiseRejectedResult => r.status === "rejected");
        if (failures.length > 0) {
          const message = failures.some((f) => isSchemaOutdatedError(f.reason))
            ? SCHEMA_HINT
            : "Bazı işveren verileri yüklenemedi. Bağlantını kontrol edip tekrar dene.";
          setLoadError(message);
          showToast("İşveren verileri yüklenemedi", errorIcon);
        }
        setLoading(false);
      },
    );
    return () => {
      cancelled = true;
    };
    // Pano açılırken ve "Tekrar dene" ile yüklenir.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user.id, reloadKey]);

  // İşletme ve verilen değerlendirmeler ayrı yüklenir: 0012 çalıştırılmamışsa diğer sekmeler etkilenmez.
  useEffect(() => {
    let cancelled = false;
    getBusinessByOwner(user.id)
      .then((b) => {
        if (cancelled) return;
        setBusiness(b);
        setBusinessError(null);
      })
      .catch((err) => {
        if (!cancelled) setBusinessError(isSchemaOutdatedError(err) ? BUSINESS_SCHEMA_HINT : "İşletme profili yüklenemedi.");
      })
      .finally(() => {
        if (!cancelled) setBusinessLoading(false);
      });
    listMyGivenReviews(user.id)
      .then((given) => {
        if (!cancelled) setGivenReviews(given);
      })
      .catch(() => {
        // Değerlendirme alanı boş görünür.
      });
    return () => {
      cancelled = true;
    };
  }, [user.id]);

  const refreshNotifications = () => {
    const version = ++notificationsVersion.current;
    listMyNotifications(user.id)
      .then((next) => {
        if (notificationsVersion.current !== version) return;
        setNotifications(next);
        setNotificationsError(null);
      })
      .catch(() => {
        if (notificationsVersion.current === version) setNotificationsError("Bildirimler yüklenemedi. Bağlantını kontrol et.");
      })
      .finally(() => {
        if (notificationsVersion.current === version) setNotificationsLoading(false);
      });
  };


  // Arayüzü hemen güncelle; kayıt başarısızsa okunmamış hâle geri al.
  const markNotificationsAsRead = async (ids: number[]) => {
    if (ids.length === 0) return;
    const idSet = new Set(ids);
    notificationsVersion.current += 1;
    setNotifications((prev) => prev.map((n) => (idSet.has(n.id) ? { ...n, unread: false } : n)));
    try {
      await markNotificationsRead(user.id, ids);
    } catch {
      setNotifications((prev) => prev.map((n) => (idSet.has(n.id) ? { ...n, unread: true } : n)));
      showToast("Bildirimler güncellenemedi", errorIcon);
    }
  };

  // Bildirime dokununca ilgili sekme açılır.
  const openNotification = (n: AppNotification) => {
    if (n.unread) markNotificationsAsRead([n.id]);
    setShowNotifications(false);
    if (n.type === "review") changeTab("profile");
    else if (n.type === "work" || n.type === "applications") changeTab("applications");
    else if (n.type === "chat") changeTab("messages");
  };

  // Mesajlar ayrı yüklenir: 0007 çalıştırılmamışsa yalnızca Mesajlar sekmesi etkilenir.
  const refreshConversations = () => {
    const version = ++conversationsVersion.current;
    listConversations(user.id)
      .then((next) => {
        if (conversationsVersion.current !== version) return;
        setConversations(next);
        setConversationsError(null);
      })
      .catch((err) => {
        if (conversationsVersion.current !== version) return;
        setConversationsError(isSchemaOutdatedError(err) ? MESSAGES_SCHEMA_HINT : "Bağlantını kontrol edip tekrar dene.");
      })
      .finally(() => {
        if (conversationsVersion.current === version) setConversationsLoading(false);
      });
  };

  // Açılışta yükle; yeni mesaj geldikçe liste ve rozet yenilensin.
  useEffect(() => {
    refreshConversations();
    let unsubscribe = () => {};
    try {
      unsubscribe = subscribeToMessages(refreshConversations);
    } catch {
      // Realtime kullanılamıyorsa sekme geçişlerindeki yenileme yeterli.
    }
    return () => {
      conversationsVersion.current += 1;
      unsubscribe();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user.id]);

  // Başvurular / İşçiler kartlarından işçiyle sohbet başlatır (varsa mevcut sohbeti açar).
  const startChat = async (worker: Pick<PublicWorker, "id" | "name">, jobId: number | null) => {
    if (openingChat.current) return;
    openingChat.current = true;
    try {
      const chat = await getOrCreateConversation({ userId: user.id, jobId, workerId: worker.id, employerId: user.id });
      setActiveChat(chat);
    } catch (err) {
      const code = (err as { code?: string } | null)?.code;
      showToast(
        isBlockedError(err)
          ? blockErrorMessage(err, `${worker.name} ile mesajlaşamazsın`)
          : isSchemaOutdatedError(err)
          ? "Mesajlaşma için 0007 migration'ı gerekli"
          : code === "42501"
            ? `${worker.name} ile sohbet başlatılamıyor`
            : "Sohbet açılamadı, tekrar deneyin",
        errorIcon,
      );
    } finally {
      openingChat.current = false;
    }
  };

  const retryLoad = () => {
    setLoadError(null);
    setLoading(true);
    setReloadKey((k) => k + 1);
  };

  const loadWorkers = () => {
    if (workersRequested.current) return;
    workersRequested.current = true;
    listActiveWorkers()
      .then(setWorkers)
      .catch((err) => {
        workersRequested.current = false;
        showToast(describeError(err, "İşçiler yüklenemedi"), errorIcon);
      })
      .finally(() => setWorkersLoading(false));
  };

  // İş kayıtları ayrı yüklenir: 0011 çalıştırılmamışsa yalnızca iş takibi paneli görünmez.
  const refreshAssignments = () => {
    const version = ++assignmentsVersion.current;
    listMyAssignments()
      .then((next) => {
        if (assignmentsVersion.current === version) setAssignments(next.filter((a) => a.viewerRole === "employer"));
      })
      .catch(() => {
        // Eldeki veriyle devam edilir.
      });
  };

  useEffect(() => {
    refreshAssignments();
    return () => {
      assignmentsVersion.current += 1;
    };
  }, [user.id]);

  // Açılışta yüklenir; yeni bildirim Realtime ile anında gelir (0015). Realtime kapalıysa 60 sn'lik yedek yenileme.
  // Başvuru/iş kaydı değişiklikleri bildirim ürettiği için aynı olayla başvuru ve iş takibi listeleri de yenilenir.
  useEffect(() => {
    let active = true;
    refreshNotifications();
    const timer = setInterval(refreshNotifications, 60_000);
    let unsubscribe = () => {};
    try {
      unsubscribe = subscribeToNotifications(user.id, (n) => {
        if (!active) return;
        refreshNotifications();
        if (n.type === "applications" || n.type === "work" || n.type === "review") {
          listIncomingApplications()
            .then((next) => {
              if (active) setApplications(next);
            })
            .catch(() => {
              // Eldeki veriyle devam edilir.
            });
          refreshAssignments();
        }
        // "Kontenjan Doldu": ilan otomatik kapandı, ilan listesi de yenilenir.
        if (n.title.includes("Kontenjan")) {
          listMyPostedJobs(user.id)
            .then((next) => {
              if (active) setJobs(next);
            })
            .catch(() => {
              // Eldeki veriyle devam edilir.
            });
        }
        if (n.type === "review") setReviewsReloadKey((k) => k + 1);
      });
    } catch {
      // Realtime kullanılamıyorsa yedek yenileme yeterli.
    }
    return () => {
      active = false;
      notificationsVersion.current += 1;
      clearInterval(timer);
      unsubscribe();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user.id]);

  // Ortak akış: sunucu fonksiyonunu çağır, başarılıysa listeyi yenile. Doğrulama hataları olduğu gibi gösterilir.
  const runAssignmentAction = async (a: JobAssignment, action: () => Promise<unknown>, success: string, icon: React.ReactNode = okIcon) => {
    if (assignmentBusyIds.has(a.id)) return false;
    setAssignmentBusyIds((prev) => new Set(prev).add(a.id));
    try {
      await action();
      showToast(success, icon);
      return true;
    } catch (err) {
      showToast(assignmentErrorMessage(err, "İşlem tamamlanamadı, tekrar deneyin"), errorIcon);
      return false;
    } finally {
      setAssignmentBusyIds((prev) => {
        const next = new Set(prev);
        next.delete(a.id);
        return next;
      });
      refreshAssignments();
    }
  };

  const assignmentActions = {
    confirmCheckIn: (a: JobAssignment) => runAssignmentAction(a, () => employerConfirmCheckIn(a.id), `${a.workerName} için işe geliş onaylandı`),
    approve: (a: JobAssignment) => runAssignmentAction(a, () => employerApproveWork(a.id), "İş onaylandı, transfer kilidi açıldı"),
    reportIssue: (a: JobAssignment, note: string) =>
      runAssignmentAction(a, () => employerReportIssue(a.id, note), "Sorun bildirildi, transfer kilitlendi", <AlertTriangle size={14} color="#FFFFFF" />),
    openPayout: (a: JobAssignment) => setPayoutTarget(a),
    rate: (a: JobAssignment) => setRateTarget(a),
  };

  const rateWorker = async (a: JobAssignment, rating: number, comment: string) => {
    try {
      await submitReview(a.id, rating, comment);
    } catch (err) {
      showToast(reviewErrorMessage(err, "Değerlendirme kaydedilemedi"), errorIcon);
      return;
    }
    setGivenReviews((prev) => ({ ...prev, [a.id]: { rating, review: comment.trim() } }));
    setRateTarget(null);
    showToast(`${a.workerName} değerlendirildi`, <Star size={14} color="#FFFFFF" fill="#FFFFFF" />);
  };

  // İlan açmak için önce işletme profili gerekir.
  const openJobForm = () => {
    if (businessError) {
      showToast(businessError, errorIcon);
      return;
    }
    if (!business) {
      showToast("Önce işletme profilini oluştur", <Building2 size={14} color="#FFFFFF" />);
      setShowBusinessForm(true);
      return;
    }
    setShowForm(true);
  };

  const handleSaveBusiness = async (input: BusinessInput): Promise<boolean> => {
    const isNew = !business;
    try {
      const savedBusiness = await saveMyBusiness(business, input);
      setBusiness(savedBusiness);
    } catch (err) {
      showToast(isSchemaOutdatedError(err) ? BUSINESS_SCHEMA_HINT : businessErrorMessage(err, "İşletme kaydedilemedi"), errorIcon);
      return false;
    }
    showToast(isNew ? "İşletme profilin oluşturuldu" : "İşletme profili güncellendi", okIcon);
    // Ad/konum değişikliği yayındaki ilanlara da yansır (veritabanı tetikleyicisi).
    if (!isNew) {
      listMyPostedJobs(user.id)
        .then(setJobs)
        .catch(() => {
          // Eldeki veriyle devam edilir.
        });
      onJobsChanged();
    }
    return true;
  };

  const sendPayout = (a: JobAssignment, cardId: number) =>
    runAssignmentAction(a, () => employerSendPayout(a.id, cardId), `${formatAmount(a.amount)} ${a.workerName} adlı işçiye gönderildi`, <CreditCard size={14} color="#FFFFFF" />);

  const changeTab = (next: Tab) => {
    setTab(next);
    if (next === "workers") loadWorkers();
    if (next === "messages") refreshConversations();
    if (next === "profile") setReviewsReloadKey((k) => k + 1);
    refreshNotifications();
    // Yeni başvurular ve iş durumları için sessiz yenileme.
    if (next === "applications") {
      listIncomingApplications()
        .then(setApplications)
        .catch(() => {
          // Eldeki veriyle devam edilir.
        });
      refreshAssignments();
    }
  };

  const handleCreate = async (newJob: NewJob): Promise<boolean> => {
    try {
      const created = await createJob(newJob);
      setJobs((prev) => [created, ...prev]);
      onJobsChanged();
      showToast("İlanın yayına alındı!", okIcon);
      return true;
    } catch (err) {
      showToast(describeError(err, "İlan yayınlanamadı"), errorIcon);
      return false;
    }
  };

  // Arayüzü hemen güncelle; kayıt başarısızsa geri al.
  const handleToggleActive = async (job: Job, active: boolean) => {
    if (togglingIds.current.has(job.id)) return;
    togglingIds.current.add(job.id);
    setJobs((prev) => prev.map((j) => (j.id === job.id ? { ...j, isActive: active } : j)));
    try {
      await setJobActive(job.id, active);
      onJobsChanged();
      showToast(active ? "İlan tekrar yayında" : "İlan yayından kaldırıldı", okIcon);
    } catch (err) {
      setJobs((prev) => prev.map((j) => (j.id === job.id ? { ...j, isActive: !active } : j)));
      // 0015: kontenjanı dolu veya tarihi geçmiş ilan yayına alınamaz; sunucu mesajı gösterilir.
      showToast(jobErrorMessage(err, "İlan güncellenemedi"), errorIcon);
    } finally {
      togglingIds.current.delete(job.id);
    }
  };

  const handleUpdate = async (job: Job, patch: JobPatch): Promise<boolean> => {
    try {
      const updated = await updateJob(job.id, patch);
      setJobs((prev) => prev.map((j) => (j.id === job.id ? updated : j)));
      onJobsChanged();
      showToast("İlan güncellendi", okIcon);
      return true;
    } catch (err) {
      showToast(jobErrorMessage(err, "İlan güncellenemedi"), errorIcon);
      return false;
    }
  };

  // İş kaydı olan ilan silinmez (0013): iş/ödeme geçmişi korunur, ilan yalnızca yayından kaldırılır.
  const closeInsteadOfDelete = async (job: Job) => {
    if (job.isActive) await handleToggleActive(job, false);
    showToast("Bu ilanda iş ve ödeme geçmişi olduğu için silinmedi; kayıtlar korunuyor", <AlertTriangle size={14} color="#FFFFFF" />);
  };

  const handleDelete = async (job: Job) => {
    if (historyJobIds.has(job.id)) {
      await closeInsteadOfDelete(job);
      return;
    }
    try {
      await deleteJob(job.id);
    } catch (err) {
      // Sunucu, ekranda henüz görünmeyen bir iş kaydı nedeniyle reddettiyse ilan kapatılır.
      if ((err as { hint?: string } | null)?.hint === "job_has_assignments") {
        refreshAssignments();
        await closeInsteadOfDelete(job);
        return;
      }
      showToast("İlan silinemedi", errorIcon);
      return;
    }
    setJobs((prev) => prev.filter((j) => j.id !== job.id));
    // Başvuru ve davetler veritabanında "on delete cascade" ile silinir.
    setApplications((prev) => prev.filter((a) => a.jobId !== job.id));
    setInvitations((prev) => new Set([...prev].filter((key) => !key.startsWith(`${job.id}:`))));
    // İşletme görselleri (ör. ilan kapağı olarak kullanılan işletme kapağı) depoda kalır.
    const keep = new Set(businessImageUrls(business));
    const images = [job.coverImageUrl, ...job.galleryUrls].filter((u): u is string => !!u && !keep.has(u));
    removeJobImages(images).catch(() => {
      // En iyi çaba; kalan dosya uygulamayı etkilemez.
    });
    onJobsChanged();
    showToast("İlan silindi", <Trash2 size={14} color="#FFFFFF" />);
  };

  const handleDecide = async (app: IncomingApplication, decision: ApplicationDecision): Promise<boolean> => {
    if (busyIds.has(app.id)) return false;
    setBusyIds((prev) => new Set(prev).add(app.id));
    try {
      await updateApplicationStatus(app.id, decision);
      setApplications((prev) => prev.map((a) => (a.id === app.id ? { ...a, status: decision } : a)));
      // Onayda iş kaydı veritabanı tetikleyicisiyle açılır (0011).
      if (decision === "approved") {
        refreshAssignments();
        // Kontenjan dolduysa ilan otomatik kapanır (0015): ilan listesi de yenilenir.
        listMyPostedJobs(user.id)
          .then(setJobs)
          .catch(() => {
            // Eldeki veriyle devam edilir.
          });
      }
      showToast(decision === "approved" ? `${app.worker.name} onaylandı` : "Başvuru reddedildi", decision === "approved" ? okIcon : errorIcon);
      return true;
    } catch (err) {
      // 0013: yalnızca bekleyen başvuru onaylanır/reddedilir; sunucu mesajı olduğu gibi gösterilir.
      const e = err as { code?: string; message?: string } | null;
      showToast(e?.code === "22023" && e.message ? e.message : "Başvuru güncellenemedi", errorIcon);
      listIncomingApplications()
        .then(setApplications)
        .catch(() => {
          // Eldeki veriyle devam edilir.
        });
      return false;
    } finally {
      setBusyIds((prev) => {
        const next = new Set(prev);
        next.delete(app.id);
        return next;
      });
    }
  };

  const handleInvite = async (job: Job, worker: PublicWorker, message: string): Promise<boolean> => {
    const key = `${job.id}:${worker.id}`;
    try {
      await sendJobInvitation({ jobId: job.id, workerId: worker.id, message });
      setInvitations((prev) => new Set(prev).add(key));
      showToast(`${worker.name} davet edildi`, <Send size={14} color="#FFFFFF" />);
      return true;
    } catch (err) {
      if (err instanceof AlreadyInvitedError) {
        setInvitations((prev) => new Set(prev).add(key));
        showToast("Bu işçi bu ilana zaten davet edilmiş", okIcon);
        return true;
      }
      showToast(invitationErrorMessage(err, "send"), errorIcon);
      return false;
    }
  };

  // Onaylanmış başvurusu veya iş kaydı olan ilanlar (silinemez).
  const historyJobIds = new Set<number>([
    ...assignments.map((a) => a.jobId),
    ...applications.filter((a) => a.status === "approved").map((a) => a.jobId),
  ]);
  const pendingCount = applications.filter((a) => a.status !== "approved" && a.status !== "rejected").length;
  const unreadMessageCount = visibleConversations.reduce((sum, c) => sum + c.unreadCount, 0);
  const unreadNotificationCount = notifications.filter((n) => n.unread).length;
  const activeJobs = jobs.filter((j) => j.isActive);
  const { title, subtitle } = TAB_TITLES[tab];

  return (
    <div className="w-full h-full flex flex-col relative" style={{ background: COLORS.bg }}>
      <StatusBar />
      <div className="px-6 pt-3 flex items-center justify-between gap-3">
        <div className="min-w-0">
          <div className="flex items-center gap-1.5">
            <span style={font(700, 18)}>{title}</span>
            <span className="px-2 py-0.5 rounded-full flex-shrink-0" style={{ background: "rgba(249,115,22,0.14)", ...font(700, 9, COLORS.accent) }}>
              İŞVEREN
            </span>
          </div>
          <div className="truncate" style={font(400, 12, COLORS.muted)}>
            {subtitle}
          </div>
        </div>
        <div className="flex items-center gap-2 flex-shrink-0">
          {onSwitchToWorker && (
            <button
              onClick={onSwitchToWorker}
              title="İşçi moduna geç"
              className="h-9 px-3 rounded-full flex items-center gap-1.5 cursor-pointer border"
              style={{ background: COLORS.white, borderColor: COLORS.border }}
            >
              <Repeat size={14} color={COLORS.primary} />
              <span style={font(600, 11, COLORS.primary)}>İşçi Modu</span>
            </button>
          )}
          <button
            onClick={() => {
              refreshNotifications();
              setShowNotifications(true);
            }}
            title="Bildirimler"
            aria-label={unreadNotificationCount ? `Bildirimler, ${unreadNotificationCount} okunmamış` : "Bildirimler"}
            className="relative w-9 h-9 rounded-full flex items-center justify-center cursor-pointer border"
            style={{ background: COLORS.white, borderColor: COLORS.border }}
          >
            <Bell size={15} color={COLORS.secondary} />
            {unreadNotificationCount > 0 && (
              <span
                className="absolute -top-1 -right-1 min-w-[16px] h-[16px] px-1 rounded-full flex items-center justify-center"
                style={{ background: "#EF4444", color: "#FFFFFF", fontFamily: "Poppins", fontWeight: 700, fontSize: 9 }}
              >
                {unreadNotificationCount > 9 ? "9+" : unreadNotificationCount}
              </span>
            )}
          </button>
          <button
            onClick={onLogout}
            title="Çıkış Yap"
            aria-label="Çıkış Yap"
            className="w-9 h-9 rounded-full flex items-center justify-center cursor-pointer border"
            style={{ background: COLORS.white, borderColor: COLORS.border }}
          >
            <LogOut size={15} color="#EF4444" />
          </button>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto px-6 mt-4 pb-24">
        {loadError && (
          <div
            role="alert"
            className="mb-3.5 rounded-2xl border p-3.5 flex items-start gap-2.5"
            style={{ background: "rgba(239,68,68,0.06)", borderColor: "#FECACA" }}
          >
            <AlertTriangle size={16} color="#EF4444" className="flex-shrink-0 mt-0.5" />
            <div className="flex-1 min-w-0" style={{ ...font(500, 12, "#EF4444"), lineHeight: 1.5 }}>
              {loadError}
            </div>
            <button onClick={retryLoad} className="flex items-center gap-1 flex-shrink-0 cursor-pointer" style={font(600, 11, COLORS.primary)}>
              <RefreshCw size={12} /> Tekrar dene
            </button>
          </div>
        )}
        {tab === "jobs" && (
          <MyJobsTab
            jobs={jobs}
            applications={applications}
            loading={loading}
            onCreate={openJobForm}
            onToggleActive={handleToggleActive}
            onDelete={handleDelete}
            onEdit={(job) => {
              if (!business) {
                showToast("Önce işletme profilini oluştur", <Building2 size={14} color="#FFFFFF" />);
                setShowBusinessForm(true);
                return;
              }
              setEditingJob(job);
            }}
            historyJobIds={historyJobIds}
            onOpenApplications={() => changeTab("applications")}
          />
        )}
        {tab === "applications" && (
          <ApplicationsTab
            applications={applications}
            loading={loading}
            busyIds={busyIds}
            onDecide={handleDecide}
            onMessage={(app) => startChat(app.worker, app.jobId)}
            assignments={assignments}
            assignmentBusyIds={assignmentBusyIds}
            assignmentActions={assignmentActions}
            givenReviews={givenReviews}
          />
        )}
        {tab === "workers" && (
          <WorkersTab
            workers={visibleWorkers}
            loading={workersLoading || loading}
            activeJobs={activeJobs}
            invitations={invitations}
            onInvite={handleInvite}
            onMessage={(worker) => startChat(worker, null)}
          />
        )}
        {tab === "messages" && (
          <MessagesTab conversations={visibleConversations} loading={conversationsLoading} error={conversationsError} onOpen={setActiveChat} />
        )}
        {tab === "profile" && (
          <EmployerProfileTab
            user={user}
            business={business}
            loading={businessLoading}
            error={businessError}
            reviewsReloadKey={reviewsReloadKey}
            onEdit={() => setShowBusinessForm(true)}
            onLogout={onLogout}
            onDeleteAccount={onDeleteAccount}
            onOpenLegal={() => setShowLegal(true)}
            showToast={showToast}
          />
        )}
      </div>

      <EmployerBottomNav active={tab} onChange={changeTab} pendingCount={pendingCount} messageCount={unreadMessageCount} />

      {payoutTarget && (
        <PayoutSheet
          key={payoutTarget.id}
          assignment={payoutTarget}
          userId={user.id}
          onClose={() => setPayoutTarget(null)}
          onSend={(cardId) => sendPayout(payoutTarget, cardId)}
          onError={(msg) => showToast(msg, errorIcon)}
        />
      )}

      {activeChat && (
        <div className="absolute inset-0" style={{ zIndex: 50 }}>
          <ChatDetailScreen
            key={activeChat.id}
            conversation={activeChat}
            userId={user.id}
            onBack={() => {
              setActiveChat(null);
              refreshConversations();
            }}
            onChanged={refreshConversations}
            onError={(msg) => showToast(msg, errorIcon)}
          />
        </div>
      )}

      {showForm && business && (
        <JobFormSheet ownerId={user.id} business={business} onClose={() => setShowForm(false)} onSubmit={handleCreate} showToast={showToast} />
      )}

      {editingJob && business && (
        <JobFormSheet
          key={editingJob.id}
          ownerId={user.id}
          business={business}
          job={editingJob}
          approvedCount={applications.filter((a) => a.jobId === editingJob.id && a.status === "approved").length}
          scheduleLocked={assignments.some((a) => a.jobId === editingJob.id)}
          onClose={() => setEditingJob(null)}
          onUpdate={(patch) => handleUpdate(editingJob, patch)}
          showToast={showToast}
        />
      )}

      {showLegal && <LegalSheet onClose={() => setShowLegal(false)} />}

      {showBusinessForm && (
        <BusinessFormSheet
          ownerId={user.id}
          business={business}
          defaultName={user.name}
          categoryLocked={!!business && jobs.some((j) => j.businessId === business.id)}
          onClose={() => setShowBusinessForm(false)}
          onSave={handleSaveBusiness}
          showToast={showToast}
        />
      )}

      {showNotifications && (
        <EmployerNotificationsSheet
          notifications={notifications}
          loading={notificationsLoading}
          error={notificationsError}
          onOpen={openNotification}
          onMarkAllRead={() => markNotificationsAsRead(notifications.filter((n) => n.unread).map((n) => n.id))}
          onClose={() => setShowNotifications(false)}
        />
      )}

      {rateTarget && (
        <RatingModal
          title={`${rateTarget.workerName} adlı çalışanı değerlendir`}
          subtitle={`${rateTarget.jobTitle} · ${rateTarget.jobDate}`}
          initial={givenReviews[rateTarget.id]}
          onClose={() => setRateTarget(null)}
          onSubmit={(stars, review) => rateWorker(rateTarget, stars, review)}
        />
      )}
    </div>
  );
}
