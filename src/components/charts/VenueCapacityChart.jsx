import { useMemo } from "react";
import { UTILISATION_LABELS, venueUtilisation } from "@/lib/venue-rules";
import { cn } from "@/lib/utils";

const BAR = {
  ok: "bg-status-published",
  near: "bg-status-pending",
  over: "bg-status-rejected",
};

const BADGE = {
  ok: "border-status-published/25 bg-status-published-soft text-status-published",
  near: "border-status-pending/25 bg-status-pending-soft text-status-pending",
  over: "border-status-rejected/25 bg-status-rejected-soft text-status-rejected",
};

/** Peak scheduled cohort against seating capacity, highlighting near and over capacity halls. */
export default function VenueCapacityChart({
  venues = [],
  entries = [],
  heading = "Venue capacity utilisation",
  limit = 8,
  className,
}) {
  const rows = useMemo(
    () =>
      venueUtilisation(venues, entries)
        .filter((row) => row.capacity > 0)
        .sort((a, b) => b.ratio - a.ratio || String(a.venue.name).localeCompare(String(b.venue.name)))
        .slice(0, limit),
    [venues, entries, limit],
  );

  if (!rows.length) return null;

  return (
    <section
      aria-label={heading}
      className={cn("no-print rounded-md border border-portal-rule bg-card", className)}
    >
      <header className="border-b border-portal-rule px-4 py-2.5">
        <h2 className="text-[12.5px] font-semibold text-foreground">{heading}</h2>
        <p className="text-[11px] leading-4 text-muted-foreground">
          Peak scheduled cohort against seating capacity. Near capacity at 85% of seats.
        </p>
      </header>

      <ul className="divide-y divide-portal-rule/60">
        {rows.map(({ venue, sessions, peak, capacity, ratio, status }) => {
          const percent = Math.round(ratio * 100);
          const width = Math.min(100, Math.max(0, percent));
          return (
            <li key={venue.id} className="px-4 py-2.5">
              <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
                <div className="min-w-0">
                  <p className="truncate text-[12px] font-medium text-foreground">{venue.name}</p>
                  <p className="text-[10.5px] text-muted-foreground">
                    {venue.building} · {sessions} {sessions === 1 ? "paper" : "papers"}
                  </p>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  <span className="numeric font-mono text-[11px] text-muted-foreground">
                    {peak} / {capacity}
                  </span>
                  <span
                    className={cn(
                      "numeric inline-flex items-center rounded-[3px] border px-1.5 py-[1px] text-[10px] font-semibold uppercase tracking-[0.06em]",
                      BADGE[status],
                    )}
                  >
                    {UTILISATION_LABELS[status]} · {percent}%
                  </span>
                </div>
              </div>
              <div
                role="img"
                aria-label={`${venue.name}: ${peak} of ${capacity} seats used, ${UTILISATION_LABELS[status]}`}
                className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-secondary"
              >
                <span
                  className={cn("block h-full rounded-full", BAR[status])}
                  style={{ width: `${width}%` }}
                />
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}