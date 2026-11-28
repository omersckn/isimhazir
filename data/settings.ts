import { Ban, User, BadgeCheck, CreditCard, FileText, LifeBuoy } from "lucide-react";
import { COLORS } from "@/lib/theme";
import { IS_PAYMENT_SIMULATION } from "@/lib/config";

// Yalnızca gerçekten çalışan ayarlar listelenir. (Dil yalnızca Türkçe; bildirim tercihleri back-end'e
// bağlandığında buraya eklenecek.)

export const SETTINGS_ITEMS = [
  { key: "edit", icon: User, label: "Profili Düzenle" },
  { key: "identity", icon: BadgeCheck, label: "Kimlik Doğrulama" },
  {
    key: "payment",
    icon: CreditCard,
    label: "Ödeme Yöntemleri",
    trailing: IS_PAYMENT_SIMULATION ? "Test modu" : undefined,
    trailingColor: IS_PAYMENT_SIMULATION ? "#B45309" : COLORS.textLight,
  },
  { key: "blocked", icon: Ban, label: "Engellenen Kullanıcılar" },
  { key: "support", icon: LifeBuoy, label: "Destek Merkezi" },
  { key: "legal", icon: FileText, label: "Kullanım Koşulları ve Gizlilik" },
];
