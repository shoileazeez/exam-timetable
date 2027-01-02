/**
 * Pure data builders for the inline charts. Every chart is fed from the same
 * records the tables use, so nothing internal appears on the public page.
 */
import { buildHeatmap } from "./heatmap";

const DAY_MS = 86400000;

function toUtcDate(isoDate) {
  const date = new Date(`${isoDate}T00:00:00Z`);
  return Number.isNaN(date.getTime()) ? null : date;
}

function toDayNumber(isoDate) {
  const date = toUtcDate(isoDate);
  return date ? Math.floor(date.getTime() / DAY_MS) : null;
}

/** "Mon 11 Jan" — compact axis label for a YYYY-MM-DD date. */
export function shortExamDate(isoDate) {
  const date = toUtcDate(isoDate);
  if (!date) return String(isoDate ?? "");
  return date.toLocaleDateString("en-GB", {
    weekday: "short",
    day: "2-digit",
    month: "short",
    timeZone: "UTC",
  });
}

/** "Mon 11" — day label for the dense public density strip. */
export function dayLabel(isoDate) {
  const date = toUtcDate(isoDate);
  if (!date) return String(isoDate ?? "");
  return date.toLocaleDateString("en-GB", {
    weekday: "short",
    day: "2-digit",
    timeZone: "UTC",
  });
}

/** Exams per day (segmented by time slot) and cohort load per time slot. */
export function examDistribution(entries = [], venues = []) {
  const heatmap = buildHeatmap(entries, venues);

  const days = heatmap.rows.map((row) => ({
    date: row.date,
    label: shortExamDate(row.date),
    total: row.cells.reduce((sum, cell) => sum + cell.count, 0),
    cohort: row.cells.reduce((sum, cell) => sum + cell.cohort, 0),
    segments: row.cells
      .filter((cell) => cell.count > 0)
      .map((cell) => ({
        key: cell.key,
        slot: cell.slot,
        count: cell.count,
        cohort: cell.cohort,
        state: cell.state,
      })),
  }));

  const max = days.reduce((highest, day) => Math.max(highest, day.total), 0);

  const slots = heatmap.slots.map((slot) => {
    const cells = heatmap.rows
      .map((row) => row.cells.find((cell) => cell.slot === slot))
      .filter(Boolean);
    return {
      slot,
      exams: cells.reduce((sum, cell) => sum + cell.count, 0),
      cohort: cells.reduce((sum, cell) => sum + cell.cohort, 0),
    };
  });

  const maxCohort = slots.reduce((highest, slot) => Math.max(highest, slot.cohort), 0);

  return { days, slots, max, maxCohort };
}

/** Scheduled vs unscheduled courses grouped by department or level. */
export function offeringBreakdown(offerings = [], missingCodes = new Set(), groupBy = "department") {
  const missing =
    missingCodes instanceof Set ? missingCodes : new Set(Array.isArray(missingCodes) ? missingCodes : []);
  const groups = new Map();

  offerings.forEach((offering) => {
    const key =
      groupBy === "level"
        ? `Level ${offering.level}`
        : String(offering.department ?? "Unassigned");
    if (!groups.has(key)) {
      groups.set(key, { key, label: key, total: 0, scheduled: 0, unscheduled: 0 });
    }
    const group = groups.get(key);
    group.total += 1;
    if (missing.has(offering.code)) group.unscheduled += 1;
    else group.scheduled += 1;
  });

  return [...groups.values()].sort((a, b) => b.total - a.total || a.label.localeCompare(b.label));
}

/**
 * Examination period overview for the public page: papers per day, the span of
 * the period and how far today is through it. Uses only the public date field.
 */
export function examPeriodSummary(rows = [], now = new Date()) {
  const counts = new Map();
  rows.forEach((row) => {
    if (row?.date) counts.set(row.date, (counts.get(row.date) ?? 0) + 1);
  });

  const dates = [...counts.keys()].sort();
  if (!dates.length) return null;

  const first = dates[0];
  const last = dates[dates.length - 1];
  const today = now.toISOString().slice(0, 10);

  const startDay = toDayNumber(first);
  const endDay = toDayNumber(last);
  const todayDay = toDayNumber(today);
  const span = Math.max(1, endDay - startDay + 1);

  const days = dates.map((date) => ({
    date,
    label: dayLabel(date),
    count: counts.get(date),
  }));
  const max = days.reduce((highest, day) => Math.max(highest, day.count), 0);

  const offset = todayDay - startDay;
  const state = today < first ? "upcoming" : today > last ? "ended" : "active";
  const progress = state === "ended" ? 1 : state === "active" ? (offset + 1) / span : 0;

  return {
    days,
    first,
    last,
    today,
    total: rows.length,
    max,
    span,
    state,
    dayOfPeriod: state === "active" ? offset + 1 : 0,
    daysUntilStart: state === "upcoming" ? startDay - todayDay : 0,
    progress: Math.min(1, Math.max(0, progress)),
  };
}