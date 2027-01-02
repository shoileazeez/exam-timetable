import { useState } from "react";
import { DragDropContext, Draggable, Droppable } from "@hello-pangea/dnd";
import { GripVertical, Loader2 } from "lucide-react";
import { useMediaQuery } from "@/hooks/useMediaQuery";
import { saveEntry } from "@/lib/revisions-api";
import { DROP_STATE, evaluateDrop, shiftEntryToSlot } from "@/lib/reschedule-rules";
import { formatDuration, formatExamDate } from "@/lib/timetable";
import { cn } from "@/lib/utils";

const ZONE_CLASS = {
  [DROP_STATE.CLEAR]: "border-status-published/50 bg-status-published-soft/50",
  [DROP_STATE.NEAR]: "border-status-pending/50 bg-status-pending-soft/60",
  [DROP_STATE.BLOCKED]:
    "border-status-rejected/60 bg-status-rejected-soft/60 ring-1 ring-inset ring-status-rejected/35",
};

const ZONE_TEXT = {
  [DROP_STATE.CLEAR]: "Clear",
  [DROP_STATE.NEAR]: "Near capacity",
  [DROP_STATE.BLOCKED]: "Clash or over capacity",
};

/**
 * Time-slot grid for a revision. When canDrag is true (Exam Officer on a Draft
 * revision) papers can be dragged to another day/slot; the drop is saved
 * through the same saveEntry API so clashes come back as 409 and are shown.
 *
 * Wide screens use a fixed-layout table; narrow screens stack the days as
 * sections of slot rows. Both layouts share one drag-and-drop context, so a
 * paper keeps the same draggable id in either view.
 */
