/**
 * Invigilation duty rules: statuses, duty roles, validation, filtering and
 * invigilator clash detection. Pure module shared by the mock store, the API
 * wrapper and the tests.
 */
import { timesOverlap } from "./revision-workflow";

export const DUTY_STATUS = {
  UNASSIGNED: "unassigned",
  PENDING: "pending",
  CONFIRMED: "confirmed",
};

export const DUTY_STATUS_OPTIONS = [
  { id: DUTY_STATUS.UNASSIGNED, label: "Unassigned" },
  { id: DUTY_STATUS.PENDING, label: "Pending" },
  { id: DUTY_STATUS.CONFIRMED, label: "Confirmed" },
];

export const INVIGILATOR_ROLES = [
  { id: "lead", label: "Lead invigilator" },
  { id: "assistant", label: "Assistant invigilator" },
  { id: "reserve", label: "Reserve invigilator" },
];

export const DEFAULT_INVIGILATOR_ROLE = "lead";

export function statusLabel(id) {
  return DUTY_STATUS_OPTIONS.find((option) => option.id === id)?.label ?? "Unassigned";
}

export function invigilatorRoleLabel(id) {
  return INVIGILATOR_ROLES.find((option) => option.id === id)?.label ?? "Invigilator";
}

export function normaliseName(name) {
  return String(name ?? "").trim().toLowerCase();
}

/**
 * Validation for a duty update. An assigned duty needs an invigilator, a duty
 * role and a pending or confirmed status; an unassigned duty carries neither
 * invigilator nor role.
 */
export function validateDuty({ invigilator, role, status } = {}) {
  const fields = {};
  const name = String(invigilator ?? "").trim();
  const statusId = status || DUTY_STATUS.UNASSIGNED;

  if (!DUTY_STATUS_OPTIONS.some((option) => option.id === statusId)) {
    fields.status = "Choose a valid duty status.";
  }
  if (!name && statusId !== DUTY_STATUS.UNASSIGNED) {
    fields.invigilator = "Choose an invigilator, or mark the duty unassigned.";
  }
  if (name && statusId === DUTY_STATUS.UNASSIGNED) {
    fields.status = "Choose pending or confirmed for an assigned invigilator.";
  }
  if (name && !INVIGILATOR_ROLES.some((option) => option.id === role)) {
    fields.role = "Choose the invigilator's role for this session.";
  }
  return fields;
}

/** Normalised assignment written back to the duty register. */
export function applyAssignment(duty, { invigilator, role, status } = {}) {
  const name = String(invigilator ?? "").trim();
  if (!name) {
    return { ...duty, invigilator: "", invigilatorRole: "", status: DUTY_STATUS.UNASSIGNED };
  }
  return {
    ...duty,
    invigilator: name,
    invigilatorRole: INVIGILATOR_ROLES.some((option) => option.id === role)
      ? role
      : DEFAULT_INVIGILATOR_ROLE,
    status: status === DUTY_STATUS.CONFIRMED ? DUTY_STATUS.CONFIRMED : DUTY_STATUS.PENDING,
  };
}

/**
 * Two duties clash when the same invigilator is booked for overlapping papers
 * on the same day. Unassigned duties never clash.
 */
export function findInvigilatorClashes(duties = []) {
  const clashes = [];
  for (let i = 0; i < duties.length; i += 1) {
    for (let j = i + 1; j < duties.length; j += 1) {
      const a = duties[i];
      const b = duties[j];
      const aName = normaliseName(a.invigilator);
      const bName = normaliseName(b.invigilator);
      if (!aName || aName !== bName) continue;
      if (String(a.date) !== String(b.date)) continue;
      if (!timesOverlap(a, b)) continue;
      clashes.push({
        code: "invigilator_clash",
        severity: "error",
        invigilator: a.invigilator,
        dutyIds: [a.id, b.id],
        codes: [a.code, b.code],
        message: `${a.invigilator} is booked for ${a.code} (${a.startTime}-${a.endTime}) and ${b.code} (${b.startTime}-${b.endTime}) on ${a.date}.`,
      });
    }
  }
  return clashes;
}

/** Clashes a candidate invigilator would create for one duty. */
export function clashesForAssignment(duty, candidateName, duties = []) {
  const name = normaliseName(candidateName);
  if (!duty || !name) return [];
  const others = duties.filter((item) => item.id !== duty.id);
  const candidate = { ...duty, invigilator: candidateName };
  return findInvigilatorClashes([candidate, ...others]).filter((clash) =>
    clash.dutyIds.includes(duty.id),
  );
}

/** Set of duty ids that appear in at least one clash. */
export function clashIdsFor(clashes = []) {
  const ids = new Set();
  clashes.forEach((clash) => clash.dutyIds.forEach((id) => ids.add(id)));
  return ids;
}

/** Search by course, venue or invigilator; optional status filter. */
export function filterDuties(duties = [], { query = "", status = "all" } = {}) {
  const term = String(query ?? "").trim().toLowerCase();
  return duties.filter((duty) => {
    if (status && status !== "all" && duty.status !== status) return false;
    if (!term) return true;
    return [duty.code, duty.title, duty.venue, duty.invigilator]
      .filter(Boolean)
      .some((value) => String(value).toLowerCase().includes(term));
  });
}

/** Chronological order: date, then start time, then course code. */
export function sortDuties(duties = []) {
  return [...duties].sort(
    (a, b) =>
      String(a.date).localeCompare(String(b.date)) ||
      String(a.startTime).localeCompare(String(b.startTime)) ||
      String(a.code).localeCompare(String(b.code)),
  );
}