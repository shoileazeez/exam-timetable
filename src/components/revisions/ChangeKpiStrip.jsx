import { cn } from "@/lib/utils";

const KPIS = [
  { key: "movedPapers", label: "Moved papers" },
  { key: "venueChanges", label: "Venue changes" },
  { key: "newClashes", label: "New clashes" },
];

/** Compact three-number strip for the before/after comparison. */
export default function ChangeKpiStrip({ kpis = {} }) {
  return (
    <dl className="grid grid-cols-3 divide-x divide-portal-rule overflow-hidden rounded-[4px] border border-portal-rule bg-background">
      {KPIS.map((item) => {
        const value = Number(kpis[item.key]) || 0;
        const alert = item.key === "newClashes" && value > 0;
        return (
          <div key={item.key} className="min-w-0 px-3 py-2">
            <dt className="text-[9.5px] font-semibold uppercase tracking-[0.1em] text-muted-foreground">
              {item.label}
            </dt>
            <dd
              className={cn(
                "numeric mt-0.5 font-mono text-[16px] font-medium",
                alert ? "text-status-rejected" : "text-foreground",
              )}
            >
              {value}
            </dd>
          </div>
        );
      })}
    </dl>
  );
}