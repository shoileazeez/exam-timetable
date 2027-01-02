import { Loader2, Pencil, Trash2 } from "lucide-react";
import { formatDuration, formatExamDate } from "@/lib/timetable";
import { cn } from "@/lib/utils";

const HEAD = [
  { key: "code", label: "Code", className: "w-[8%]" },
  { key: "title", label: "Course title", className: "" },
  { key: "date", label: "Date", className: "w-[11%]" },
  { key: "time", label: "Time", className: "w-[10%]" },
  { key: "duration", label: "Duration", className: "w-[8%]" },
  { key: "venue", label: "Venue", className: "w-[12%]" },
  { key: "invigilator", label: "Invigilator", className: "w-[10%]" },
  { key: "cohort", label: "Cohort", className: "w-[6%]" },
  { key: "notes", label: "Internal notes", className: "w-[8%]" },
];

const TERM = "text-[9.5px] font-semibold uppercase tracking-[0.1em] text-muted-foreground";

function RowActions({ entry, canEdit, onEdit, onRemove, removingId, className }) {
  if (!canEdit) return null;
  return (
    <div className={cn("no-print flex items-center gap-1", className)}>
      <button
        type="button"
        onClick={() => onEdit(entry)}
        aria-label={`Edit ${entry.code}`}
        className="grid h-7 w-7 place-items-center rounded-[3px] text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-portal-accent/35"
      >
        <Pencil aria-hidden="true" strokeWidth={1.8} className="h-3.5 w-3.5" />
      </button>
      <button
        type="button"
        onClick={() => onRemove(entry)}
        disabled={removingId === entry.id}
        aria-label={`Remove ${entry.code}`}
        className="grid h-7 w-7 place-items-center rounded-[3px] text-muted-foreground transition-colors hover:bg-status-rejected-soft hover:text-status-rejected disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-status-rejected/35"
      >
        {removingId === entry.id ? (
          <Loader2 aria-hidden="true" strokeWidth={1.9} className="h-3.5 w-3.5 animate-spin" />
        ) : (
          <Trash2 aria-hidden="true" strokeWidth={1.8} className="h-3.5 w-3.5" />
        )}
      </button>
    </div>
  );
}

function SelectBox({ checked, onChange, label, className }) {
  return (
    <input
      type="checkbox"
      checked={checked}
      onChange={() => onChange?.()}
      aria-label={label}
      className={cn("h-3.5 w-3.5 shrink-0 accent-portal-accent", className)}
    />
  );
}

/**
 * Papers in a revision. A fixed-layout table fits the workspace from xl up;
 * smaller screens (and the print preview at tablet widths) get stacked cards.
 * `compact` is used inside the print preview dialog where the sheet is narrow.
 */
