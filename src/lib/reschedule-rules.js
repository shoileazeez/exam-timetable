/**
 * Drag-and-drop rescheduling rules for the revision grid.
 *
 * Pure module: the grid calls these to decide whether a paper may be dragged,
 * what a drop would do, and what each drop zone should show while dragging.
 */
import { isEditor } from "./roles";
import { computeDurationMins, findVenueClashes, minutesToTime, timeToMinutes } from "./revision-workflow";
import { UTILISATION, findCapacityWarnings, findVenue, utilisationFor } from "./venue-rules";

export const DROP_STATE = {
  CLEAR: "clear",
  NEAR: "near",
  BLOCKED: "blocked",
};

export const DROP_STATE_LABELS = {
  clear: "Clear",
  near: "Near capacity",
  blocked: "Clash or over capacity",
};

/** Only an Exam Officer can reschedule, and only on a Draft revision. */
export function canReschedule(role, revision) {
  return isEditor(role) && revision?.status === "draft";
}

/** Moves one paper to a new date and start time, keeping its duration. */
export function shiftEntryToSlot(entry, { date, slot } = {}) {
  if (!entry || !date || !slot) return null;
  const start = timeToMinutes(slot);
  if (!Number.isFinite(start)) return null;
  const duration = computeDurationMins(entry.startTime, entry.endTime) ?? 120;
  const end = Math.min(start + duration, 23 * 60 + 59);
  return {
    ...entry,
    date,
    startTime: slot,
    endTime: minutesToTime(end),
    durationMins: end - start,
  };
}

/**
 * What dropping `entry` on a (date, slot) cell would do.
 * green/clear: no clash and within capacity
 * amber/near: within capacity but near the hall's limit
 * red/blocked: a venue clash or a cohort over the hall's capacity
 */
export function evaluateDrop({ entries = [], venues = [], entry, date, slot } = {}) {
  if (!entry || !date || !slot) return null;

  if (entry.date === date && entry.startTime === slot) {
    return {
      state: DROP_STATE.CLEAR,
      label: DROP_STATE_LABELS.clear,
      tooltip: "Current slot for this paper.",
    };
  }

  const moved = shiftEntryToSlot(entry, { date, slot });
  if (!moved) {
    return {
      state: DROP_STATE.BLOCKED,
      label: DROP_STATE_LABELS.blocked,
      tooltip: "That slot is not a valid start time.",
    };
  }

  const candidate = entries.map((item) => (item.id === entry.id ? moved : item));
  const clash = findVenueClashes(candidate).find((item) => item.codes.includes(entry.code));
  if (clash) {
    return { state: DROP_STATE.BLOCKED, label: DROP_STATE_LABELS.blocked, tooltip: clash.message };
  }

  const over = findCapacityWarnings([moved], venues)[0];
  if (over) {
    return { state: DROP_STATE.BLOCKED, label: DROP_STATE_LABELS.blocked, tooltip: over.message };
  }

  const use = utilisationFor(moved, findVenue(venues, moved.venue));
  if (use && use.status === UTILISATION.NEAR) {
    return {
      state: DROP_STATE.NEAR,
      label: DROP_STATE_LABELS.near,
      tooltip: `${moved.venue} would be at ${Math.round(use.ratio * 100)}% capacity.`,
    };
  }

  return {
    state: DROP_STATE.CLEAR,
    label: DROP_STATE_LABELS.clear,
    tooltip: `${moved.venue || "The venue"} is clear at ${slot}.`,
  };
}