/**
 * Revision workflow rules.
 *
 * Every function here is pure: it takes a revision and returns a new revision,
 * or throws the ApiError the backend would return. The mock store and the real
 * API share these rules, and the test suite exercises them directly.
 */
import { ApiError, ERROR_KIND } from "./api-errors";
import { APPROVER_ROLES, EDITOR_ROLES } from "./roles";
import { findCapacityWarnings } from "./venue-rules";

export const STATUS = {
  DRAFT: "draft",
  PENDING: "pending_approval",
  PUBLISHED: "published",
  REJECTED: "rejected",
  SUPERSEDED: "superseded",
};

export const STATUS_LABELS = {
  draft: "Draft",
  pending_approval: "Pending approval",
  published: "Published",
  rejected: "Rejected",
  superseded: "Superseded",
};

export const MIN_REJECTION_LENGTH = 10;

export function nowIso() {
  return new Date().toISOString();
}

export function timeToMinutes(value) {
  const match = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(String(value ?? "").trim());
  if (!match) return NaN;
  return Number(match[1]) * 60 + Number(match[2]);
}

export function computeDurationMins(startTime, endTime) {
  const start = timeToMinutes(startTime);
  const end = timeToMinutes(endTime);
  if (!Number.isFinite(start) || !Number.isFinite(end) || end <= start) return null;
  return end - start;
}

/** Minutes since midnight back to "HH:MM", clamped to the same day. */
export function minutesToTime(minutes) {
  const total = Math.max(0, Math.min(23 * 60 + 59, Math.round(minutes)));
  const hours = String(Math.floor(total / 60)).padStart(2, "0");
  const mins = String(total % 60).padStart(2, "0");
  return `${hours}:${mins}`;
}

export function timesOverlap(a, b) {
  const aStart = timeToMinutes(a.startTime);
  const aEnd = timeToMinutes(a.endTime);
  const bStart = timeToMinutes(b.startTime);
  const bEnd = timeToMinutes(b.endTime);
  if (![aStart, aEnd, bStart, bEnd].every(Number.isFinite)) return false;
  return aStart < bEnd && bStart < aEnd;
}

function sameVenue(a, b) {
  const left = String(a.venue ?? "").trim().toLowerCase();
  const right = String(b.venue ?? "").trim().toLowerCase();
  return Boolean(left) && left === right;
}

/** Two papers in the same hall at the same time. Blocking. */
export function findVenueClashes(entries = []) {
  const clashes = [];
  for (let i = 0; i < entries.length; i += 1) {
    for (let j = i + 1; j < entries.length; j += 1) {
      const a = entries[i];
      const b = entries[j];
      if (String(a.date) !== String(b.date)) continue;
      if (!sameVenue(a, b) || !timesOverlap(a, b)) continue;
      clashes.push({
        code: "venue_clash",
        severity: "error",
        codes: [a.code, b.code],
        message: `${a.venue} is booked for both ${a.code} and ${b.code} on ${a.date}, ${a.startTime}-${b.endTime}.`,
      });
    }
  }
  return clashes;
}

/** The same paper scheduled twice in one revision. A warning, not a block. */
export function findDuplicatePapers(entries = []) {
  const seen = new Map();
  const duplicates = [];
  entries.forEach((entry) => {
    const key = String(entry.code ?? "").toUpperCase();
    if (!key) return;
    if (seen.has(key)) {
      duplicates.push({
        code: "duplicate_paper",
        severity: "warning",
        codes: [key],
        message: `${key} appears more than once in this revision.`,
      });
    }
    seen.set(key, entry);
  });
  return duplicates;
}

/** Duplicate papers plus papers whose cohort exceeds their hall's capacity. */
export function warningsForRevision(revision, venues = []) {
  const entries = revision?.entries ?? [];
  return [...findDuplicatePapers(entries), ...findCapacityWarnings(entries, venues)];
}

