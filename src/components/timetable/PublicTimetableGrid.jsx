import { examKey } from "@/lib/my-exams";
import ScheduleGrid from "./ScheduleGrid";

/**
 * Grid view of the published timetable. The input rows already hold only the
 * six public fields, and only those six reach the grid. The pin key is built
 * from the same public fields and stays in this browser.
 */
export default function PublicTimetableGrid({ rows = [], pinnedKeys = [], onTogglePin }) {
  const pinned = new Set(pinnedKeys);
  const entries = rows.map((row) => {
    const key = examKey(row);
    return {
      key: `${row.code}-${row.date}-${row.time}`,
      pinKey: key,
      pinned: pinned.has(key),
      code: row.code,
      title: row.title,
      date: row.date,
      startTime: String(row.time ?? "").split(" - ")[0],
      time: row.time,
      duration: row.duration,
      venue: row.venue,
    };
  });

  return (
    <ScheduleGrid
      entries={entries}
      onTogglePin={onTogglePin}
      caption="Published examination timetable on a time-slot grid: date, time, course code, course title, duration and venue."
      emptyMessage="No papers match this view."
    />
  );
}