import type React from "react";
import { useEffect, useState } from "react";
import { Briefcase, Flag, MessageSquare, RefreshCw, Star, Trash2, User } from "lucide-react";
import type { Job, ShowToast, UserProfile } from "@/types";
import { COLORS } from "@/lib/theme";
import {
  REPORT_REASON_LABELS,
  REPORT_STATUS_LABELS,
  REPORT_TARGET_LABELS,
  ReportError,
  listReports,
  updateReportStatus,
  type ContentReport,
  type ReportStatus,
  type ReportTargetType,
} from "@/lib/services/reports";

const font = (weight: number, size: number, color: string = COLORS.secondary) => ({ fontFamily: "Poppins", fontWeight: weight, fontSize: size, color });

const TARGET_ICONS: Record<ReportTargetType, typeof Flag> = { job: Briefcase, message: MessageSquare, profile: User, review: Star };

const STATUS_COLORS: Record<ReportStatus, { fg: string; bg: string }> = {
  pending: { fg: "#B45309", bg: "rgba(245,158,11,0.15)" },
  reviewed: { fg: COLORS.primary, bg: "rgba(37,99,235,0.12)" },
  actioned: { fg: COLORS.success, bg: "rgba(16,185,129,0.15)" },
  dismissed: { fg: COLORS.muted, bg: COLORS.bg },
};

const FILTERS: (ReportStatus | "all")[] = ["pending", "reviewed", "actioned", "dismissed", "all"];

function ReportItem({
  report,
  nameOf,
  job,
  busy,
  onSetStatus,
  onDeleteJob,
}: {
  report: ContentReport;
  nameOf: (id: string | null) => string;
  job: Job | undefined;
  busy: boolean;
  onSetStatus: (report: ContentReport, status: ReportStatus, note: string) => void;
  onDeleteJob: (report: ContentReport) => void;
}) {
  const [note, setNote] = useState(report.moderatorNote);
  const Icon = TARGET_ICONS[report.targetType];
  const status = STATUS_COLORS[report.status];
  const date = new Date(report.createdAt).toLocaleString("tr-TR", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });

  const actionButton = (target: ReportStatus, label: string, color: string) => (
    <button
      key={target}
      disabled={busy || report.status === target}
      onClick={() => onSetStatus(report, target, note)}
      className="flex-1 py-2 rounded-lg border cursor-pointer disabled:cursor-not-allowed"
      style={{ borderColor: COLORS.border, background: report.status === target ? COLORS.bg : COLORS.white, opacity: busy ? 0.6 : 1, ...font(600, 10, color) }}
    >
      {label}
    </button>
  );

  return (
    <div className="p-3 rounded-xl border flex flex-col gap-2" style={{ background: COLORS.white, borderColor: COLORS.border }}>
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 min-w-0">
          <span className="w-6 h-6 rounded-lg flex items-center justify-center flex-shrink-0" style={{ background: "rgba(239,68,68,0.12)" }}>
            <Icon size={12} color="#EF4444" />
          </span>
          <span className="truncate" style={font(700, 12)}>
            {REPORT_TARGET_LABELS[report.targetType]} · {REPORT_REASON_LABELS[report.reason]}
          </span>
        </div>
        <span className="px-2 py-0.5 rounded-full flex-shrink-0" style={{ background: status.bg, ...font(700, 9, status.fg) }}>
          {REPORT_STATUS_LABELS[report.status]}
        </span>
      </div>

      <div style={font(400, 10, COLORS.muted)}>
        #{report.id} · {date} · Şikayet eden: <b>{nameOf(report.reporterId)}</b> → Şikayet edilen: <b>{nameOf(report.reportedUserId)}</b>
      </div>

      {report.snapshot && (
        <div className="rounded-lg px-2.5 py-2" style={{ background: COLORS.bg, ...font(400, 11, COLORS.secondary), lineHeight: 1.5, whiteSpace: "pre-wrap", overflowWrap: "anywhere" }}>
          {report.snapshot}
        </div>
      )}
      {report.details && (
        <div style={{ ...font(400, 11, COLORS.muted), lineHeight: 1.5, overflowWrap: "anywhere" }}>
          <b style={{ color: COLORS.secondary }}>Açıklama:</b> {report.details}
        </div>
      )}

      <textarea
        value={note}
        onChange={(e) => setNote(e.target.value.slice(0, 1000))}
        rows={2}
        placeholder="Moderatör notu (isteğe bağlı)"
        aria-label="Moderatör notu"
        className="w-full rounded-lg px-2.5 py-2 outline-none resize-none border"
        style={{ background: COLORS.bg, borderColor: COLORS.border, ...font(400, 11) }}
      />

      <div className="flex gap-1.5">
        {actionButton("reviewed", "İncelendi", COLORS.primary)}
        {actionButton("actioned", "İşlem Yapıldı", COLORS.success)}
        {actionButton("dismissed", "Reddet", COLORS.muted)}
        {report.status !== "pending" && actionButton("pending", "Beklemeye Al", "#B45309")}
      </div>

      {report.targetType === "job" && job && (
        <button
          disabled={busy}
          onClick={() => onDeleteJob(report)}
          className="w-full py-2 rounded-lg flex items-center justify-center gap-1.5 cursor-pointer disabled:cursor-not-allowed"
          style={{ background: "rgba(239,68,68,0.1)", ...font(600, 11, "#EF4444") }}
        >
          <Trash2 size={12} /> İlanı Kaldır
        </button>
      )}
    </div>
  );
}

