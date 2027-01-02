import {
  ArrowDown,
  ArrowUp,
  CalendarPlus,
  Download,
  Loader2,
  Pin,
  Printer,
  Search,
  X,
} from "lucide-react";
import ViewToggle from "@/components/common/ViewToggle";
import { cn } from "@/lib/utils";

const secondaryBtn =
  "inline-flex h-10 items-center gap-2 rounded-[4px] border border-input bg-card px-3 text-[12.5px] font-medium text-foreground transition-colors hover:bg-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-portal-accent/35 focus-visible:ring-offset-1 focus-visible:ring-offset-background disabled:pointer-events-none disabled:opacity-50";

const activeBtn =
  "inline-flex h-10 items-center gap-2 rounded-[4px] border border-portal-accent/40 bg-portal-accent-soft px-3 text-[12.5px] font-medium text-portal-accent transition-colors hover:bg-portal-accent-soft/80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-portal-accent/35 focus-visible:ring-offset-1 focus-visible:ring-offset-background disabled:pointer-events-none disabled:opacity-50";

const primaryBtn =
  "inline-flex h-10 items-center gap-2 rounded-[4px] bg-primary px-3.5 text-[12.5px] font-medium text-primary-foreground transition-colors hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-portal-accent/40 focus-visible:ring-offset-1 focus-visible:ring-offset-background disabled:pointer-events-none disabled:opacity-60";

export default function TimetableToolbar({
  query,
  onQueryChange,
  direction,
  onToggleDirection,
  view,
  onViewChange,
  onPrint,
  onExport,
  exporting,
  exportDisabled,
  myExamsCount = 0,
  showMine = false,
  onToggleMine,
  onExportIcs,
  icsDisabled = true,
}) {
  const ascending = direction === "asc";

  return (
    <div className="no-print flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      <div className="relative w-full sm:max-w-[290px]">
        <Search
          aria-hidden="true"
          strokeWidth={1.7}
          className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
        />
        <input
          type="search"
          value={query}
          onChange={(event) => onQueryChange(event.target.value)}
          placeholder="Search course code"
          aria-label="Search timetable by course code"
          className="h-10 w-full rounded-[4px] border border-input bg-card pl-9 pr-9 text-[13px] text-foreground placeholder:text-muted-foreground/80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-portal-accent/35 focus-visible:ring-offset-1 focus-visible:ring-offset-background"
        />
        {query ? (
          <button
            type="button"
            onClick={() => onQueryChange("")}
            aria-label="Clear course code search"
            className="absolute right-2 top-1/2 grid h-6 w-6 -translate-y-1/2 place-items-center rounded-[3px] text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-portal-accent/35"
          >
            <X aria-hidden="true" strokeWidth={2} className="h-3.5 w-3.5" />
          </button>
        ) : null}
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {onToggleMine ? (
          <button
            type="button"
            onClick={onToggleMine}
            aria-pressed={showMine}
            className={showMine ? activeBtn : secondaryBtn}
          >
            <Pin
              aria-hidden="true"
              strokeWidth={1.8}
              className={cn("h-3.5 w-3.5", showMine && "fill-current")}
            />
            My Exams ({myExamsCount})
          </button>
        ) : null}

        {onExportIcs ? (
          <button
            type="button"
            onClick={onExportIcs}
            disabled={icsDisabled}
            className={secondaryBtn}
            title={
              icsDisabled
                ? "Pin at least one exam to export a calendar file"
                : "Export pinned exams as an .ics calendar file"
            }
          >
            <CalendarPlus aria-hidden="true" strokeWidth={1.7} className="h-3.5 w-3.5" />
            Export .ics
          </button>
        ) : null}

        <ViewToggle value={view} onChange={onViewChange} label="Choose timetable view" />

        <button
          type="button"
          onClick={onToggleDirection}
          className={secondaryBtn}
          aria-label={`Sort by date, currently ${ascending ? "ascending" : "descending"}`}
        >
          {ascending ? (
            <ArrowUp aria-hidden="true" strokeWidth={1.8} className="h-3.5 w-3.5" />
          ) : (
            <ArrowDown aria-hidden="true" strokeWidth={1.8} className="h-3.5 w-3.5" />
          )}
          Date {ascending ? "ascending" : "descending"}
        </button>

        <button type="button" onClick={onPrint} className={secondaryBtn}>
          <Printer aria-hidden="true" strokeWidth={1.7} className="h-3.5 w-3.5" />
          Print
        </button>

        <button
          type="button"
          onClick={onExport}
          disabled={exporting || exportDisabled}
          className={primaryBtn}
        >
          {exporting ? (
            <Loader2 aria-hidden="true" strokeWidth={1.9} className="h-3.5 w-3.5 animate-spin" />
          ) : (
            <Download aria-hidden="true" strokeWidth={1.7} className="h-3.5 w-3.5" />
          )}
          {exporting ? "Preparing" : "Download PDF"}
        </button>
      </div>
    </div>
  );
}