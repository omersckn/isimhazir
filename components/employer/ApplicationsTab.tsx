import { useState } from "react";
import { BadgeCheck, Check, ChevronRight, Inbox, MessageCircle, X } from "lucide-react";
import type { ApplicationDecision, IncomingApplication, JobAssignment, JobRating } from "@/types";
import { COLORS } from "@/lib/theme";
import { Avatar } from "@/components/ui/Avatar";
import { AssignmentPanel } from "@/components/employer/AssignmentPanel";
import { WorkerProfileModal } from "@/components/employer/WorkerProfileModal";
import { Chip, EmptyState, OutlineButton, cardStyle, font } from "@/components/employer/ui";

type Filter = "pending" | "approved" | "rejected" | "all";

const FILTERS: { key: Filter; label: string }[] = [
  { key: "pending", label: "Bekleyen" },
  { key: "approved", label: "Onaylanan" },
  { key: "rejected", label: "Reddedilen" },
  { key: "all", label: "Tümü" },
];

const isPending = (a: IncomingApplication) => a.status !== "approved" && a.status !== "rejected";

function StatusChip({ status }: { status: string }) {
  if (status === "approved")
    return (
      <Chip tint="rgba(16,185,129,0.15)" color={COLORS.success}>
        Onaylandı
      </Chip>
    );
  if (status === "rejected")
    return (
      <Chip tint="rgba(239,68,68,0.12)" color="#EF4444">
        Reddedildi
      </Chip>
    );
  return (
    <Chip tint="rgba(245,158,11,0.18)" color="#B45309">
      Bekliyor
    </Chip>
  );
}

function DecisionButtons({ busy, onDecide }: { busy: boolean; onDecide: (d: ApplicationDecision) => void }) {
  return (
    <div className="flex gap-2">
      <button
        onClick={() => onDecide("rejected")}
        disabled={busy}
        className="flex-1 py-2.5 rounded-xl border-2 flex items-center justify-center gap-1.5 cursor-pointer disabled:cursor-not-allowed"
        style={{ borderColor: "#FCA5A5", background: COLORS.white, opacity: busy ? 0.6 : 1, ...font(600, 12, "#EF4444") }}
      >
        <X size={14} /> Reddet
      </button>
      <button
        onClick={() => onDecide("approved")}
        disabled={busy}
        className="flex-1 py-2.5 rounded-xl flex items-center justify-center gap-1.5 cursor-pointer disabled:cursor-not-allowed"
        style={{ background: COLORS.success, opacity: busy ? 0.6 : 1, ...font(600, 12, "#FFFFFF") }}
      >
        <Check size={14} /> Onayla
      </button>
    </div>
  );
}

