import { Ban, Bell, User, BadgeCheck, CreditCard, FileText, Globe, LifeBuoy } from "lucide-react";
import { COLORS } from "@/lib/theme";

export const SETTINGS_ITEMS = [
  { key: "edit", icon: User, label: "Profili Düzenle" },
  { key: "identity", icon: BadgeCheck, label: "Kimlik Doğrulama" },
  { key: "payment", icon: CreditCard, label: "Ödeme Yöntemleri" },
  { key: "language", icon: Globe, label: "Dil Ayarları", trailing: "Türkçe", trailingColor: COLORS.textLight },
  { key: "notif", icon: Bell, label: "Bildirim Ayarları", trailing: "Açık", trailingColor: COLORS.textLight },
  { key: "blocked", icon: Ban, label: "Engellenen Kullanıcılar" },
  { key: "support", icon: LifeBuoy, label: "Destek Merkezi" },
  { key: "legal", icon: FileText, label: "Kullanım Koşulları ve Gizlilik" },
];