export function validateEntryFields(entry = {}) {
  const fields = {};
  const code = String(entry.code ?? "").trim().toUpperCase();
  const title = String(entry.title ?? "").trim();
  const date = String(entry.date ?? "").trim();
  const venue = String(entry.venue ?? "").trim();

  if (!code) fields.code = "Enter the course code, for example CSC 301.";
  else if (!/^[A-Z]{2,4}\s?\d{3}[A-Z]?$/.test(code)) {
    fields.code = "Use a course code such as CSC 301.";
  }

  if (title.length < 3) fields.title = "Enter the course title.";

  if (!date) fields.date = "Choose the examination date.";
  else if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) fields.date = "Choose a valid date.";

  const start = timeToMinutes(entry.startTime);
  const end = timeToMinutes(entry.endTime);
  if (!Number.isFinite(start)) fields.startTime = "Choose the start time.";
  if (!Number.isFinite(end)) fields.endTime = "Choose the end time.";
  else if (Number.isFinite(start) && end <= start) {
    fields.endTime = "The end time must be after the start time.";
  }

  if (venue.length < 2) fields.venue = "Enter the examination venue.";

  if (entry.cohort !== undefined && entry.cohort !== null && String(entry.cohort) !== "") {
    const cohort = Number(entry.cohort);
    if (!Number.isInteger(cohort) || cohort < 0) {
      fields.cohort = "Enter the cohort size as a whole number.";
    }
  }

  return fields;
}

export function normalizeEntry(entry = {}) {
  const durationMins = computeDurationMins(entry.startTime, entry.endTime);
  return {
    id:
      entry.id ||
      `e${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`.toUpperCase(),
    code: String(entry.code ?? "").trim().toUpperCase(),
    title: String(entry.title ?? "").trim(),
    date: String(entry.date ?? "").trim(),
    startTime: String(entry.startTime ?? "").trim(),
    endTime: String(entry.endTime ?? "").trim(),
    durationMins: durationMins ?? 0,
    venue: String(entry.venue ?? "").trim(),
    invigilator: String(entry.invigilator ?? "").trim(),
    cohort: Number(entry.cohort) || 0,
    notes: String(entry.notes ?? "").trim(),
    status: "draft",
  };
}

function assertRole(actor, allowed, message) {
  if (!actor || !allowed.includes(actor.role)) {
    throw new ApiError(message, { status: 403, kind: ERROR_KIND.FORBIDDEN });
  }
}

function assertStatus(revision, expected, action) {
  if (!revision) {
    throw new ApiError("That revision no longer exists.", {
      status: 404,
      kind: ERROR_KIND.NOT_FOUND,
    });
  }
  if (revision.status !== expected) {
    throw new ApiError(
      `${action} is only possible on a ${STATUS_LABELS[expected].toLowerCase()} revision. This one is ${STATUS_LABELS[revision.status].toLowerCase()}.`,
      { status: 409, kind: ERROR_KIND.CONFLICT, code: "invalid_transition" },
    );
  }
}

function assertNoClashes(entries) {
  const clashes = findVenueClashes(entries);
  if (clashes.length) {
    throw new ApiError(clashes[0].message, {
      status: 409,
      kind: ERROR_KIND.CONFLICT,
      code: "venue_clash",
      warnings: clashes,
    });
  }
}

/** Adds or updates one paper inside a draft revision. */
export function saveEntry(revision, input, actor) {
  assertRole(actor, EDITOR_ROLES, "Only the Examinations Office can edit a revision.");
  assertStatus(revision, STATUS.DRAFT, "Editing papers");

  const fields = validateEntryFields(input);
  if (Object.keys(fields).length) {
    throw new ApiError("Some paper details are not valid.", {
      status: 422,
      kind: ERROR_KIND.VALIDATION,
      fields,
    });
  }

  const entry = normalizeEntry(input);
  const others = revision.entries.filter((item) => item.id !== entry.id);
  assertNoClashes([...others, entry]);

  const exists = revision.entries.some((item) => item.id === entry.id);
  const entries = exists
    ? revision.entries.map((item) => (item.id === entry.id ? entry : item))
    : [...revision.entries, entry];

  return {
    revision: { ...revision, entries, updatedAt: nowIso() },
    warnings: findDuplicatePapers(entries),
    entry,
  };
}

export function removeEntry(revision, entryId, actor) {
  assertRole(actor, EDITOR_ROLES, "Only the Examinations Office can edit a revision.");
  assertStatus(revision, STATUS.DRAFT, "Removing papers");
  return {
    revision: {
      ...revision,
      entries: revision.entries.filter((item) => item.id !== entryId),
      updatedAt: nowIso(),
    },
    warnings: [],
  };
}

const BULK_FIELDS = ["venue", "date", "startTime", "endTime"];

