import { useMemo } from "react";
import { CalendarRange } from "lucide-react";
import { examPeriodSummary } from "@/lib/chart-data";
import { formatExamDate } from "@/lib/timetable";
import { cn } from "@/lib/utils";

/**
 * Public examination period overview: papers per day and a progress bar through
 * the period. Derived only from the public date field of the six public fields.
 */
export default function ScheduleDensityStrip({ rows = [] }) {
  const summary = useMemo(() => examPeriodSummary(rows, new Date()), [rows]);

  if (!summary) return null;

  const { days, first, last, today, total, span, state, dayOfPeriod, daysUntilStart, max, progress } =
    summary;

  const statusLabel =
    state === "upcoming"
      ? `Starts in ${daysUntilStart} ${daysUntilStart === 1 ? "day" : "days"}`
      : state === "ended"
        ? "Examination period ended"
        : `Day ${dayOfPeriod} of ${span}`;

  return (
    <section
      aria-label="Examination period overview"
      className="no-print rounded-md border border-portal-rule bg-card"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-portal-rule px-4 py-2.5">
        <div className="flex min-w-0 items-center gap-2.5">
          <CalendarRange
            aria-hidden="true"
            strokeWidth={1.7}
            className="h-4 w-4 shrink-0 text-portal-accent"
          />
          <div className="min-w-0">
            <h2 className="text-[12.5px] font-semibold text-foreground">Examination period</h2>
            <p className="numeric text-[11px] leading-4 text-muted-foreground">
              {formatExamDate(first)} – {formatExamDate(last)} · {span}{" "}
              {span === 1 ? "day" : "days"} · {total} {total === 1 ? "paper" : "papers"}
            </p>
          </div>
        </div>
        <span className="numeric inline-flex shrink-0 items-center rounded-full border border-portal-brass/30 bg-portal-brass/[0.07] px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.08em] text-portal-brass">
          {statusLabel}
        </span>
      </div>

      <div className="px-4 py-3.5">
        <div
          role="img"
          aria-label={`Papers per examination day: ${days
            .map((day) => `${formatExamDate(day.date)} ${day.count}`)
            .join(", ")}`}
          className="flex items-end gap-1"
        >
          {days.map((day) => (
            <div key={day.date} className="flex min-w-0 flex-1 flex-col items-center gap-1">
              <span className="numeric text-[9.5px] text-muted-foreground">{day.count}</span>
              <span
                className={cn(
                  "w-full max-w-[36px] rounded-t-[2px]",
                  day.date === today ? "bg-portal-brass" : "bg-portal-accent",
                )}
                style={{ height: `${Math.max(10, (day.count / max) * 38)}px` }}
              />
              <span
                title={formatExamDate(day.date)}
                className="numeric w-full truncate text-center text-[9px] text-muted-foreground"
              >
                {day.label}
              </span>
            </div>
          ))}
        </div>

        <div
          role="progressbar"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={Math.round(progress * 100)}
          aria-label="Progress through the examination period"
          className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-secondary"
        >
          <span
            className="block h-full rounded-full bg-portal-accent"
            style={{ width: `${progress * 100}%` }}
          />
        </div>
      </div>
    </section>
  );
}