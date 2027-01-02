import { AlertTriangle, CalendarDays, Pin, SearchX } from "lucide-react";

const panel =
  "print-flat flex flex-col items-center rounded-md border border-portal-rule bg-card px-6 py-14 text-center";

export function TimetableEmptyState() {
  return (
    <div className={panel}>
      <span
        aria-hidden="true"
        className="grid h-11 w-11 place-items-center rounded-full border border-portal-rule bg-secondary text-muted-foreground"
      >
        <CalendarDays strokeWidth={1.6} className="h-5 w-5" />
      </span>
      <p className="mt-4 font-heading text-[17px] font-semibold text-foreground">
        No timetable published yet
      </p>
      <p className="mt-2 max-w-sm text-[12.5px] leading-6 text-muted-foreground">
        The Examinations Office has not published a timetable for this examination period. Check
        back later.
      </p>
    </div>
  );
}

export function PinnedEmptyState() {
  return (
    <div className={panel}>
      <span
        aria-hidden="true"
        className="grid h-11 w-11 place-items-center rounded-full border border-portal-rule bg-secondary text-muted-foreground"
      >
        <Pin strokeWidth={1.6} className="h-5 w-5" />
      </span>
      <p className="mt-4 font-heading text-[17px] font-semibold text-foreground">
        No exams pinned yet
      </p>
      <p className="mt-2 max-w-sm text-[12.5px] leading-6 text-muted-foreground">
        Use the pin button on any paper to add it to My Exams. Pins stay in this browser only.
      </p>
    </div>
  );
}

export function NoMatchState({ query, onClear }) {
  return (
    <div className={panel}>
      <span
        aria-hidden="true"
        className="grid h-11 w-11 place-items-center rounded-full border border-portal-rule bg-secondary text-muted-foreground"
      >
        <SearchX strokeWidth={1.6} className="h-5 w-5" />
      </span>
      <p className="mt-4 font-heading text-[17px] font-semibold text-foreground">
        No papers match “{query}”
      </p>
      <p className="mt-2 max-w-sm text-[12.5px] leading-6 text-muted-foreground">
        Search matches the course code only, for example CSC 301 or MTH.
      </p>
      <button
        type="button"
        onClick={onClear}
        className="mt-5 inline-flex h-9 items-center rounded-[4px] border border-input bg-card px-3 text-[12.5px] font-medium text-foreground transition-colors hover:bg-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-portal-accent/35 focus-visible:ring-offset-2"
      >
        Clear search
      </button>
    </div>
  );
}

export function TimetableErrorState({ message, onRetry }) {
  return (
    <div className={panel}>
      <span
        aria-hidden="true"
        className="grid h-11 w-11 place-items-center rounded-full border border-status-rejected/25 bg-status-rejected-soft text-status-rejected"
      >
        <AlertTriangle strokeWidth={1.7} className="h-5 w-5" />
      </span>
      <p className="mt-4 font-heading text-[17px] font-semibold text-foreground">
        The timetable could not be loaded
      </p>
      <p className="mt-2 max-w-sm text-[12.5px] leading-6 text-muted-foreground">{message}</p>
      <button
        type="button"
        onClick={onRetry}
        className="mt-5 inline-flex h-9 items-center rounded-[4px] bg-primary px-3.5 text-[12.5px] font-medium text-primary-foreground transition-colors hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-portal-accent/40 focus-visible:ring-offset-2"
      >
        Try again
      </button>
    </div>
  );
}

export function TimetableSkeleton() {
  return (
    <div
      aria-hidden="true"
      className="overflow-hidden rounded-md border border-portal-rule bg-card"
    >
      <div className="border-b border-portal-rule bg-secondary/60 px-4 py-3">
        <div className="h-2.5 w-40 rounded-full bg-portal-rule/70" />
      </div>
      <div className="divide-y divide-portal-rule/50">
        {Array.from({ length: 7 }).map((_, index) => (
          <div key={index} className="flex items-center gap-4 px-4 py-3.5">
            <div className="h-2.5 w-16 rounded-full bg-portal-rule/60" />
            <div className="h-2.5 flex-1 rounded-full bg-portal-rule/40" />
            <div className="h-2.5 w-24 rounded-full bg-portal-rule/50" />
            <div className="h-2.5 w-16 rounded-full bg-portal-rule/40" />
          </div>
        ))}
      </div>
    </div>
  );
}