import type React from "react";
import { ALL_BADGES } from "@/data/badges";

export type ToastState = { message: string; icon: React.ReactNode } | null;

export type ShowToast = (msg: string, icon?: React.ReactNode) => void;

export type JobRating = { rating: number; review: string };

export interface UserProfile {
  id: string;
  email: string;
  name: string;
  phone: string;
  role: "admin" | "worker";
  avatar: string | null;
  bio: string;
  skills: string[];
  unlockedBadgeIds: number[];
  showcasedBadgeIds: number[];
  verified: boolean;
  balance: number;
}

export type ProfilePatch = Partial<Omit<UserProfile, "id" | "email">>;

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
}

export type NewJob = Omit<Job, "id">;

export interface Application {
  id: number;
  jobId: number;
  userId: string;
  title: string;
  company: string;
  date: string;
  status: string;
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

export type BadgeView = (typeof ALL_BADGES)[number] & { unlocked: boolean };
