import { COLORS } from "@/lib/theme";

// JobCard ile aynı ölçülerde; veriler gelince kartlar yerinden oynamaz.
function Bar({ w, h = 10, rounded = 6 }: { w: number | string; h?: number; rounded?: number }) {
  return <div style={{ width: w, height: h, borderRadius: rounded, background: COLORS.border }} />;
}

function SkeletonCard() {
  return (
    <div
      className="w-full h-full flex flex-col rounded-2xl p-4 border motion-safe:animate-pulse"
      style={{ background: COLORS.white, borderColor: COLORS.border, boxShadow: "0 1px 3px rgba(0,0,0,0.06)" }}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex flex-col gap-2 flex-1">
          <Bar w="60%" h={14} />
          <Bar w="40%" />
        </div>
        <Bar w={32} h={32} rounded={999} />
      </div>
      <div className="flex gap-2 mt-3">
        <Bar w={64} h={18} rounded={999} />
        <Bar w={84} h={18} rounded={999} />
      </div>
      <div className="flex items-center justify-between mt-3">
        <Bar w="35%" />
        <Bar w={90} h={14} />
      </div>
      <div className="flex items-center justify-between mt-3 pt-3" style={{ borderTop: `1px solid ${COLORS.border}` }}>
        <Bar w={92} h={24} rounded={8} />
        <Bar w={80} />
      </div>
    </div>
  );
}

export function JobListSkeleton({ count = 4 }: { count?: number }) {
  return (
    <div role="status" aria-live="polite" aria-busy="true" className="grid grid-cols-1 md:grid-cols-2 gap-y-3 md:gap-x-3 items-stretch">
      <span className="sr-only">İlanlar yükleniyor…</span>
      {Array.from({ length: count }, (_, i) => (
        <SkeletonCard key={i} />
      ))}
    </div>
  );
}
