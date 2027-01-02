/**
 * Pure helpers for the public examination timetable.
 * Only these six fields are ever exposed to the public view.
 */
export const PUBLIC_FIELDS = ["code", "title", "date", "time", "duration", "venue"];

const PUBLISHED = "published";

export function formatTimeRange(startTime, endTime) {
  if (!startTime && !endTime) return "";
  if (!endTime) return startTime ?? "";
  return `${startTime} - ${endTime}`;
}

export function formatDuration(minutes) {
  const value = Number(minutes);
  if (!Number.isFinite(value) || value <= 0) return "";
  return `${value} mins`;
}

/** "2027-01-11" becomes "Mon 11 Jan 2027", formatted in UTC so the date never shifts. */
export function formatExamDate(isoDate) {
  if (!isoDate) return "";
  const date = new Date(`${isoDate}T00:00:00Z`);
  if (Number.isNaN(date.getTime())) return String(isoDate);
  const weekday = date.toLocaleDateString("en-GB", { weekday: "short", timeZone: "UTC" });
  const rest = date.toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });
  return `${weekday} ${rest}`;
}

/** Projects an internal record down to the public fields only. */
export function toPublicRow(entry) {
  if (!entry) return null;
  return {
    code: entry.code ?? "",
    title: entry.title ?? "",
    date: entry.date ?? "",
    time: entry.time ?? formatTimeRange(entry.startTime, entry.endTime),
    duration: entry.duration ?? formatDuration(entry.durationMins),
    venue: entry.venue ?? "",
  };
}

/** Drops anything that is not published, then strips internal fields. */
export function toPublicRows(entries = []) {
  return entries
    .filter((entry) => entry && (entry.status === undefined || entry.status === PUBLISHED))
    .map(toPublicRow)
    .filter(Boolean);
}

/** Course code search. Case-insensitive, ignores spaces and hyphens. */
export function filterByCourseCode(rows = [], query = "") {
  const needle = String(query ?? "")
    .replace(/[\s-]/g, "")
    .toUpperCase();
  if (!needle) return rows;
  return rows.filter((row) =>
    String(row.code ?? "")
      .replace(/[\s-]/g, "")
      .toUpperCase()
      .includes(needle),
  );
}

/** Stable sort by date, then start time, then course code. */
export function sortByDate(rows = [], direction = "asc") {
  const sign = direction === "desc" ? -1 : 1;
  return [...rows].sort((a, b) => {
    const byDate = String(a.date ?? "").localeCompare(String(b.date ?? ""));
    if (byDate !== 0) return byDate * sign;
    const byTime = String(a.time ?? "").localeCompare(String(b.time ?? ""));
    if (byTime !== 0) return byTime * sign;
    return String(a.code ?? "").localeCompare(String(b.code ?? "")) * sign;
  });
}

export function isEmptyTimetable(rows) {
  return !Array.isArray(rows) || rows.length === 0;
}

export function countDistinctDates(rows = []) {
  return new Set(rows.map((row) => row.date)).size;
}