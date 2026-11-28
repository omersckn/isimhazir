import type React from "react";
import { ALL_BADGES } from "@/data/badges";
import type { AccountType, CardBrand, InvitationStatus, PayoutStatus, ReviewerRole } from "@/types/database";

export type { AccountType, CardBrand, InvitationStatus, PayoutStatus, ReviewerRole };

export type ToastState = { message: string; icon: React.ReactNode } | null;

export type ShowToast = (msg: string, icon?: React.ReactNode) => void;

export type JobRating = { rating: number; review: string };

export interface UserProfile {
  id: string;
  email: string;
  name: string;
  phone: string;
  role: "admin" | "worker";
  // Hangi deneyimin açılacağını belirler; yalnızca yönetici değiştirebilir.
  accountType: AccountType;
  avatar: string | null;
  // Kısa unvan/özet ve konum; işverenin İşçiler sekmesinde görünür.
  headline: string;
  location: string;
  // YYYY-MM-DD. 18 yaş altı veya ileri tarih olamaz (0019); eski hesaplarda null olabilir.
  birthDate: string | null;
  bio: string;
  skills: string[];
  unlockedBadgeIds: number[];
  showcasedBadgeIds: number[];
  verified: boolean;
  balance: number;
}

export type ProfilePatch = Partial<Omit<UserProfile, "id" | "email" | "accountType">>;

export interface Job {
  id: number;
  title: string;
  company: string;
  location: string;
  pay: string;
  rating: number;
  reviews: number;
  category: string;
  workType: string;
  distanceKm: number;
  hours: string;
  date: string;
  difficulty: string;
  description: string;
  // null: yönetici/örnek ilan.
  ownerId: string | null;
  coverImageUrl: string | null;
  galleryUrls: string[];
  isActive: boolean;
  // İlanın bağlı olduğu işletme (0012); yönetici/örnek ilanlarda null.
  businessId: number | null;
  // 0015: sıralama/süre kontrolü için gerçek zaman damgaları (date/hours okunabilir etiket olarak kalır).
  startsAt: string | null;
  endsAt: string | null;
  // Kişi sayısı; dolunca ilan otomatik yayından kalkar.
  capacity: number;
  latitude: number | null;
  longitude: number | null;
}

type JobExtras = "id" | "ownerId" | "isActive" | "coverImageUrl" | "galleryUrls" | "businessId" | "startsAt" | "endsAt" | "capacity" | "latitude" | "longitude";

export type NewJob = Omit<Job, JobExtras> & {
  coverImageUrl?: string | null;
  galleryUrls?: string[];
  startsAt?: string | null;
  endsAt?: string | null;
  capacity?: number;
};

// İlan düzenleme: firma/kategori/konum işletmeden gelir (0012), burada yer almaz.
export type JobPatch = Partial<
  Pick<Job, "title" | "description" | "pay" | "workType" | "hours" | "date" | "difficulty" | "startsAt" | "endsAt" | "capacity" | "isActive">
>;

export interface SearchEntry {
  id: number;
  query: string;
}

// İşverenin görebildiği herkese açık işçi bilgileri (telefon/e-posta/bakiye yok).
export interface PublicWorker {
  id: string;
  name: string;
  avatar: string | null;
  headline: string;
  location: string;
  bio: string;
  skills: string[];
  verified: boolean;
  badgeCount: number;
  // İşçinin profil vitrinine koyduğu rozetler
  showcasedBadgeIds: number[];
  completedJobs: number;
  // Kategori -> onaylanmış iş sayısı
  experience: Record<string, number>;
  appliedCategories: string[];
  memberSince: string;
}

export type ApplicationDecision = "approved" | "rejected";

export interface IncomingApplication {
  id: number;
  jobId: number;
  jobTitle: string;
  jobCategory: string;
  // Ham değer: "İnceleniyor" | "approved" | "rejected"
  status: string;
  date: string;
  worker: PublicWorker;
}

export interface Application {
  id: number;
  jobId: number;
  userId: string;
  title: string;
  company: string;
  date: string;
  // Arayüz etiketi: "İnceleniyor" | "Kabul Edildi" | "Reddedildi"
  status: string;
  // Veritabanı değeri: "İnceleniyor" | "approved" | "rejected"
  rawStatus: string;
}

export interface AppNotification {
  id: number;
  type: string;
  title: string;
  desc: string;
  time: string;
  // "all": herkese açık duyuru; aksi hâlde hedef kullanıcının id'si.
  target: string;
  unread: boolean;
  isSystem: boolean;
  company?: string;
}

