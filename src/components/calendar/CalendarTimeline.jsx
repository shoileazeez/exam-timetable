import { CheckCircle2, CircleDot, Clock, Pencil } from "lucide-react";
import { cn } from "@/lib/utils";
import { MILESTONE_STATUS_LABELS, categoryLabel, milestoneStatus } from "@/lib/calendar-api";
import { formatExamDate } from "@/lib/timetable";

const NODE = {
  completed: {
    icon: CheckCircle2,
    ring: "border-status-published/40 bg-status-published-soft text-status-published",
    badge: "border-status-published/25 bg-status-published-soft text-status-published",
  },
  active: {
    icon: CircleDot,
    ring: "border-status-pending/50 bg-status-pending-soft text-status-pending",
    badge: "border-status-pending/25 bg-status-pending-soft text-status-pending",
  },
  upcoming: {
    icon: Clock,
    ring: "border-portal-rule bg-card text-muted-foreground",
    badge: "border-portal-rule bg-secondary text-muted-foreground",
  },
};

function dateLabel(milestone) {
  const start = formatExamDate(milestone.date);
  return milestone.endDate ? `${start} to ${formatExamDate(milestone.endDate)}` : start;
}

/** Vertical milestone timeline: Completed, Active and Upcoming nodes. */
export default function CalendarTimeline({ milestones = [], today, onEdit }) {
  if (!milestones.length) {
    return (
      <div className="rounded-md border border-portal-rule bg-card px-6 py-10 text-center text-[12.5px] text-muted-foreground">
        No milestones have been added yet.
      </div>
    );
  }

  return (
    <ol className="space-y-0">
      {milestones.map((milestone, index) => {
        const status = milestoneStatus(milestone, today);
        const node = NODE[status] ?? NODE.upcoming;
        const Icon = node.icon;
        return (
          <li key={milestone.id} className="relative flex gap-4 pb-6 last:pb-0">
            {index < milestones.length - 1 ? (
              <span
                aria-hidden="true"
                className="absolute bottom-0 left-[15px] top-9 w-px bg-portal-rule"
              />
            ) : null}
            <span
              className={cn(
                "relative z-10 grid h-8 w-8 shrink-0 place-items-center rounded-full border",
                node.ring,
              )}
            >
              <Icon aria-hidden="true" strokeWidth={1.9} className="h-4 w-4" />
            </span>

            <div className="min-w-0 flex-1 rounded-md border border-portal-rule bg-card px-4 py-3">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="numeric text-[11.5px] font-medium text-portal-accent">
                    {dateLabel(milestone)}
                  </p>
                  <h3 className="mt-0.5 font-heading text-[15px] font-semibold leading-snug text-foreground">
                    {milestone.title}
                  </h3>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  <span
                    className={cn(
                      "inline-flex items-center rounded-[3px] border px-1.5 py-[1px] text-[10px] font-semibold uppercase tracking-[0.08em]",
                      node.badge,
                    )}
                  >
                    {MILESTONE_STATUS_LABELS[status]}
                  </span>
                  {onEdit ? (
                    <button
                      type="button"
                      onClick={() => onEdit(milestone)}
                      aria-label={`Edit ${milestone.title}`}
                      className="grid h-7 w-7 place-items-center rounded-[3px] text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-portal-accent/35"
                    >
                      <Pencil aria-hidden="true" strokeWidth={1.8} className="h-3.5 w-3.5" />
                    </button>
                  ) : null}
                </div>
              </div>

              {milestone.description ? (
                <p className="mt-1.5 text-[12.5px] leading-5 text-muted-foreground">
                  {milestone.description}
                </p>
              ) : null}

              <p className="mt-2 text-[10px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">
                {categoryLabel(milestone.category)}
              </p>
            </div>
          </li>
        );
      })}
    </ol>
  );
}