// Moderatör paneli: içerik şikayetleri (0018). Yetki RLS'tedir; yönetici olmayanlar boş liste görür.
export function ReportsTab({
  allUsers,
  jobs,
  onDeleteJob,
  onPendingCount,
  showToast,
}: {
  allUsers: UserProfile[];
  jobs: Job[];
  onDeleteJob: (jobId: number) => Promise<void>;
  // Sekme başlığındaki bekleyen şikayet sayısı.
  onPendingCount?: React.Dispatch<React.SetStateAction<number | null>>;
  showToast: ShowToast;
}) {
  const [filter, setFilter] = useState<ReportStatus | "all">("pending");
  const [reloadKey, setReloadKey] = useState(0);
  const [busyId, setBusyId] = useState<number | null>(null);
  // Yanıt hangi filtre/yenileme için geldiyse onunla etiketlenir; eski yanıt yeni filtreyi ezmez.
  const key = `${filter}:${reloadKey}`;
  const [state, setState] = useState<{ key: string; reports: ContentReport[]; error: string | null } | null>(null);
  const current = state?.key === key ? state : null;
  const loading = !current;
  const reports = current?.reports ?? [];
  const error = current?.error ?? null;
  const setReports = (update: (list: ContentReport[]) => ContentReport[]) =>
    setState((s) => (s ? { ...s, reports: update(s.reports) } : s));

  useEffect(() => {
    let cancelled = false;
    listReports(filter)
      .then((list) => {
        if (cancelled) return;
        setState({ key, reports: list, error: null });
        if (filter === "pending") onPendingCount?.(list.length);
      })
      .catch((err) => {
        if (!cancelled) setState({ key, reports: [], error: err instanceof ReportError ? err.message : "Şikayetler yüklenemedi" });
      });
    return () => {
      cancelled = true;
    };
  }, [filter, key, onPendingCount]);

  const nameOf = (id: string | null) => {
    if (!id) return "—";
    return allUsers.find((u) => u.id === id)?.name ?? `${id.slice(0, 8)}…`;
  };

  const setStatus = async (report: ContentReport, status: ReportStatus, note: string) => {
    if (busyId !== null) return;
    setBusyId(report.id);
    try {
      const updated = await updateReportStatus(report.id, status, note);
      setReports((list) => (filter === "all" || filter === updated.status ? list.map((r) => (r.id === updated.id ? updated : r)) : list.filter((r) => r.id !== updated.id)));
      if (report.status === "pending" && status !== "pending") onPendingCount?.((c) => (c === null ? c : Math.max(0, c - 1)));
      if (report.status !== "pending" && status === "pending") onPendingCount?.((c) => (c === null ? c : c + 1));
      showToast(`Şikayet #${report.id}: ${REPORT_STATUS_LABELS[status]}`, <Flag size={14} color="#FFFFFF" />);
    } catch (err) {
      showToast(err instanceof ReportError ? err.message : "Şikayet güncellenemedi", <Flag size={14} color="#FFFFFF" />);
    } finally {
      setBusyId(null);
    }
  };

  // Silme sonucu (başarı/hata) üst bileşenin bildirimiyle gösterilir; durum moderatörce ayrıca işaretlenir.
  const deleteJob = async (report: ContentReport) => {
    const jobId = Number(report.targetId);
    if (!Number.isFinite(jobId) || busyId !== null) return;
    setBusyId(report.id);
    try {
      await onDeleteJob(jobId);
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="flex flex-col gap-2.5">
      <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
        {FILTERS.map((f) => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className="px-3 py-1.5 rounded-full border whitespace-nowrap cursor-pointer"
            style={{
              background: filter === f ? COLORS.primary : COLORS.bg,
              borderColor: filter === f ? COLORS.primary : COLORS.border,
              ...font(600, 10, filter === f ? "#FFFFFF" : COLORS.muted),
            }}
          >
            {f === "all" ? "Tümü" : REPORT_STATUS_LABELS[f]}
          </button>
        ))}
        <button onClick={() => setReloadKey((k) => k + 1)} aria-label="Yenile" className="ml-auto w-8 h-8 rounded-full flex items-center justify-center cursor-pointer flex-shrink-0" style={{ background: COLORS.bg }}>
          <RefreshCw size={13} color={COLORS.muted} />
        </button>
      </div>

      {loading ? (
        <div className="flex flex-col gap-2" role="status" aria-busy="true">
          <span className="sr-only">Şikayetler yükleniyor…</span>
          {[0, 1].map((i) => (
            <div key={i} className="h-32 rounded-xl border motion-safe:animate-pulse" style={{ background: COLORS.white, borderColor: COLORS.border }} />
          ))}
        </div>
      ) : error ? (
        <div role="alert" style={{ ...font(500, 12, "#EF4444"), lineHeight: 1.5 }}>
          {error}
        </div>
      ) : reports.length === 0 ? (
        <div className="rounded-xl border p-4 text-center" style={{ borderColor: COLORS.border, borderStyle: "dashed", ...font(400, 12, COLORS.textLight) }}>
          Bu durumda şikayet yok.
        </div>
      ) : (
        reports.map((r) => (
          <ReportItem
            key={r.id}
            report={r}
            nameOf={nameOf}
            job={r.targetType === "job" ? jobs.find((j) => String(j.id) === r.targetId) : undefined}
            busy={busyId !== null}
            onSetStatus={setStatus}
            onDeleteJob={deleteJob}
          />
        ))
      )}
    </div>
  );
}