function selectBulkTargets(revision, entryIds) {
  const ids = new Set(Array.isArray(entryIds) ? entryIds : []);
  const targets = (revision.entries ?? []).filter((entry) => ids.has(entry.id));
  if (!targets.length) {
    throw new ApiError("Select at least one paper first.", {
      status: 422,
      kind: ERROR_KIND.VALIDATION,
      fields: { entries: "Select at least one paper." },
    });
  }
  return { ids, targets };
}

/** Shifts one paper to a new start time, keeping its duration when no end time is given. */
function shiftEntry(entry, patch) {
  const next = { ...entry, ...patch };
  if (patch.startTime !== undefined && patch.endTime === undefined) {
    const duration = computeDurationMins(entry.startTime, entry.endTime) ?? 120;
    const start = timeToMinutes(patch.startTime);
    if (Number.isFinite(start)) {
      next.endTime = minutesToTime(Math.min(start + duration, 23 * 60 + 59));
    }
  }
  return normalizeEntry(next);
}

/** Applies the same venue or date/time change to several papers at once. */
export function bulkUpdateEntries(revision, entryIds, changes = {}, actor) {
  assertRole(actor, EDITOR_ROLES, "Only the Examinations Office can edit a revision.");
  assertStatus(revision, STATUS.DRAFT, "Editing papers");

  const { ids, targets } = selectBulkTargets(revision, entryIds);

  const patch = {};
  BULK_FIELDS.forEach((field) => {
    if (changes[field] !== undefined) patch[field] = String(changes[field]).trim();
  });
  if (!Object.keys(patch).length) {
    throw new ApiError("Choose a venue or a new date and time slot.", {
      status: 422,
      kind: ERROR_KIND.VALIDATION,
      fields: { entries: "Choose a venue or a new date and time slot." },
    });
  }

  const nextEntries = revision.entries.map((entry) =>
    ids.has(entry.id) ? shiftEntry(entry, patch) : entry,
  );

  const fields = {};
  nextEntries
    .filter((entry) => ids.has(entry.id))
    .forEach((entry) => {
      const found = validateEntryFields(entry);
      if (Object.keys(found).length) Object.assign(fields, found);
    });
  if (Object.keys(fields).length) {
    throw new ApiError("Some paper details are not valid.", {
      status: 422,
      kind: ERROR_KIND.VALIDATION,
      fields,
    });
  }

  assertNoClashes(nextEntries);

  return {
    revision: { ...revision, entries: nextEntries, updatedAt: nowIso() },
    warnings: findDuplicatePapers(nextEntries),
    updated: targets.length,
  };
}

/** Removes several papers from a draft revision at once. */
export function bulkRemoveEntries(revision, entryIds, actor) {
  assertRole(actor, EDITOR_ROLES, "Only the Examinations Office can edit a revision.");
  assertStatus(revision, STATUS.DRAFT, "Removing papers");

  const { ids, targets } = selectBulkTargets(revision, entryIds);
  const entries = revision.entries.filter((entry) => !ids.has(entry.id));

  return {
    revision: { ...revision, entries, updatedAt: nowIso() },
    warnings: findDuplicatePapers(entries),
    removed: targets.length,
  };
}

/** Draft to Pending approval. */
export function submitForApproval(revision, actor) {
  assertRole(actor, EDITOR_ROLES, "Only the Examinations Office can submit a revision.");
  assertStatus(revision, STATUS.DRAFT, "Submitting a revision");

  if (!revision.entries.length) {
    throw new ApiError("Add at least one paper before submitting this revision.", {
      status: 422,
      kind: ERROR_KIND.VALIDATION,
      fields: { entries: "A revision needs at least one paper." },
    });
  }

  assertNoClashes(revision.entries);

  return {
    revision: {
      ...revision,
      status: STATUS.PENDING,
      submittedAt: nowIso(),
      submittedBy: actor.name,
      updatedAt: nowIso(),
    },
    warnings: warningsForRevision(revision),
  };
}

/** Rejected back to Draft so the Exams Office can correct it. */
export function reopenRevision(revision, actor) {
  assertRole(actor, EDITOR_ROLES, "Only the Examinations Office can reopen a revision.");
  assertStatus(revision, STATUS.REJECTED, "Reopening a revision");

  return {
    revision: { ...revision, status: STATUS.DRAFT, updatedAt: nowIso() },
    warnings: [],
  };
}

