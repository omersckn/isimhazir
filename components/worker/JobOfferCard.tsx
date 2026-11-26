import { Briefcase, Calendar, Check, Clock, Eye, Loader2, MapPin, MessageSquareQuote, X } from "lucide-react";
import type { JobOffer } from "@/types";
import { COLORS } from "@/lib/theme";

const font = (weight: number, size: number, color: string = COLORS.secondary) => ({ fontFamily: "Poppins", fontWeight: weight, fontSize: size, color });

function OfferStatus({ offer, applied }: { offer: JobOffer; applied: boolean }) {
  const [label, bg, color] =
    offer.status === "accepted"
      ? ["Kabul Edildi", "rgba(16,185,129,0.15)", COLORS.success]
      : offer.status === "declined"
        ? ["Reddedildi", "rgba(239,68,68,0.12)", "#EF4444"]
        : applied
          ? ["Başvuruldu", "rgba(37,99,235,0.12)", COLORS.primary]
          : ["Yeni Teklif", "rgba(249,115,22,0.14)", COLORS.accent];
  return (
    <span className="px-2.5 py-1 rounded-full flex-shrink-0" style={{ background: bg, ...font(600, 10, color) }}>
      {label}
    </span>
  );
}

function InfoRow({ icon: Icon, text }: { icon: typeof MapPin; text: string }) {
  if (!text?.trim()) return null;
  return (
    <div className="flex items-center gap-1.5 min-w-0">
      <Icon size={13} color={COLORS.primary} className="flex-shrink-0" />
      <span className="truncate" style={font(400, 11, COLORS.muted)}>
        {text}
      </span>
    </div>
  );
}

// "Gelen Teklifler" sekmesindeki davet kartı.
export function JobOfferCard({
  offer,
  applied,
  busy,
  onOpenJob,
  onAccept,
  onDecline,
}: {
  offer: JobOffer;
  // İşçi bu ilana zaten başvurmuş mu?
  applied: boolean;
  busy: boolean;
  onOpenJob: () => void;
  onAccept: () => void;
  onDecline: () => void;
}) {
  const { job } = offer;
  const pending = offer.status === "pending";
  const unavailable = !job || !job.isActive;

  return (
    <div
      className="w-full rounded-2xl p-4 flex flex-col gap-3 mb-3 border"
      style={{
        background: COLORS.white,
        borderColor: pending && !unavailable ? "rgba(249,115,22,0.45)" : COLORS.border,
        boxShadow: pending && !unavailable ? "0 2px 8px rgba(249,115,22,0.08)" : "0 1px 3px rgba(0,0,0,0.06)",
        opacity: offer.status === "declined" ? 0.75 : 1,
      }}
    >
      <div className="flex items-start gap-3">
        <div className="w-12 h-12 rounded-2xl overflow-hidden flex items-center justify-center flex-shrink-0" style={{ background: "rgba(37,99,235,0.1)" }}>
          {job?.coverImageUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={job.coverImageUrl} alt="" className="w-full h-full object-cover" />
          ) : (
            <Briefcase size={20} color={COLORS.primary} />
          )}
        </div>
        <div className="flex-1 min-w-0">
          <div className="truncate" style={font(600, 14)}>
            {job?.title ?? "İlan yayında değil"}
          </div>
          <div className="truncate" style={font(400, 12, COLORS.muted)}>
            {job?.company ?? "İşveren bu ilanı kaldırdı"}
          </div>
          <div style={font(400, 10, COLORS.textLight)}>Teklif: {offer.date}</div>
        </div>
        <OfferStatus offer={offer} applied={applied} />
      </div>

      {job && (
        <>
          <div className="flex items-center gap-2 flex-wrap">
            {job.pay && (
              <span className="px-3 py-1 rounded-full" style={{ background: "rgba(16,185,129,0.15)", ...font(600, 12, COLORS.success) }}>
                {job.pay}
              </span>
            )}
            {job.workType && (
              <span className="px-2.5 py-1 rounded-full" style={{ background: COLORS.bg, ...font(500, 10, COLORS.muted) }}>
                {job.workType}
              </span>
            )}
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
            <InfoRow icon={MapPin} text={job.location} />
            <InfoRow icon={Clock} text={job.hours} />
            <InfoRow icon={Calendar} text={job.date} />
          </div>
        </>
      )}

      {offer.message.trim() && (
        <div className="rounded-xl p-3 flex gap-2" style={{ background: COLORS.bg }}>
          <MessageSquareQuote size={15} color={COLORS.accent} className="flex-shrink-0 mt-0.5" />
          <div className="min-w-0">
            <div style={font(600, 11)}>İşverenin notu</div>
            <div style={{ ...font(400, 12, COLORS.muted), lineHeight: 1.6, whiteSpace: "pre-wrap", overflowWrap: "anywhere" }}>{offer.message}</div>
          </div>
        </div>
      )}

      {unavailable ? (
        <div className="rounded-xl py-2.5 text-center" style={{ background: COLORS.bg, ...font(500, 11, COLORS.textLight) }}>
          Bu ilan artık yayında değil
        </div>
      ) : (
        <div className="flex flex-col gap-2">
          <div className="flex gap-2">
            <button
              onClick={onOpenJob}
              className="flex-1 py-2.5 rounded-xl border-2 flex items-center justify-center gap-1.5 cursor-pointer"
              style={{ background: COLORS.white, borderColor: COLORS.border, ...font(600, 12) }}
            >
              <Eye size={14} /> İlanı İncele
            </button>
            {pending && (
              <button
                onClick={onDecline}
                disabled={busy}
                className="flex-1 py-2.5 rounded-xl border-2 flex items-center justify-center gap-1.5 cursor-pointer disabled:cursor-not-allowed"
                style={{ background: COLORS.white, borderColor: "#FCA5A5", opacity: busy ? 0.6 : 1, ...font(600, 12, "#EF4444") }}
              >
                <X size={14} /> Reddet
              </button>
            )}
          </div>
          {pending && (
            <button
              onClick={onAccept}
              disabled={busy}
              className="w-full py-3 rounded-xl flex items-center justify-center gap-2 cursor-pointer disabled:cursor-not-allowed"
              style={{ background: COLORS.success, opacity: busy ? 0.6 : 1, ...font(600, 13, "#FFFFFF") }}
            >
              {busy ? <Loader2 size={15} className="animate-spin" /> : <Check size={15} />}
              {applied ? "Teklifi Kabul Et" : "Kabul Et ve Başvur"}
            </button>
          )}
          {offer.status === "accepted" && (
            <div className="rounded-xl py-2.5 text-center" style={{ background: "rgba(16,185,129,0.1)", ...font(500, 11, COLORS.success) }}>
              Başvurun iletildi · Bekleyen sekmesinden takip edebilirsin
            </div>
          )}
        </div>
      )}
    </div>
  );
}