export default function RescheduleGrid({
  entries = [],
  venues = [],
  revisionId,
  canDrag = false,
  onSaved,
  onError,
  emptyMessage = "No papers to show.",
}) {
  const [draggingId, setDraggingId] = useState(null);
  const [saving, setSaving] = useState(false);
  const wide = useMediaQuery("(min-width: 768px)", { initial: true });

  if (!entries.length) {
    return (
      <div className="rounded-md border border-portal-rule bg-card px-6 py-10 text-center text-[12.5px] text-muted-foreground">
        {emptyMessage}
      </div>
    );
  }

  const dates = [...new Set(entries.map((entry) => entry.date))].sort();
  const slots = [...new Set(entries.map((entry) => entry.startTime))].sort();
  const dragging = draggingId ? entries.find((entry) => entry.id === draggingId) ?? null : null;

  const papersAt = (date, slot) =>
    entries.filter((entry) => entry.date === date && entry.startTime === slot);

  const handleDragStart = (start) => {
    if (canDrag) setDraggingId(start.draggableId);
  };

  const handleDragEnd = async (result) => {
    setDraggingId(null);
    if (!canDrag) return;
    const { destination, draggableId } = result;
    if (!destination) return;

    const [date, slot] = String(destination.droppableId).split("|");
    const entry = entries.find((item) => item.id === draggableId);
    if (!entry || (entry.date === date && entry.startTime === slot)) return;

    const moved = shiftEntryToSlot(entry, { date, slot });
    if (!moved) return;

    setSaving(true);
    try {
      const { revision: next, warnings } = await saveEntry({ revisionId, entry: moved });
      onSaved?.(next, warnings ?? []);
    } catch (error) {
      onError?.(error);
    } finally {
      setSaving(false);
    }
  };

  const renderPapers = (papers) => (
    <ul className="space-y-1.5">
      {papers.map((paper, index) => (
        <Draggable
          key={paper.id}
          draggableId={paper.id}
          index={index}
          isDragDisabled={!canDrag}
        >
          {(dragProvided, dragSnapshot) => (
            <li
              ref={dragProvided.innerRef}
              {...dragProvided.draggableProps}
              className={cn(
                "rounded-[4px] border border-portal-rule bg-background px-2.5 py-2",
                dragSnapshot.isDragging && "border-portal-accent shadow-md",
              )}
            >
              <div className="flex items-start justify-between gap-2">
                <p className="min-w-0 break-words font-mono text-[11.5px] font-medium text-portal-accent">
                  {paper.code}
                </p>
                {canDrag ? (
                  <span
                    {...dragProvided.dragHandleProps}
                    aria-label={`Move ${paper.code}`}
                    title="Drag to reschedule"
                    className="cursor-grab rounded-[3px] p-0.5 text-muted-foreground hover:bg-secondary hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-portal-accent/40 active:cursor-grabbing"
                  >
                    <GripVertical aria-hidden="true" strokeWidth={1.8} className="h-3.5 w-3.5" />
                  </span>
                ) : null}
              </div>
              <p className="mt-0.5 break-words text-[12px] leading-4 text-foreground">
                {paper.title}
              </p>
              <p className="numeric mt-1 text-[11px] text-muted-foreground">
                {paper.startTime} - {paper.endTime}
                {paper.durationMins ? ` · ${formatDuration(paper.durationMins)}` : ""}
              </p>
              <p className="break-words text-[11px] text-muted-foreground">{paper.venue}</p>
              {paper.cohort ? (
                <p className="numeric mt-1 text-[11px] text-muted-foreground">
                  Cohort {paper.cohort}
                </p>
              ) : null}
            </li>
          )}
        </Draggable>
      ))}
    </ul>
  );

  const renderSlot = (date, slot) => {
    const droppableId = `${date}|${slot}`;
    const papers = papersAt(date, slot);
    const isSource = dragging && dragging.date === date && dragging.startTime === slot;
    const zone =
      canDrag && dragging ? evaluateDrop({ entries, venues, entry: dragging, date, slot }) : null;
    const showZone = Boolean(zone) && !isSource;

    return (
      <Droppable droppableId={droppableId} isDropDisabled={!canDrag}>
        {(dropProvided, dropSnapshot) => (
          <div
            ref={dropProvided.innerRef}
            {...dropProvided.droppableProps}
            title={showZone ? zone.tooltip : undefined}
            className={cn(
              "min-h-[46px] rounded-[4px] border border-transparent p-1 transition-colors",
              showZone && "border",
              showZone && ZONE_CLASS[zone.state],
              dropSnapshot.isDraggingOver && showZone && "border-portal-accent",
            )}
          >
            {papers.length === 0 && showZone ? (
              <p className="px-1 py-2 text-[10.5px] text-muted-foreground">
                {ZONE_TEXT[zone.state]}
              </p>
            ) : null}
            {renderPapers(papers)}
            {dropProvided.placeholder}
          </div>
        )}
      </Droppable>
    );
  };

  return (
    <div className="print-flat overflow-hidden rounded-md border border-portal-rule bg-card">
      {canDrag ? (
        <div className="no-print flex flex-wrap items-center justify-between gap-2 border-b border-portal-rule bg-secondary/40 px-3 py-2 text-[11.5px] text-muted-foreground">
          <p>
            Drag a paper to another day or slot to reschedule it. Drop zones show clear, near
            capacity or clash.
          </p>
          {saving ? (
            <span className="inline-flex items-center gap-1.5">
              <Loader2 aria-hidden="true" strokeWidth={1.9} className="h-3.5 w-3.5 animate-spin" />
              Saving
            </span>
          ) : null}
        </div>
      ) : null}

      <DragDropContext onDragStart={handleDragStart} onDragEnd={handleDragEnd}>
        {wide ? (
          <table className="w-full table-fixed border-collapse text-left align-top text-[12px]">
            <caption className="sr-only">Papers in this revision on a time-slot grid.</caption>
            <colgroup>
              <col className="w-[68px]" />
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
                  {dates.map((date) => (
                    <td
                      key={`${date}|${slot}`}
                      className="border-r border-portal-rule/60 px-1.5 py-1.5 align-top last:border-r-0"
                    >
                      {renderSlot(date, slot)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <div className="space-y-3 p-3">
            {dates.map((date) => (
              <section key={date} className="rounded-md border border-portal-rule">
                <h3 className="numeric border-b border-portal-rule bg-secondary/50 px-3 py-2 text-[11.5px] font-semibold text-foreground">
                  {formatExamDate(date)}
                </h3>
                <div className="divide-y divide-portal-rule/60">
                  {slots.map((slot) => (
                    <div key={`${date}|${slot}`} className="flex gap-2 px-2 py-2">
                      <span className="numeric w-11 shrink-0 pt-1 font-mono text-[11px] font-medium text-muted-foreground">
                        {slot}
                      </span>
                      <div className="min-w-0 flex-1">{renderSlot(date, slot)}</div>
                    </div>
                  ))}
                </div>
              </section>
            ))}
          </div>
        )}
      </DragDropContext>
    </div>
  );
}