export function ApplicationsTab({
  applications,
  loading,
  busyIds,
  onDecide,
  onMessage,
  assignments = [],
  assignmentBusyIds,
  assignmentActions,
  givenReviews = {},
}: {
  applications: IncomingApplication[];
  loading: boolean;
  busyIds: Set<number>;
  onDecide: (app: IncomingApplication, decision: ApplicationDecision) => Promise<boolean>;
  // Başvurulan ilan için işçiyle sohbet açar.
  onMessage: (app: IncomingApplication) => void;
  // Onaylanan başvuruların iş takibi (0011).
  assignments?: JobAssignment[];
  assignmentBusyIds?: Set<number>;
  assignmentActions?: {
    confirmCheckIn: (a: JobAssignment) => void;
    approve: (a: JobAssignment) => void;
    reportIssue: (a: JobAssignment, note: string) => Promise<boolean>;
    openPayout: (a: JobAssignment) => void;
    // İşçiyi puanla (0012)
    rate?: (a: JobAssignment) => void;
  };
  // İşverenin verdiği değerlendirmeler; anahtar: iş kaydı id'si.
  givenReviews?: Record<number, JobRating>;
}) {
  const assignmentByApp = new Map(assignments.map((a) => [a.applicationId, a]));
  const [filter, setFilter] = useState<Filter>("pending");
  const [selectedId, setSelectedId] = useState<number | null>(null);

  const visible = applications.filter((a) => (filter === "all" ? true : filter === "pending" ? isPending(a) : a.status === filter));
  const countOf = (f: Filter) => applications.filter((a) => (f === "all" ? true : f === "pending" ? isPending(a) : a.status === f)).length;
  const selected = applications.find((a) => a.id === selectedId) ?? null;

  return (
    <div className="flex flex-col">
      <div className="flex gap-1.5 overflow-x-auto no-scrollbar -mx-1 px-1">
        {FILTERS.map((f) => {
          const active = filter === f.key;
          return (
            <button
              key={f.key}
              onClick={() => setFilter(f.key)}
              className="px-3.5 py-2 rounded-full border flex-shrink-0 cursor-pointer"
              style={{
                background: active ? COLORS.primary : COLORS.white,
                borderColor: active ? COLORS.primary : COLORS.border,
                ...font(600, 11, active ? "#FFFFFF" : COLORS.muted),
              }}
            >
              {f.label} ({countOf(f.key)})
            </button>
          );
        })}
      </div>

      <div className="mt-3.5">
        {loading ? (
          <div className="flex flex-col gap-3" role="status" aria-busy="true">
            <span className="sr-only">Başvurular yükleniyor…</span>
            {[0, 1, 2].map((i) => (
              <div key={i} className="h-28 rounded-2xl border motion-safe:animate-pulse" style={cardStyle} />
            ))}
          </div>
        ) : visible.length === 0 ? (
          <EmptyState
            icon={Inbox}
            title={filter === "pending" ? "Bekleyen başvuru yok" : "Bu filtrede başvuru yok"}
            text="İlanlarına gelen başvurular burada listelenir; onayladığında işçiye bildirim gider."
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 md:gap-x-3 items-start">
            {visible.map((app) => (
              <div key={app.id} className="w-full rounded-2xl p-4 mb-3 border flex flex-col gap-3" style={cardStyle}>
                <button onClick={() => setSelectedId(app.id)} className="flex items-center gap-3 text-left cursor-pointer w-full">
                  <Avatar name={app.worker.name} photo={app.worker.avatar} size={48} fontSize={16} />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1">
                      <span className="truncate" style={font(600, 14)}>
                        {app.worker.name}
                      </span>
                      {app.worker.verified && <BadgeCheck size={14} color={COLORS.primary} className="flex-shrink-0" />}
                    </div>
                    <div className="truncate" style={font(400, 11, COLORS.muted)}>
                      {app.jobTitle} · {app.date}
                    </div>
                    <div style={font(500, 10, COLORS.textLight)}>
                      {app.worker.completedJobs} onaylı iş · {app.worker.badgeCount} rozet
                    </div>
                  </div>
                  <div className="flex flex-col items-end gap-1.5 flex-shrink-0">
                    <StatusChip status={app.status} />
                    <ChevronRight size={16} color={COLORS.textLight} />
                  </div>
                </button>

                {app.worker.skills.length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {app.worker.skills.slice(0, 3).map((s) => (
                      <Chip key={s} tint="rgba(37,99,235,0.1)" color={COLORS.primary}>
                        {s}
                      </Chip>
                    ))}
                    {app.worker.skills.length > 3 && (
                      <Chip tint={COLORS.bg} color={COLORS.muted}>
                        +{app.worker.skills.length - 3}
                      </Chip>
                    )}
                  </div>
                )}

                {isPending(app) && <DecisionButtons busy={busyIds.has(app.id)} onDecide={(d) => onDecide(app, d)} />}
                {app.status === "approved" &&
                  assignmentActions &&
                  (() => {
                    const assignment = assignmentByApp.get(app.id);
                    if (!assignment) return null;
                    return (
                      <AssignmentPanel
                        assignment={assignment}
                        busy={!!assignmentBusyIds?.has(assignment.id)}
                        onConfirmCheckIn={() => assignmentActions.confirmCheckIn(assignment)}
                        onApprove={() => assignmentActions.approve(assignment)}
                        onReportIssue={(note) => assignmentActions.reportIssue(assignment, note)}
                        onOpenPayout={() => assignmentActions.openPayout(assignment)}
                        review={givenReviews[assignment.id]}
                        onRate={assignmentActions.rate ? () => assignmentActions.rate?.(assignment) : undefined}
                      />
                    );
                  })()}
                <OutlineButton onClick={() => onMessage(app)}>
                  <MessageCircle size={14} /> Mesaj Gönder
                </OutlineButton>
              </div>
            ))}
          </div>
        )}
      </div>

      {selected && (
        <WorkerProfileModal
          worker={selected.worker}
          context={`${selected.jobTitle} ilanına başvurdu · ${selected.date}`}
          onClose={() => setSelectedId(null)}
          actions={
            <div className="flex flex-col gap-2">
              {isPending(selected) ? (
                <DecisionButtons
                  busy={busyIds.has(selected.id)}
                  onDecide={async (d) => {
                    if (await onDecide(selected, d)) setSelectedId(null);
                  }}
                />
              ) : (
                <div className="flex justify-center">
                  <StatusChip status={selected.status} />
                </div>
              )}
              <OutlineButton
                onClick={() => {
                  setSelectedId(null);
                  onMessage(selected);
                }}
              >
                <MessageCircle size={14} /> Mesaj Gönder
              </OutlineButton>
            </div>
          }
        />
      )}
    </div>
  );
}
