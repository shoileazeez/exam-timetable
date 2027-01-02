import { ArrowRight } from "lucide-react";
import { formatExamDate } from "@/lib/timetable";

function slotText(entry) {
  return `${formatExamDate(entry.date)} · ${entry.startTime}–${entry.endTime}`;
}

function ChangeCard({ diff }) {
  const { entry, previous, moved, venueChanged } = diff;
  if (!previous) return null;

  return (
    <li className="rounded-[4px] border border-portal-rule bg-background px-3 py-2.5">
      <p className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
        <span className="font-mono text-[11.5px] font-medium text-foreground">{entry.code}</span>
        <span className="min-w-0 text-[12px] text-muted-foreground">{entry.title}</span>
      </p>
      <div className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[11.5px]">
        {moved ? (
          <span className="flex flex-wrap items-center gap-1.5">
            <span className="numeric whitespace-nowrap text-muted-foreground line-through">
              {slotText(previous)}
            </span>
            <ArrowRight
              aria-hidden="true"
              strokeWidth={1.8}
              className="h-3 w-3 shrink-0 text-muted-foreground"
            />
            <span className="numeric whitespace-nowrap font-medium text-foreground">
              {slotText(entry)}
            </span>
          </span>
        ) : null}
        {venueChanged ? (
          <span className="flex flex-wrap items-center gap-1.5">
            <span className="text-muted-foreground line-through">{previous.venue}</span>
            <ArrowRight
              aria-hidden="true"
              strokeWidth={1.8}
              className="h-3 w-3 shrink-0 text-muted-foreground"
            />
            <span className="font-medium text-foreground">{entry.venue}</span>
          </span>
        ) : null}
      </div>
    </li>
  );
}

function AddedCard({ entry }) {
  return (
    <li className="rounded-[4px] border border-status-published/25 bg-status-published-soft/60 px-3 py-2 text-[11.5px]">
      <p className="flex flex-wrap items-baseline gap-x-2">
        <span className="font-mono text-[11.5px] font-medium text-foreground">{entry.code}</span>
        <span className="text-[10px] font-semibold uppercase tracking-[0.1em] text-status-published">
          New paper
        </span>
      </p>
      <p className="numeric mt-1 text-muted-foreground">
        {slotText(entry)} · {entry.venue}
      </p>
    </li>
  );
}

function RemovedCard({ entry }) {
  return (
    <li className="rounded-[4px] border border-portal-rule bg-background px-3 py-2 text-[11.5px]">
      <p className="flex flex-wrap items-baseline gap-x-2">
        <span className="font-mono text-[11.5px] font-medium text-foreground">{entry.code}</span>
        <span className="text-[10px] font-semibold uppercase tracking-[0.1em] text-muted-foreground">
          Removed
        </span>
      </p>
      <p className="numeric mt-1 text-muted-foreground line-through">
        {slotText(entry)} · {entry.venue}
      </p>
    </li>
  );
}

/** Visual before → after cards for the changed papers, plus added and removed. */
export default function ChangeDiffCards({ diff }) {
  const changed = diff?.changed ?? [];
  const added = diff?.added ?? [];
  const removed = diff?.removed ?? [];
  if (!changed.length && !added.length && !removed.length) return null;

  return (
    <div className="space-y-3">
      {changed.length ? (
        <div>
          <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">
            Before and after ({changed.length})
          </p>
          <ul className="mt-1.5 grid gap-2 sm:grid-cols-2">
            {changed.map((item) => (
              <ChangeCard key={item.entry.id} diff={item} />
            ))}
          </ul>
        </div>
      ) : null}

      {added.length || removed.length ? (
        <ul className="grid gap-2 sm:grid-cols-2">
          {added.map((entry) => (
            <AddedCard key={`added-${entry.id}`} entry={entry} />
          ))}
          {removed.map((entry) => (
            <RemovedCard key={`removed-${entry.id}`} entry={entry} />
          ))}
        </ul>
      ) : null}
    </div>
  );
}