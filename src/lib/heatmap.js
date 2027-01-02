/**
 * Exam-load heatmap: days × time slots with the exam count, cohort load and
 * clash / over-capacity indicators for each cell. Pure module shared by the
 * revisions queue, the revision workspace and the tests.
 */
import { findVenueClashes } from "./revision-workflow";
import { findCapacityWarnings } from "./venue-rules";

export const CELL_STATE = {
  NORMAL: "normal",
  HEAVY: "heavy",
  CLASH: "clash",
};

/** A slot counts as heavy at this many papers or this total cohort. */
export const HEAVY_COUNT = 3;
export const HEAVY_COHORT = 400;

export function slotKey(date, slot) {
  return `${date}|${slot}`;
}

export function parseSlotKey(key) {
  const [date, slot] = String(key ?? "").split("|");
  if (!date || !slot) return null;
  return { date, slot };
}

export function cellStateLabel(state) {
  if (state === CELL_STATE.CLASH) return "Clash or over capacity";
  if (state === CELL_STATE.HEAVY) return "Heavy load";
  return "Normal load";
}

/** Matrix of days × start times with the load for each cell. */
export function buildHeatmap(entries = [], venues = []) {
  const days = [...new Set(entries.map((entry) => entry.date).filter(Boolean))].sort();
  const slots = [...new Set(entries.map((entry) => entry.startTime).filter(Boolean))].sort();
  const clashes = findVenueClashes(entries);

  const rows = days.map((date) => ({
    date,
    cells: slots.map((slot) => {
      const items = entries.filter((entry) => entry.date === date && entry.startTime === slot);
      const count = items.length;
      const cohort = items.reduce((sum, entry) => sum + (Number(entry.cohort) || 0), 0);
      const codes = new Set(items.map((entry) => entry.code));
      const cellClashes = clashes.filter((clash) => clash.codes.some((code) => codes.has(code)));
      const cellCapacity = findCapacityWarnings(items, venues);

      let state = CELL_STATE.NORMAL;
      if (cellClashes.length || cellCapacity.length) state = CELL_STATE.CLASH;
      else if (count >= HEAVY_COUNT || cohort >= HEAVY_COHORT) state = CELL_STATE.HEAVY;

      return {
        key: slotKey(date, slot),
        date,
        slot,
        count,
        cohort,
        state,
        clashes: cellClashes,
        capacity: cellCapacity,
        messages: [...cellClashes, ...cellCapacity].map((item) => item.message),
      };
    }),
  }));

  return { days, slots, rows };
}

/** True when the papers hold a venue clash or a cohort over its hall's capacity. */
export function hasClashOrOverCapacity(entries = [], venues = []) {
  return (
    findVenueClashes(entries).length > 0 || findCapacityWarnings(entries, venues).length > 0
  );
}

export function heatmapCell(heatmap, date, slot) {
  const row = heatmap?.rows?.find((item) => item.date === date);
  return row?.cells?.find((cell) => cell.slot === slot) ?? null;
}

/** Papers in one day and start-time slot; everything when no cell is selected. */
export function filterEntriesBySlot(entries = [], selection) {
  if (!selection?.date || !selection?.slot) return entries;
  return entries.filter(
    (entry) => entry.date === selection.date && entry.startTime === selection.slot,
  );
}

export function hasEntryInSlot(entries = [], selection) {
  if (!selection?.date || !selection?.slot) return true;
  return entries.some(
    (entry) => entry.date === selection.date && entry.startTime === selection.slot,
  );
}