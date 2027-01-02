import { Pin } from "lucide-react";
import { examKey } from "@/lib/my-exams";
import { formatExamDate } from "@/lib/timetable";
import { cn } from "@/lib/utils";

const HEADINGS = [
  { key: "code", label: "Course code" },
  { key: "title", label: "Course title" },
  { key: "date", label: "Date" },
  { key: "time", label: "Time" },
  { key: "duration", label: "Duration" },
  { key: "venue", label: "Venue" },
];

function PinButton({ row, pinned, onTogglePin }) {
  return (
    <button
      type="button"
      onClick={() => onTogglePin(examKey(row))}
      aria-pressed={pinned}
      aria-label={
        pinned ? `Unpin ${row.code} from My Exams` : `Pin ${row.code} to My Exams`
      }
      title={pinned ? "Remove from My Exams" : "Add to My Exams"}
      className="grid h-7 w-7 shrink-0 place-items-center rounded-[3px] text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-portal-accent/35"
    >
      <Pin
        aria-hidden="true"
        strokeWidth={1.8}
        className={cn("h-3.5 w-3.5", pinned && "fill-current text-portal-accent")}
      />
    </button>
  );
}

function termClass() {
  return "text-[9.5px] font-semibold uppercase tracking-[0.1em] text-muted-foreground";
}

/**
 * Presentational table. It renders exactly the six public fields, nothing else,
 * so no internal record can leak through this component. The optional pin
 * column only toggles a local My Exams key built from those public fields.
 *
 * Desktop and tablet show a fixed-layout table that always fits its container;
 * narrow screens show the same rows as stacked cards.
 */
export default function PublicTimetableTable({ rows = [], pinnedKeys = [], onTogglePin }) {
  const pinned = new Set(pinnedKeys);

  return (
    <>
      <div
        data-view="table"
        className="print-flat hidden overflow-hidden rounded-md border border-portal-rule bg-card md:block"
      >
        <table className="w-full table-fixed border-collapse text-left align-top text-[12px]">
          <caption className="sr-only">
            Published examination timetable. Course code, course title, date, time, duration and
            venue for each paper.
          </caption>
          <colgroup>
            <col className="w-[11%]" />
            <col />
            <col className="w-[15%]" />
            <col className="w-[13%]" />
            <col className="w-[11%]" />
            <col className="w-[21%]" />
            {onTogglePin ? <col className="no-print w-[44px]" /> : null}
          </colgroup>
          <thead>
            <tr className="border-b border-portal-rule bg-secondary/60">
              {HEADINGS.map((heading) => (
                <th
                  key={heading.key}
                  scope="col"
                  className="px-2.5 py-2.5 text-[10px] font-semibold uppercase leading-tight tracking-[0.1em] text-muted-foreground"
                >
                  {heading.label}
                </th>
              ))}
              {onTogglePin ? (
                <th scope="col" className="no-print px-2 py-2.5">
                  <span className="sr-only">Pin to My Exams</span>
                </th>
              ) : null}
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => {
              const key = examKey(row);
              const isPinned = pinned.has(key);
              return (
                <tr
                  key={`${row.code}-${row.date}-${row.time}`}
                  className="border-b border-portal-rule/60 transition-colors last:border-b-0 hover:bg-secondary/40"
                >
                  <td className="break-words px-2.5 py-2.5 font-mono text-[11.5px] font-medium text-portal-accent">
                    {row.code}
                  </td>
                  <td className="break-words px-2.5 py-2.5 text-foreground">{row.title}</td>
                  <td className="numeric px-2.5 py-2.5 text-foreground/90">
                    {formatExamDate(row.date)}
                  </td>
                  <td className="numeric px-2.5 py-2.5 text-foreground/90">{row.time}</td>
                  <td className="numeric px-2.5 py-2.5 text-foreground/90">{row.duration}</td>
                  <td className="break-words px-2.5 py-2.5 text-foreground/90">{row.venue}</td>
                  {onTogglePin ? (
                    <td className="no-print px-2 py-2.5">
                      <PinButton row={row} pinned={isPinned} onTogglePin={onTogglePin} />
                    </td>
                  ) : null}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <ul data-view="cards" className="space-y-2 md:hidden">
        {rows.map((row) => {
          const key = examKey(row);
          const isPinned = pinned.has(key);
          return (
            <li
              key={`${row.code}-${row.date}-${row.time}`}
              className="print-flat rounded-md border border-portal-rule bg-card px-3.5 py-3"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="font-mono text-[12px] font-medium text-portal-accent">{row.code}</p>
                  <p className="mt-0.5 text-[13px] font-medium leading-snug text-foreground">
                    {row.title}
                  </p>
                </div>
                {onTogglePin ? (
                  <PinButton row={row} pinned={isPinned} onTogglePin={onTogglePin} />
                ) : null}
              </div>
              <dl className="mt-2 grid grid-cols-2 gap-x-3 gap-y-1.5 text-[12px]">
                <div>
                  <dt className={termClass()}>Date</dt>
                  <dd className="numeric text-foreground/90">{formatExamDate(row.date)}</dd>
                </div>
                <div>
                  <dt className={termClass()}>Time</dt>
                  <dd className="numeric text-foreground/90">{row.time}</dd>
                </div>
                <div>
                  <dt className={termClass()}>Duration</dt>
                  <dd className="numeric text-foreground/90">{row.duration}</dd>
                </div>
                <div>
                  <dt className={termClass()}>Venue</dt>
                  <dd className="break-words text-foreground/90">{row.venue}</dd>
                </div>
              </dl>
            </li>
          );
        })}
      </ul>
    </>
  );
}