export default function RevisionEntriesTable({
  revision,
  canEdit,
  onEdit,
  onRemove,
  removingId,
  selectable = false,
  selectedIds,
  onToggleSelect,
  onToggleAll,
  compact = false,
}) {
  const entries = revision.entries ?? [];
  const columnCount = HEAD.length + (canEdit ? 1 : 0) + (selectable ? 1 : 0);
  const selected =
    selectedIds instanceof Set ? selectedIds : new Set(Array.isArray(selectedIds) ? selectedIds : []);
  const allSelected = entries.length > 0 && entries.every((entry) => selected.has(entry.id));
  const pad = compact ? "px-1.5 py-2" : "px-2 py-2.5";
  const textSize = compact ? "text-[11px]" : "text-[12px]";

  return (
    <>
      <div
        data-view="table"
        className={cn(
          "print-flat overflow-hidden rounded-md border border-portal-rule bg-card",
          compact ? "hidden md:block" : "hidden xl:block",
        )}
      >
        <table className={cn("w-full table-fixed border-collapse text-left align-top", textSize)}>
          <caption className="sr-only">
            Papers in revision {revision.revision}. Invigilator, cohort and notes are internal and
            are never published.
          </caption>
          <colgroup>
            {selectable ? <col className="no-print w-[32px]" /> : null}
            {HEAD.map((column) => (
              <col key={column.key} className={column.className || undefined} />
            ))}
            {canEdit ? <col className="no-print w-[56px]" /> : null}
          </colgroup>
          <thead>
            <tr className="border-b border-portal-rule bg-secondary/60">
              {selectable ? (
                <th scope="col" className="no-print px-2 py-2.5">
                  <SelectBox
                    checked={allSelected}
                    onChange={() => onToggleAll?.()}
                    label="Select all papers"
                  />
                </th>
              ) : null}
              {HEAD.map((column) => (
                <th
                  key={column.key}
                  scope="col"
                  className="px-2 py-2.5 text-[10px] font-semibold uppercase leading-tight tracking-[0.1em] text-muted-foreground"
                >
                  {column.label}
                </th>
              ))}
              {canEdit ? (
                <th scope="col" className="no-print px-2 py-2.5">
                  <span className="sr-only">Actions</span>
                </th>
              ) : null}
            </tr>
          </thead>
          <tbody>
            {entries.length === 0 ? (
              <tr>
                <td
                  colSpan={columnCount}
                  className="px-4 py-10 text-center text-[12.5px] text-muted-foreground"
                >
                  No papers in this revision yet.
                </td>
              </tr>
            ) : (
              entries.map((entry) => (
                <tr
                  key={entry.id}
                  className="border-b border-portal-rule/60 transition-colors last:border-b-0 hover:bg-secondary/30"
                >
                  {selectable ? (
                    <td className="no-print px-2 py-2.5">
                      <SelectBox
                        checked={selected.has(entry.id)}
                        onChange={() => onToggleSelect?.(entry.id)}
                        label={`Select ${entry.code}`}
                      />
                    </td>
                  ) : null}
                  <td className={cn("break-words font-mono text-[11.5px] font-medium text-portal-accent", pad)}>
                    {entry.code}
                  </td>
                  <td className={cn("break-words text-foreground", pad)}>{entry.title}</td>
                  <td className={cn("numeric text-foreground/90", pad)}>
                    {formatExamDate(entry.date)}
                  </td>
                  <td className={cn("numeric text-foreground/90", pad)}>
                    {entry.startTime} - {entry.endTime}
                  </td>
                  <td className={cn("numeric text-foreground/90", pad)}>
                    {formatDuration(entry.durationMins) || "-"}
                  </td>
                  <td className={cn("break-words text-foreground/90", pad)}>{entry.venue}</td>
                  <td className={cn("break-words text-foreground/90", pad)}>
                    {entry.invigilator || "-"}
                  </td>
                  <td className={cn("numeric text-foreground/90", pad)}>{entry.cohort || "-"}</td>
                  <td className={cn("break-words text-[11.5px] text-muted-foreground", pad)}>
                    {entry.notes || "-"}
                  </td>
                  {canEdit ? (
                    <td className="no-print px-2 py-2.5">
                      <RowActions
                        entry={entry}
                        canEdit={canEdit}
                        onEdit={onEdit}
                        onRemove={onRemove}
                        removingId={removingId}
                      />
                    </td>
                  ) : null}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <ul
        data-view="cards"
        className={cn("space-y-2", compact ? "md:hidden" : "xl:hidden")}
      >
        {entries.length === 0 ? (
          <li className="rounded-md border border-portal-rule bg-card px-4 py-8 text-center text-[12.5px] text-muted-foreground">
            No papers in this revision yet.
          </li>
        ) : (
          entries.map((entry) => (
            <li key={entry.id} className="rounded-md border border-portal-rule bg-card px-3.5 py-3">
              <div className="flex items-start justify-between gap-2">
                <div className="flex min-w-0 items-start gap-2">
                  {selectable ? (
                    <SelectBox
                      checked={selected.has(entry.id)}
                      onChange={() => onToggleSelect?.(entry.id)}
                      label={`Select ${entry.code}`}
                      className="mt-0.5"
                    />
                  ) : null}
                  <div className="min-w-0">
                    <p className="font-mono text-[11.5px] font-medium text-portal-accent">
                      {entry.code}
                    </p>
                    <p className="mt-0.5 break-words text-[12.5px] font-medium leading-snug text-foreground">
                      {entry.title}
                    </p>
                  </div>
                </div>
                <RowActions
                  entry={entry}
                  canEdit={canEdit}
                  onEdit={onEdit}
                  onRemove={onRemove}
                  removingId={removingId}
                  className="shrink-0"
                />
              </div>

              <dl className="mt-2 grid grid-cols-2 gap-x-3 gap-y-1.5 text-[11.5px]">
                <div>
                  <dt className={TERM}>Date</dt>
                  <dd className="numeric text-foreground/90">{formatExamDate(entry.date)}</dd>
                </div>
                <div>
                  <dt className={TERM}>Time</dt>
                  <dd className="numeric text-foreground/90">
                    {entry.startTime} - {entry.endTime}
                  </dd>
                </div>
                <div>
                  <dt className={TERM}>Duration</dt>
                  <dd className="numeric text-foreground/90">
                    {formatDuration(entry.durationMins) || "-"}
                  </dd>
                </div>
                <div>
                  <dt className={TERM}>Venue</dt>
                  <dd className="break-words text-foreground/90">{entry.venue}</dd>
                </div>
                <div>
                  <dt className={TERM}>Invigilator</dt>
                  <dd className="break-words text-foreground/90">{entry.invigilator || "-"}</dd>
                </div>
                <div>
                  <dt className={TERM}>Cohort</dt>
                  <dd className="numeric text-foreground/90">{entry.cohort || "-"}</dd>
                </div>
              </dl>

              {entry.notes ? (
                <p className="mt-2 border-t border-portal-rule/60 pt-2 text-[11.5px] leading-5 text-muted-foreground">
                  <span className={TERM}>Notes </span>
                  {entry.notes}
                </p>
              ) : null}
            </li>
          ))
        )}
      </ul>
    </>
  );
}