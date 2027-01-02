import { Pin } from "lucide-react";
import { formatExamDate } from "@/lib/timetable";
import { cn } from "@/lib/utils";

function PinButton({ paper, onTogglePin }) {
  return (
    <button
      type="button"
      onClick={() => onTogglePin(paper.pinKey)}
      aria-pressed={Boolean(paper.pinned)}
      aria-label={
        paper.pinned ? `Unpin ${paper.code} from My Exams` : `Pin ${paper.code} to My Exams`
      }
      title={paper.pinned ? "Remove from My Exams" : "Add to My Exams"}
      className="no-print grid h-7 w-7 shrink-0 place-items-center rounded-[3px] text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-portal-accent/35"
    >
      <Pin
        aria-hidden="true"
        strokeWidth={1.8}
        className={cn("h-3.5 w-3.5", paper.pinned && "fill-current text-portal-accent")}
      />
    </button>
  );
}

/**
 * Time-slot grid: one column per examination date, one row per start time.
 * It only renders the fields each entry carries, so the public view can pass
 * its six public fields and nothing internal. Narrow screens get the same
 * papers grouped by day as stacked cards.
 */
export default function ScheduleGrid({
  entries = [],
  caption,
  emptyMessage = "No papers to show.",
  onTogglePin,
}) {
  if (!entries.length) {
    return (
      <div className="rounded-md border border-portal-rule bg-card px-6 py-10 text-center text-[12.5px] text-muted-foreground">
        {emptyMessage}
      </div>
    );
  }

  const dates = [...new Set(entries.map((entry) => entry.date))].sort();
  const slots = [...new Set(entries.map((entry) => entry.startTime))].sort();

  const papersAt = (date, slot) =>
    entries.filter((entry) => entry.date === date && entry.startTime === slot);

  return (
    <>
      <div
        data-view="table"
        className="print-flat hidden overflow-hidden rounded-md border border-portal-rule bg-card md:block"
      >
        <table className="w-full table-fixed border-collapse text-left align-top text-[12px]">
          <caption className="sr-only">{caption}</caption>
          <colgroup>
            <col className="w-[64px]" />
            {dates.map((date) => (
              <col key={date} />
            ))}
          </colgroup>
          <thead>
            <tr className="border-b border-portal-rule bg-secondary/60">
              <th
                scope="col"
                className="px-2.5 py-2.5 text-[10px] font-semibold uppercase tracking-[0.12em] text-muted-foreground"
              >
                Time
              </th>
              {dates.map((date) => (
                <th
                  key={date}
                  scope="col"
                  className="numeric px-2.5 py-2.5 text-[11px] font-semibold text-foreground"
                >
                  {formatExamDate(date)}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {slots.map((slot) => (
              <tr key={slot} className="border-b border-portal-rule/60 last:border-b-0">
                <th
                  scope="row"
                  className="numeric whitespace-nowrap border-r border-portal-rule/60 bg-secondary/30 px-2 py-3 align-top font-mono text-[11.5px] font-medium text-foreground"
                >
                  {slot}
                </th>
                {dates.map((date) => {
                  const papers = papersAt(date, slot);
                  return (
                    <td
                      key={`${date}-${slot}`}
                      className="border-r border-portal-rule/60 px-1.5 py-1.5 align-top last:border-r-0"
                    >
                      {papers.length === 0 ? (
                        <span aria-hidden="true" className="block h-8" />
                      ) : (
                        <ul className="space-y-1.5">
                          {papers.map((paper) => (
                            <li
                              key={paper.key ?? `${paper.code}-${paper.startTime}`}
                              className="rounded-[4px] border border-portal-rule bg-background px-2 py-2"
                            >
                              <div className="flex items-start justify-between gap-1.5">
                                <p className="min-w-0 break-words font-mono text-[11px] font-medium text-portal-accent">
                                  {paper.code}
                                </p>
                                {onTogglePin && paper.pinKey ? (
                                  <PinButton paper={paper} onTogglePin={onTogglePin} />
                                ) : null}
                              </div>
                              <p className="mt-0.5 break-words text-[11.5px] leading-4 text-foreground">
                                {paper.title}
                              </p>
                              <p className="numeric mt-1 text-[11px] text-muted-foreground">
                                {paper.time}
                                {paper.duration ? ` · ${paper.duration}` : ""}
                              </p>
                              <p className="break-words text-[11px] text-muted-foreground">
                                {paper.venue}
                              </p>
                              {paper.meta ? (
                                <p className="numeric mt-1 text-[11px] text-muted-foreground">
                                  {paper.meta}
                                </p>
                              ) : null}
                            </li>
                          ))}
                        </ul>
                      )}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div data-view="cards" className="space-y-2.5 md:hidden">
        {dates.map((date) => {
          const dayEntries = entries
            .filter((entry) => entry.date === date)
            .sort((a, b) => String(a.startTime ?? "").localeCompare(String(b.startTime ?? "")));
          if (!dayEntries.length) return null;
          return (
            <section
              key={date}
              className="print-flat overflow-hidden rounded-md border border-portal-rule bg-card"
            >
              <h3 className="numeric border-b border-portal-rule bg-secondary/50 px-3 py-2 text-[11.5px] font-semibold text-foreground">
                {formatExamDate(date)}
              </h3>
              <ul className="divide-y divide-portal-rule/60">
                {dayEntries.map((paper) => (
                  <li
                    key={paper.key ?? `${paper.code}-${paper.startTime}`}
                    className="flex items-start justify-between gap-2 px-3 py-2.5"
                  >
                    <div className="min-w-0">
                      <p className="font-mono text-[11.5px] font-medium text-portal-accent">
                        {paper.code}
                      </p>
                      <p className="mt-0.5 break-words text-[12.5px] leading-snug text-foreground">
                        {paper.title}
                      </p>
                      <p className="numeric mt-1 text-[11px] text-muted-foreground">
                        {paper.time}
                        {paper.duration ? ` · ${paper.duration}` : ""}
                      </p>
                      <p className="break-words text-[11px] text-muted-foreground">{paper.venue}</p>
                      {paper.meta ? (
                        <p className="numeric mt-1 text-[11px] text-muted-foreground">
                          {paper.meta}
                        </p>
                      ) : null}
                    </div>
                    {onTogglePin && paper.pinKey ? (
                      <PinButton paper={paper} onTogglePin={onTogglePin} />
                    ) : null}
                  </li>
                ))}
              </ul>
            </section>
          );
        })}
      </div>
    </>
  );
}