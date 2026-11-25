import { Plus, Trash2 } from "lucide-react";
import type { Job } from "@/types";
import { COLORS } from "@/lib/theme";
import { CATEGORIES } from "@/data/categories";

export function JobsTab({
  jobs,
  jobTitle,
  setJobTitle,
  jobCompany,
  setJobCompany,
  jobCategory,
  setJobCategory,
  jobLocation,
  setJobLocation,
  jobPay,
  setJobPay,
  handleCreateJob,
  onDeleteJob,
}: {
  jobs: Job[];
  jobTitle: string;
  setJobTitle: (value: string) => void;
  jobCompany: string;
  setJobCompany: (value: string) => void;
  jobCategory: string;
  setJobCategory: (value: string) => void;
  jobLocation: string;
  setJobLocation: (value: string) => void;
  jobPay: string;
  setJobPay: (value: string) => void;
  handleCreateJob: () => void;
  onDeleteJob: (jobId: number) => void;
}) {
  return (
    <div className="flex flex-col gap-3">
      <div className="p-3.5 rounded-2xl border flex flex-col gap-2.5" style={{ background: COLORS.bg, borderColor: COLORS.border }}>
        <div style={{ fontFamily: "Poppins", fontWeight: 700, fontSize: 13, color: COLORS.secondary }}>Yeni İş İlanı Yayınla</div>
        <input
          value={jobTitle}
          onChange={(e) => setJobTitle(e.target.value)}
          placeholder="İlan Başlığı (Örn: Hafta Sonu Garson)"
          style={{
            width: "100%",
            fontFamily: "Poppins",
            fontSize: 12,
            color: COLORS.secondary,
            background: COLORS.white,
            border: `1px solid ${COLORS.border}`,
            borderRadius: 10,
            padding: "8px 12px",
            outline: "none",
          }}
        />
        <input
          value={jobCompany}
          onChange={(e) => setJobCompany(e.target.value)}
          placeholder="Şirket Adı (Örn: Seçkin Mobilya & Cafe)"
          style={{
            width: "100%",
            fontFamily: "Poppins",
            fontSize: 12,
            color: COLORS.secondary,
            background: COLORS.white,
            border: `1px solid ${COLORS.border}`,
            borderRadius: 10,
            padding: "8px 12px",
            outline: "none",
          }}
        />
        <select
          value={jobCategory}
          onChange={(e) => setJobCategory(e.target.value)}
          aria-label="Kategori"
          style={{
            width: "100%",
            fontFamily: "Poppins",
            fontSize: 12,
            color: COLORS.secondary,
            background: COLORS.white,
            border: `1px solid ${COLORS.border}`,
            borderRadius: 10,
            padding: "8px 12px",
            outline: "none",
          }}
        >
          {CATEGORIES.filter((c) => c.key !== "all").map((c) => (
            <option key={c.key} value={c.key}>
              {c.label}
            </option>
          ))}
        </select>
        <div className="flex gap-2">
          <input
            value={jobLocation}
            onChange={(e) => setJobLocation(e.target.value)}
            placeholder="Konum"
            style={{
              flex: 1,
              fontFamily: "Poppins",
              fontSize: 12,
              color: COLORS.secondary,
              background: COLORS.white,
              border: `1px solid ${COLORS.border}`,
              borderRadius: 10,
              padding: "8px 12px",
              outline: "none",
            }}
          />
          <input
            value={jobPay}
            onChange={(e) => setJobPay(e.target.value)}
            placeholder="Ücret (₺)"
            style={{
              width: 100,
              fontFamily: "Poppins",
              fontSize: 12,
              color: COLORS.secondary,
              background: COLORS.white,
              border: `1px solid ${COLORS.border}`,
              borderRadius: 10,
              padding: "8px 12px",
              outline: "none",
            }}
          />
        </div>
        <button
          onClick={handleCreateJob}
          className="w-full py-2.5 rounded-xl flex items-center justify-center gap-1.5 cursor-pointer"
          style={{ background: COLORS.success, color: "#FFFFFF", fontFamily: "Poppins", fontWeight: 600, fontSize: 12 }}
        >
          <Plus size={15} /> İlanı Yayına Al
        </button>
      </div>
    
      <div className="flex flex-col gap-2">
        {jobs.map((j) => (
          <div
            key={j.id}
            className="p-3 rounded-xl border flex items-center justify-between"
            style={{ background: COLORS.white, borderColor: COLORS.border }}
          >
            <div className="min-w-0">
              <div className="truncate" style={{ fontFamily: "Poppins", fontWeight: 600, fontSize: 12, color: COLORS.secondary }}>
                {j.title}
              </div>
              <div className="truncate" style={{ fontFamily: "Poppins", fontSize: 10, color: COLORS.muted }}>
                {j.company} • {j.location} • {j.pay}
              </div>
            </div>
            <button
              onClick={() => onDeleteJob(j.id)}
              className="w-8 h-8 rounded-lg flex items-center justify-center cursor-pointer flex-shrink-0 ml-2"
              style={{ background: "rgba(239,68,68,0.1)", color: "#EF4444" }}
              title="İlanı Sil"
            >
              <Trash2 size={14} />
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
