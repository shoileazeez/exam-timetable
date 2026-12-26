import { useMemo, useState } from "react";
import { offeringBreakdown } from "@/lib/chart-data";
import { cn } from "@/lib/utils";

const GROUP_OPTIONS = [
  { id: "department", label: "Department" },
  { id: "level", label: "Level" },
];

/** Department / level breakdown of courses scheduled in the draft vs still missing. */
export default function OfferingsBreakdownChart({
  offerings = [],
  missingCodes,
  heading = "Scheduled vs unscheduled",
  className,
}) {
  const [groupBy, setGroupBy] = useState("department");
  const groups = useMemo(
    () => offeringBreakdown(offerings, missingCodes, groupBy),
    [offerings, missingCodes, groupBy],
  );

  if (!offerings.length) return null;

  const max = Math.max(1, ...groups.map((group) => group.total));

  return (
    <section
      aria-label={heading}
      className={cn("no-print rounded-md border border-portal-rule bg-card", className)}
    >
      <header className="flex flex-wrap items-start justify-between gap-2 border-b border-portal-rule px-4 py-2.5">
        <div className="min-w-0">
          <h2 className="text-[12.5px] font-semibold text-foreground">{heading}</h2>
          <p className="text-[11px] leading-4 text-muted-foreground">
            Courses in the current draft revision compared with those still missing.
          </p>
        </div>
        <div
          role="group"
          aria-label="Group breakdown by"
          className="inline-flex shrink-0 rounded-[4px] border border-input bg-card p-0.5"
        >
          {GROUP_OPTIONS.map((option) => {
            const active = groupBy === option.id;
            return (
              <button
                key={option.id}
                type="button"
                onClick={() => setGroupBy(option.id)}
                aria-pressed={active}
                className={cn(
                  "h-7 rounded-[3px] px-2.5 text-[11px] font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-portal-accent/35",
                  active
                    ? "bg-primary text-primary-foreground"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                {option.label}
              </button>
            );
          })}
        </div>
      </header>

      <ul className="space-y-2.5 px-4 py-3.5">
        {groups.map((group) => (
          <li key={group.key}>
            <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5">
              <p className="min-w-0 truncate text-[12px] font-medium text-foreground">
                {group.label}
              </p>
              <p className="numeric text-[10.5px] text-muted-foreground">
                {group.scheduled} scheduled · {group.unscheduled} unscheduled
              </p>
            </div>
            <div
              role="img"
              aria-label={`${group.label}: ${group.scheduled} of ${group.total} courses scheduled in the draft`}
              className="mt-1 flex h-2 w-full overflow-hidden rounded-full bg-secondary"
            >
              <span
                className="block h-full bg-status-published"
                style={{ width: `${(group.scheduled / max) * 100}%` }}
              />
              <span
                className="block h-full bg-status-pending"
                style={{ width: `${(group.unscheduled / max) * 100}%` }}
              />
            </div>
          </li>
        ))}
      </ul>

      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 border-t border-portal-rule px-4 py-2 text-[10.5px] text-muted-foreground">
        <span className="inline-flex items-center gap-1.5">
          <span aria-hidden="true" className="inline-block h-2 w-2 rounded-[2px] bg-status-published" />
          Scheduled in draft
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span aria-hidden="true" className="inline-block h-2 w-2 rounded-[2px] bg-status-pending" />
          Missing from draft
        </span>
      </div>
    </section>
  );
}