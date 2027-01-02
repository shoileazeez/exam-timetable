import { CalendarClock } from "lucide-react";
import { countdownLabel } from "@/lib/my-exams";
import { formatExamDate } from "@/lib/timetable";

/** Compact strip showing how many days until the next pinned exam. */
export default function NextExamStrip({ next, pinnedCount = 0 }) {
  if (!pinnedCount) return null;

  if (!next) {
    return (
      <section
        aria-label="Next pinned exam"
        className="no-print rounded-md border border-portal-rule bg-card"
      >
        <div className="flex items-center gap-3 px-4 py-3">
          <span
            aria-hidden="true"
            className="grid h-8 w-8 shrink-0 place-items-center rounded-[4px] border border-portal-rule bg-secondary text-muted-foreground"
          >
            <CalendarClock strokeWidth={1.7} className="h-4 w-4" />
          </span>
          <p className="text-[12px] text-muted-foreground">
            No upcoming pinned exams. Your pinned papers are all in the past.
          </p>
        </div>
      </section>
    );
  }

  const { row, days } = next;

  return (
    <section
      aria-label="Next pinned exam"
      className="no-print rounded-md border border-portal-rule bg-card"
    >
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2 px-4 py-3">
        <span
          aria-hidden="true"
          className="grid h-8 w-8 shrink-0 place-items-center rounded-[4px] border border-portal-rule bg-secondary text-portal-accent"
        >
          <CalendarClock strokeWidth={1.7} className="h-4 w-4" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-[9.5px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
            Next pinned exam
          </p>
          <p className="mt-0.5 flex flex-wrap items-baseline gap-x-2 gap-y-0.5 text-[12.5px] text-foreground">
            <span className="font-mono text-[12px] font-medium text-portal-accent">{row.code}</span>
            <span className="min-w-0 truncate">{row.title}</span>
            <span className="numeric text-muted-foreground">
              {formatExamDate(row.date)} · {row.time} · {row.venue}
            </span>
          </p>
        </div>
        <span className="numeric inline-flex shrink-0 items-center rounded-full border border-portal-brass/30 bg-portal-brass/[0.07] px-2.5 py-1 text-[10.5px] font-semibold uppercase tracking-[0.08em] text-portal-brass">
          {countdownLabel(days)}
        </span>
      </div>
      {pinnedCount > 1 ? (
        <p className="numeric border-t border-portal-rule px-4 py-1.5 text-[11px] text-muted-foreground">
          {pinnedCount} pinned exams · export them as a calendar file from the toolbar.
        </p>
      ) : null}
    </section>
  );
}