import { useMemo } from "react";
import { examDistribution } from "@/lib/chart-data";
import { CELL_STATE } from "@/lib/heatmap";
import { formatExamDate } from "@/lib/timetable";
import { cn } from "@/lib/utils";

const FILL = {
  [CELL_STATE.NORMAL]: "fill-portal-accent",
  [CELL_STATE.HEAVY]: "fill-status-pending",
  [CELL_STATE.CLASH]: "fill-status-rejected",
};

const LEGEND = [
  { label: "Normal", swatch: "bg-portal-accent" },
  { label: "Heavy load", swatch: "bg-status-pending" },
  { label: "Clash or over capacity", swatch: "bg-status-rejected" },
];

/** Exams per day (stacked by time slot) and cohort load per time slot. */
export default function ExamLoadChart({
  entries = [],
  venues = [],
  heading = "Exam distribution",
  className,
}) {
  const { days, slots, max, maxCohort } = useMemo(
    () => examDistribution(entries, venues),
    [entries, venues],
  );

  if (!days.length) return null;

  return (
    <section
      aria-label={heading}
      className={cn("no-print rounded-md border border-portal-rule bg-card", className)}
    >
      <header className="border-b border-portal-rule px-4 py-2.5">
        <h2 className="text-[12.5px] font-semibold text-foreground">{heading}</h2>
        <p className="text-[11px] leading-4 text-muted-foreground">
          Exams per day and cohort load by time slot for the active revision.
        </p>
      </header>

      <div className="grid gap-5 px-4 py-4 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
        <div className="min-w-0">
          <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">
            Exams per day
          </p>
          <svg
            viewBox="0 0 100 52"
            preserveAspectRatio="none"
            role="img"
            aria-label={`Exams per day: ${days
              .map((day) => `${formatExamDate(day.date)} ${day.total}`)
              .join(", ")}`}
            className="mt-2 h-28 w-full"
          >
            {days.map((day, index) => {
              const columnWidth = 100 / days.length;
              const barWidth = Math.min(columnWidth * 0.56, 12);
              const x = index * columnWidth + (columnWidth - barWidth) / 2;
              let y = 48;
              return day.segments.map((segment) => {
                const height = Math.max((segment.count / max) * 44, 1.5);
                y -= height;
                return (
                  <rect
                    key={segment.key}
                    x={x}
                    y={y}
                    width={barWidth}
                    height={height}
                    rx="0.6"
                    className={FILL[segment.state]}
                  >
                    <title>{`${formatExamDate(day.date)} ${segment.slot}: ${segment.count} ${
                      segment.count === 1 ? "exam" : "exams"
                    }`}</title>
                  </rect>
                );
              });
            })}
            <line x1="0" y1="48" x2="100" y2="48" className="stroke-portal-rule" strokeWidth="0.5" />
          </svg>
          <div className="mt-1 flex w-full">
            {days.map((day) => (
              <span
                key={day.date}
                title={formatExamDate(day.date)}
                style={{ width: `${100 / days.length}%` }}
                className="numeric min-w-0 truncate px-0.5 text-center text-[9.5px] text-muted-foreground"
              >
                {day.label}
              </span>
            ))}
          </div>
          <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[10px] text-muted-foreground">
            {LEGEND.map((item) => (
              <span key={item.label} className="inline-flex items-center gap-1.5">
                <span aria-hidden="true" className={cn("inline-block h-2 w-2 rounded-[2px]", item.swatch)} />
                {item.label}
              </span>
            ))}
          </div>
        </div>

        <div className="min-w-0">
          <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">
            Cohort load by slot
          </p>
          <ul className="mt-2 space-y-2">
            {slots.map((slot) => (
              <li
                key={slot.slot}
                className="grid grid-cols-[42px_minmax(0,1fr)_auto] items-center gap-2"
              >
                <span className="numeric font-mono text-[11px] text-muted-foreground">
                  {slot.slot}
                </span>
                <span className="h-1.5 overflow-hidden rounded-full bg-secondary">
                  <span
                    className="block h-full rounded-full bg-portal-accent"
                    style={{ width: `${maxCohort ? (slot.cohort / maxCohort) * 100 : 0}%` }}
                  />
                </span>
                <span className="numeric whitespace-nowrap text-[10.5px] text-muted-foreground">
                  {slot.exams} {slot.exams === 1 ? "paper" : "papers"} · {slot.cohort}
                </span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}