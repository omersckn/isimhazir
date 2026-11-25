import {
  UtensilsCrossed,
  Bike,
  Receipt,
  Sparkles,
  Package,
  HardHat,
  LayoutGrid,
  Shield,
  Users,
  Laptop,
} from "lucide-react";
import { COLORS } from "@/lib/theme";

export const CATEGORIES = [
  { key: "all", label: "Tümü", icon: LayoutGrid, color: COLORS.secondary, tint: "rgba(148,163,184,0.16)" },
  { key: "Garson", label: "Garson", icon: UtensilsCrossed, color: COLORS.primary, tint: "rgba(37,99,235,0.12)" },
  { key: "Kurye", label: "Kurye", icon: Bike, color: COLORS.accent, tint: "rgba(249,115,22,0.12)" },
  { key: "Kasiyer", label: "Kasiyer", icon: Receipt, color: COLORS.success, tint: "rgba(16,185,129,0.12)" },
  { key: "Temizlik", label: "Temizlik", icon: Sparkles, color: COLORS.primary, tint: "rgba(37,99,235,0.12)" },
  { key: "Depo", label: "Depo", icon: Package, color: COLORS.accent, tint: "rgba(249,115,22,0.12)" },
  { key: "İnşaat", label: "İnşaat", icon: HardHat, color: COLORS.success, tint: "rgba(16,185,129,0.12)" },
  { key: "Güvenlik", label: "Güvenlik", icon: Shield, color: COLORS.secondary, tint: "rgba(148,163,184,0.16)" },
  { key: "Etkinlik", label: "Etkinlik", icon: Users, color: COLORS.primary, tint: "rgba(37,99,235,0.12)" },
  { key: "Teknoloji", label: "Teknoloji", icon: Laptop, color: COLORS.accent, tint: "rgba(249,115,22,0.12)" },
];
