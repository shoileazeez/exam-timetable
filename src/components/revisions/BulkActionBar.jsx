import { CalendarClock, MapPin, Trash2, X } from "lucide-react";

const secondary =
  "inline-flex h-8 items-center gap-1.5 rounded-[4px] border border-input bg-card px-2.5 text-[12px] font-medium text-foreground transition-colors hover:bg-secondary disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-portal-accent/35 focus-visible:ring-offset-1";
const danger =
  "inline-flex h-8 items-center gap-1.5 rounded-[4px] border border-status-rejected/30 bg-status-rejected-soft px-2.5 text-[12px] font-medium text-status-rejected transition-colors hover:bg-status-rejected/10 disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-status-rejected/35 focus-visible:ring-offset-1";

/** Sticky bar shown while papers are selected in a draft revision. */
export default function BulkActionBar({ count, busy = false, onAction, onClear }) {
  if (!count) return null;

  return (
    <div
      role="region"
      aria-label="Bulk actions"
      className="no-print sticky bottom-4 z-20 rounded-md border border-portal-rule bg-card px-3 py-2.5 shadow-sm"
    >
      <div className="flex flex-wrap items-center gap-2">
        <p className="numeric mr-auto text-[12px] font-medium text-foreground">
          {count} {count === 1 ? "paper" : "papers"} selected
        </p>
        <button
          type="button"
          onClick={() => onAction("venue")}
          disabled={busy}
          className={secondary}
        >
          <MapPin aria-hidden="true" strokeWidth={1.8} className="h-3.5 w-3.5" />
          Reassign venue
        </button>
        <button
          type="button"
          onClick={() => onAction("slot")}
          disabled={busy}
          className={secondary}
        >
          <CalendarClock aria-hidden="true" strokeWidth={1.8} className="h-3.5 w-3.5" />
          Move date and time
        </button>
        <button
          type="button"
          onClick={() => onAction("delete")}
          disabled={busy}
          className={danger}
        >
          <Trash2 aria-hidden="true" strokeWidth={1.8} className="h-3.5 w-3.5" />
          Delete
        </button>
        <button
          type="button"
          onClick={onClear}
          disabled={busy}
          aria-label="Clear selection"
          className="grid h-8 w-8 place-items-center rounded-[4px] text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-portal-accent/35"
        >
          <X aria-hidden="true" strokeWidth={2} className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
}