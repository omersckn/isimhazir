import { CheckCircle2 } from "lucide-react";
import type { Job } from "@/types";
import { COLORS } from "@/lib/theme";
import { StatusBar } from "@/components/ui/StatusBar";

export function ApplicationSuccessScreen({ job, onDone, onGoApplications }: { job?: Pick<Job, "title" | "company"> | null; onDone: () => void; onGoApplications: () => void }) {
  return (
    <div className="w-full h-full flex flex-col overflow-y-auto md:px-40" style={{ background: COLORS.white }}>
      <StatusBar />
      <div className="flex-1 flex flex-col items-center justify-center px-8">
        <div className="w-24 h-24 rounded-full flex items-center justify-center mb-6" style={{ background: "rgba(16,185,129,0.15)" }}>
          <CheckCircle2 size={54} color={COLORS.success} strokeWidth={1.6} />
        </div>
        <div className="text-center" style={{ fontFamily: "Poppins", fontWeight: 700, fontSize: 20, color: COLORS.secondary, lineHeight: 1.4 }}>
          Başvurunuz başarıyla iletildi!
        </div>
        {job && (
          <div className="mt-2 px-3 py-1 rounded-full" style={{ background: COLORS.bg, fontFamily: "Poppins", fontWeight: 600, fontSize: 12, color: COLORS.primary }}>
            {job.title} • {job.company}
          </div>
        )}
        <div className="text-center mt-3" style={{ fontFamily: "Poppins", fontWeight: 400, fontSize: 13, color: COLORS.muted, lineHeight: 1.6 }}>
          Başvurunuz &quot;Bekleyen Başvurular&quot; listenize eklendi. İşveren en kısa sürede dönüş yapacaktır.
        </div>
      </div>
      <div className="px-6 pb-8 flex flex-col gap-2.5">
        <button
          onClick={onGoApplications}
          className="w-full py-3.5 rounded-xl cursor-pointer"
          style={{ background: COLORS.primary, color: "#FFFFFF", fontFamily: "Poppins", fontWeight: 600, fontSize: 14 }}
        >
          Başvurularıma Git
        </button>
        <button
          onClick={onDone}
          className="w-full py-3 rounded-xl cursor-pointer border"
          style={{ background: COLORS.white, borderColor: COLORS.border, color: COLORS.secondary, fontFamily: "Poppins", fontWeight: 600, fontSize: 13 }}
        >
          Ana Sayfaya Dön
        </button>
      </div>
    </div>
  );
}