// Konuşma listesi satırı; "other" görüntüleyenin karşısındaki taraftır.
export interface Conversation {
  id: number;
  jobId: number | null;
  jobTitle: string | null;
  workerId: string;
  employerId: string;
  otherId: string;
  // İşçi için ilanın firma adı (yoksa işverenin adı), işveren için işçinin adı.
  displayName: string;
  otherAvatar: string | null;
  lastMessage: string | null;
  lastMessageMine: boolean;
  lastMessageAt: string | null;
  // "14:32", "Dün", "12 Kasım"
  time: string;
  unreadCount: number;
}

export interface ChatMessage {
  id: number;
  conversationId: number;
  senderId: string;
  body: string;
  readAt: string | null;
  createdAt: string;
}

// İşçiye gelen iş daveti ("Gelen Teklifler").
export interface JobOffer {
  id: number;
  jobId: number;
  // Veritabanı değerleri: pending | accepted | declined
  status: InvitationStatus;
  message: string;
  // "Bugün", "Dün", "12 Kasım"
  date: string;
  // İlan yayından kaldırıldıysa işçi göremez (RLS): null.
  job: Job | null;
}

// Onaylanmış başvurunun anlaşma sonrası takibi: geliş, teslim, onay ve ödeme.
export interface JobAssignment {
  id: number;
  applicationId: number;
  jobId: number;
  jobTitle: string;
  jobCompany: string;
  jobLocation: string;
  jobHours: string;
  jobDate: string;
  workerId: string;
  workerName: string;
  workerAvatar: string | null;
  employerId: string;
  viewerRole: "worker" | "employer";
  // Yalnızca işveren görür; sahada işçiye verilir.
  checkInCode: string | null;
  checkedInAt: string | null;
  checkInVerifiedAt: string | null;
  workCompletedAt: string | null;
  workApprovedAt: string | null;
  issueNote: string | null;
  disputedAt: string | null;
  amount: number;
  payoutStatus: PayoutStatus;
  cardBrand: string | null;
  cardLast4: string | null;
  paidAt: string | null;
  payoutRef: string | null;
}

// İşverenin kayıtlı kartı: yalnızca marka, son 4 hane ve son kullanma tarihi.
export interface PaymentCard {
  id: number;
  brand: CardBrand;
  last4: string;
  holderName: string;
  expMonth: number;
  expYear: number;
}

// İşverenin tek işletmesi/mekânı (0012). İlanlar firma adı, sektör ve konumu buradan alır.
export interface Business {
  id: number;
  ownerId: string;
  name: string;
  // Serbest işletme türü: "Kafe", "Depo / Lojistik" vb.
  businessType: string;
  // Sektör/tema: ilan kategorilerinden biri (data/categories.ts).
  category: string;
  location: string;
  address: string;
  description: string;
  logoUrl: string | null;
  coverUrl: string | null;
  galleryUrls: string[];
  // 0015: mesafe hesabı için (il/ilçe eşleştirmesi veya cihaz konumu).
  latitude: number | null;
  longitude: number | null;
}

export type BusinessInput = Omit<Business, "id" | "ownerId">;

// Tamamlanan iş üzerinden karşılıklı puan ve yorum (0012).
export interface Review {
  id: number;
  assignmentId: number | null;
  reviewerId: string;
  // İşveren yorumlarında işletme adı/logosu.
  reviewerName: string;
  reviewerAvatar: string | null;
  reviewerRole: ReviewerRole;
  rating: number;
  comment: string;
  jobTitle: string;
  jobCompany: string;
  createdAt: string;
  edited: boolean;
}

// İşçinin para çekme hesabı (0014). IBAN yalnızca sahibine döner.
export interface PayoutAccount {
  id: number;
  iban: string;
  holderName: string;
  bankName: string;
}

export interface Withdrawal {
  id: number;
  amount: number;
  ibanLast4: string;
  bankName: string;
  ref: string;
  createdAt: string;
}

// Liderlik tablosu satırı: işverenlerin verdiği gerçek puanlar (0014).
export interface TopWorker {
  id: string;
  name: string;
  avatar: string | null;
  headline: string;
  showcasedBadgeIds: number[];
  avgRating: number;
  reviewCount: number;
  completedJobs: number;
}

export type BadgeView = (typeof ALL_BADGES)[number] & { unlocked: boolean };