/** Pending approval to Published. The caller supersedes the old published one. */
export function approveRevision(revision, actor) {
  assertRole(actor, APPROVER_ROLES, "Only an approver can publish a revision.");
  assertStatus(revision, STATUS.PENDING, "Publishing");

  if (!revision.entries.length) {
    throw new ApiError("This revision has no papers to publish.", {
      status: 422,
      kind: ERROR_KIND.VALIDATION,
    });
  }

  assertNoClashes(revision.entries);

  return {
    revision: {
      ...revision,
      status: STATUS.PUBLISHED,
      publishedAt: nowIso(),
      approvedBy: actor.name,
      updatedAt: nowIso(),
      entries: revision.entries.map((entry) => ({ ...entry, status: STATUS.PUBLISHED })),
    },
    warnings: warningsForRevision(revision),
  };
}

export function rejectRevision(revision, actor, note) {
  assertRole(actor, APPROVER_ROLES, "Only an approver can reject a revision.");
  assertStatus(revision, STATUS.PENDING, "Rejecting");

  const reason = String(note ?? "").trim();
  if (reason.length < MIN_REJECTION_LENGTH) {
    throw new ApiError("Give the Examinations Office a reason for the rejection.", {
      status: 422,
      kind: ERROR_KIND.VALIDATION,
      fields: {
        note: `Write at least ${MIN_REJECTION_LENGTH} characters so the Examinations Office knows what to correct.`,
      },
    });
  }

  return {
    revision: {
      ...revision,
      status: STATUS.REJECTED,
      rejectionNote: reason,
      rejectedBy: actor.name,
      rejectedAt: nowIso(),
      updatedAt: nowIso(),
    },
    warnings: [],
  };
}

/** Takes a previously published revision out of the public view. */
export function supersedeRevision(revision) {
  return {
    ...revision,
    status: STATUS.SUPERSEDED,
    entries: revision.entries.map((entry) => ({ ...entry, status: STATUS.SUPERSEDED })),
  };
}

const COMPARED_FIELDS = ["title", "date", "startTime", "endTime", "venue"];

/** Added, removed and changed papers against the published revision. */
export function revisionChanges(revision, published) {
  const current = revision?.entries ?? [];
  const base = published?.entries ?? [];
  const currentByCode = new Map(current.map((entry) => [entry.code, entry]));
  const baseByCode = new Map(base.map((entry) => [entry.code, entry]));

  const added = current.filter((entry) => !baseByCode.has(entry.code));
  const removed = base.filter((entry) => !currentByCode.has(entry.code));
  const changed = current.filter((entry) => {
    const previous = baseByCode.get(entry.code);
    if (!previous) return false;
    return COMPARED_FIELDS.some((field) => String(previous[field]) !== String(entry[field]));
  });

  return {
    added,
    removed,
    changed,
    count: added.length + removed.length + changed.length,
  };
}

function clashSignature(clash) {
  return [...(clash?.codes ?? [])].sort().join("|");
}

/**
 * Before/after comparison against the published revision: the existing
 * added/removed/changed lists plus per-paper previous/proposed slots and
 * venues, the moved and venue-change counts, and any new venue clashes.
 */
export function revisionDiff(revision, published) {
  const changes = revisionChanges(revision, published);
  const publishedClashes = new Set(
    findVenueClashes(published?.entries ?? []).map(clashSignature),
  );
  const newClashes = findVenueClashes(revision?.entries ?? []).filter(
    (clash) => !publishedClashes.has(clashSignature(clash)),
  );
  const baseByCode = new Map((published?.entries ?? []).map((entry) => [entry.code, entry]));

  const diffs = changes.changed.map((entry) => {
    const previous = baseByCode.get(entry.code) ?? null;
    return {
      entry,
      previous,
      moved:
        String(previous?.date) !== String(entry.date) ||
        String(previous?.startTime) !== String(entry.startTime) ||
        String(previous?.endTime) !== String(entry.endTime),
      venueChanged: String(previous?.venue) !== String(entry.venue),
    };
  });

  const moved = diffs.filter((diff) => diff.moved);
  const venueChanges = diffs.filter((diff) => diff.venueChanged);

  return {
    added: changes.added,
    removed: changes.removed,
    changed: diffs,
    changedEntries: changes.changed,
    count: changes.count,
    moved,
    venueChanges,
    newClashes,
    kpis: {
      movedPapers: moved.length,
      venueChanges: venueChanges.length,
      newClashes: newClashes.length,
    },
  };
}