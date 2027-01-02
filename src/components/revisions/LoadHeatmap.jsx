import { X } from "lucide-react";
import { shortExamDate } from "@/lib/chart-data";
import { CELL_STATE, cellStateLabel } from "@/lib/heatmap";
import { formatExamDate } from "@/lib/timetable";
import { cn } from "@/lib/utils";

const CELL_CLASS = {
  [CELL_STATE.NORMAL]:
    "border-portal-rule bg-secondary/50 text-foreground hover:bg-secondary",
  [CELL_STATE.HEAVY]:
    "border-status-pending/40 bg-status-pending-soft text-status-pending hover:bg-status-pending-soft/80",
  [CELL_STATE.CLASH]:
    "border-status-rejected/60 bg-status-rejected-soft text-status-rejected ring-1 ring-inset ring-status-rejected/35 hover:bg-status-rejected-soft/80",
};

const LEGEND = [
  {
    state: CELL_STATE.NORMAL,
    swatch: "border-portal-rule bg-secondary/70",
    label: "Normal load",
  },
  {
    state: CELL_STATE.HEAVY,
    swatch: "border-status-pending/40 bg-status-pending-soft",
    label: "Heavy load",
  },
  {
    state: CELL_STATE.CLASH,
    swatch:
      "border-status-rejected/60 bg-status-rejected-soft ring-1 ring-inset ring-status-rejected/35",
    label: "Clash or over capacity",
  },
];

/**
 * Days × time slots matrix. Selecting a cell reports { date, slot } so the
 * table or grid below can filter to that slot; selecting it again clears.
 */
export default function LoadHeatmap({
  heatmap,
  selection = null,
  onSelect,
  heading = "Exam-load heatmap",
  caption,
}) {
  if (!heatmap?.rows?.length) return null;

  const selectedKey = selection ? `${selection.date}|${selection.slot}` : null;

  const handleCell = (cell) => {
    if (!cell.count) return;
    if (selectedKey === cell.key) onSelect?.(null);
    else onSelect?.({ date: cell.date, slot: cell.slot });
  };

  return (
    <section aria-label={heading} className="no-print rounded-md border border-portal-rule bg-card">
      <div className="flex flex-wrap items-start justify-between gap-2 border-b border-portal-rule px-4 py-2.5">
        <div className="min-w-0">
          <h2 className="text-[12.5px] font-semibold text-foreground">{heading}</h2>
          <p className="text-[11px] leading-4 text-muted-foreground">
            {caption ??
              "Exam count and cohort load per day and time slot. Select a cell to filter."}
          </p>
        </div>
        {selectedKey ? (
          <button
            type="button"
            onClick={() => onSelect?.(null)}
            className="inline-flex h-8 items-center gap-1.5 rounded-[4px] border border-input bg-card px-2.5 text-[11.5px] font-medium text-foreground transition-colors hover:bg-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-portal-accent/35 focus-visible:ring-offset-1"
          >
            <X aria-hidden="true" strokeWidth={2} className="h-3.5 w-3.5" />
            Clear filter
          </button>
        ) : null}
      </div>

      <div className="px-3 py-3">
        <table className="w-full table-fixed border-separate border-spacing-1 text-left">
          <caption className="sr-only">
            {heading}: days by time slots with the exam count and cohort load for each slot.
          </caption>
          <colgroup>
            <col className="w-[68px] sm:w-[104px]" />
            {heatmap.slots.map((slot) => (
              <col key={slot} />
            ))}
          </colgroup>
          <thead>
            <tr>
              <th
                scope="col"
                className="px-1 pb-1 text-[9.5px] font-semibold uppercase tracking-[0.1em] text-muted-foreground"
              >
                Day
              </th>
              {heatmap.slots.map((slot) => (
                <th
                  key={slot}
                  scope="col"
                  className="numeric px-1 pb-1 text-center font-mono text-[10px] font-medium text-muted-foreground"
                >
                  {slot}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {heatmap.rows.map((row) => (
              <tr key={row.date}>
                <th
                  scope="row"
                  title={formatExamDate(row.date)}
                  className="numeric whitespace-nowrap px-1 py-1 text-[10.5px] font-medium text-foreground"
                >
                  {shortExamDate(row.date)}
                </th>
                {row.cells.map((cell) => {
                  const selected = selectedKey === cell.key;
                  return (
                    <td key={cell.key} className="p-0">
                      <button
                        type="button"
                        onClick={() => handleCell(cell)}
                        disabled={!cell.count}
                        aria-pressed={selected}
                        aria-label={`${formatExamDate(cell.date)} ${cell.slot}: ${cell.count} ${
                          cell.count === 1 ? "exam" : "exams"
                        }, cohort ${cell.cohort}, ${cellStateLabel(cell.state)}`}
                        title={
                          cell.messages.length
                            ? cell.messages.join(" ")
                            : cellStateLabel(cell.state)
                        }
                        className={cn(
                          "flex h-10 w-full flex-col items-center justify-center gap-0.5 rounded-[4px] border px-1 text-[11px] leading-none transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-portal-accent/40",
                          cell.count
                            ? CELL_CLASS[cell.state]
                            : "cursor-default border-portal-rule/50 bg-transparent text-muted-foreground/40",
                          selected && "outline outline-2 outline-offset-1 outline-portal-accent",
                        )}
                      >
                        {cell.count ? (
                          <>
                            <span className="numeric font-semibold">{cell.count}</span>
                            <span className="numeric text-[9.5px] opacity-75">
                              {cell.cohort}
                            </span>
                          </>
                        ) : (
                          <span aria-hidden="true">·</span>
                        )}
                      </button>
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 border-t border-portal-rule px-4 py-2 text-[10.5px] text-muted-foreground">
        {LEGEND.map((item) => (
          <span key={item.state} className="inline-flex items-center gap-1.5">
            <span
              aria-hidden="true"
              className={cn("inline-block h-2.5 w-2.5 rounded-[2px] border", item.swatch)}
            />
            {item.label}
          </span>
        ))}
        <span className="numeric ml-auto">count · cohort</span>
      </div>
    </section>
  );
}