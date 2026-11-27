import type { Metadata } from "next";
import { COLORS, FONT_IMPORT } from "@/lib/theme";
import { DeletionRequestForm } from "@/components/account/DeletionRequestForm";
import { LegalFooter } from "@/components/legal/LegalPage";

// Mağaza formlarında (Google Play "hesap silme URL'si", App Store destek sayfası) gösterilen herkese açık sayfa.
export const metadata: Metadata = {
  title: "Hesap Silme | İşimHazır",
  description: "İşimHazır hesabını ve verilerini nasıl silebileceğini öğren veya silme talebi gönder.",
};

const SUPPORT_EMAIL = "destek@isimhazir.com";

const h2 = { fontFamily: "Poppins", fontWeight: 700, fontSize: 16, color: COLORS.secondary, marginTop: 28, marginBottom: 8 } as const;
const p = { fontFamily: "Poppins", fontSize: 14, color: COLORS.secondary, lineHeight: 1.7 } as const;
const li = { ...p, marginBottom: 4 } as const;

export default function AccountDeletionPage() {
  return (
    <main className="w-full flex-1" style={{ background: COLORS.bg }}>
      <style>{FONT_IMPORT}</style>
      <div className="max-w-2xl mx-auto px-5 py-10">
        <div style={{ fontFamily: "Poppins", fontWeight: 600, fontSize: 12, color: COLORS.primary, letterSpacing: 0.4 }}>İşimHazır</div>
        <h1 style={{ fontFamily: "Poppins", fontWeight: 800, fontSize: 26, color: COLORS.secondary, marginTop: 4 }}>Hesap ve Veri Silme</h1>
        <p style={{ ...p, color: COLORS.muted, marginTop: 8 }}>
          Hesabını istediğin zaman kalıcı olarak silebilirsin. Silme işlemi geri alınamaz.
        </p>

        <h2 style={h2}>Uygulamadan silme (önerilen)</h2>
        <ol className="list-decimal pl-5">
          <li style={li}>İşimHazır uygulamasında hesabına giriş yap.</li>
          <li style={li}>
            <b>İşçi hesabı:</b> Profil → Ayarlar (dişli simgesi) → <b>Hesabımı Sil</b>.
          </li>
          <li style={li}>
            <b>İşveren hesabı:</b> İşletme Profili sekmesi → sayfanın altındaki <b>Hesabımı Sil</b>.
          </li>
          <li style={li}>Uyarıyı okuyup onay kutusunu işaretle, şifreni girip <b>Kalıcı Olarak Sil</b>&apos;e dokun.</li>
        </ol>
        <p style={{ ...p, marginTop: 8 }}>Hesabın hemen silinir ve oturumun kapatılır.</p>

        <h2 style={h2}>Silinen veriler</h2>
        <ul className="list-disc pl-5">
          <li style={li}>Hesap ve giriş bilgilerin (e-posta, şifre), profilin, fotoğrafın, yeteneklerin ve rozetlerin</li>
          <li style={li}>İşletme profilin, ilanların, yüklediğin görseller ve ilanlarına gelen başvurular</li>
          <li style={li}>Başvuruların, kayıtlı ilanların, arama geçmişin ve bildirimlerin</li>
          <li style={li}>Sohbetlerin ve mesajların, verdiğin ve aldığın değerlendirmeler</li>
          <li style={li}>Kayıtlı kart bilgilerin (marka ve son 4 hane), IBAN&apos;ların, iş ve ödeme kayıtların</li>
        </ul>
        <p style={{ ...p, marginTop: 8 }}>
          Yasal yükümlülük gereği saklanması zorunlu kayıtlar (ör. ödeme kuruluşunun tuttuğu işlem kayıtları) ilgili mevzuatta
          belirtilen süre boyunca yalnızca bu amaçla saklanır ve süre sonunda silinir.
        </p>

        <h2 style={h2}>Silme neden engellenebilir?</h2>
        <p style={p}>
          Cüzdanında bakiye varsa, ödemesi bekleyen ya da devam eden bir işin veya açık bir sorun bildirimin varsa, kimsenin
          alacağını kaybetmemesi için silme geçici olarak engellenir. Bakiyeni çektikten veya iş sonuçlandıktan sonra hesabını silebilirsin.
        </p>

        <h2 style={h2}>Uygulamaya giremiyor musun?</h2>
        <p style={{ ...p, marginBottom: 12 }}>
          Hesabına kayıtlı e-posta adresini yazarak silme talebi gönder. Hesabın sahibi olduğunu doğrulamak için bu adrese e-posta
          ile ulaşırız; talebin en geç 30 gün içinde sonuçlandırılır. İstersen doğrudan{" "}
          <a href={`mailto:${SUPPORT_EMAIL}?subject=${encodeURIComponent("Hesap silme talebi")}`} style={{ color: COLORS.primary, fontWeight: 600 }}>
            {SUPPORT_EMAIL}
          </a>{" "}
          adresine de yazabilirsin.
        </p>
        <DeletionRequestForm supportEmail={SUPPORT_EMAIL} />
        <LegalFooter current="delete" />
      </div>
    </main>
  );
}
