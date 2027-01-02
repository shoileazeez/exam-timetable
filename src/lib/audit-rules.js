/**
 * Audit trail vocabulary and filtering.
 *
 * Pure module: the mock store and the audit page share these helpers, and the
 * test suite exercises them directly.
 */
export const AUDIT_ACTIONS = {
  LOGIN: "auth.login",
  LOGOUT: "auth.logout",
  REVISION_CREATED: "revision.created",
  PAPER_SAVED: "revision.paper_saved",
  PAPER_REMOVED: "revision.paper_removed",
  REVISION_SUBMITTED: "revision.submitted",
  REVISION_APPROVED: "revision.approved",
  REVISION_REJECTED: "revision.rejected",
  REVISION_REOPENED: "revision.reopened",
  OFFERING_SAVED: "offering.saved",
  VENUE_SAVED: "venue.saved",
  DUTY_UPDATED: "invigilation.duty_updated",
  MILESTONE_SAVED: "calendar.milestone_saved",
};

export const ACTION_LABELS = {
  "auth.login": "Sign in",
  "auth.logout": "Sign out",
  "revision.created": "Revision created",
  "revision.paper_saved": "Paper saved",
  "revision.paper_removed": "Paper removed",
  "revision.submitted": "Submitted for approval",
  "revision.approved": "Approved and published",
  "revision.rejected": "Rejected",
  "revision.reopened": "Reopened for editing",
  "offering.saved": "Course offering updated",
  "venue.saved": "Venue updated",
  "invigilation.duty_updated": "Invigilation duty updated",
  "calendar.milestone_saved": "Calendar milestone updated",
};

export const AUDIT_ACTION_OPTIONS = Object.entries(ACTION_LABELS).map(([value, label]) => ({
  value,
  label,
}));

export function actionLabel(action) {
  return ACTION_LABELS[action] ?? action;
}

/** Filter by actor name, action id and an inclusive YYYY-MM-DD date range. */
export function filterAuditEntries(entries = [], { actor = "", action = "", from = "", to = "" } = {}) {
  const actorName = String(actor ?? "").trim();
  const actionId = String(action ?? "").trim();
  const fromDay = String(from ?? "").trim();
  const toDay = String(to ?? "").trim();

  return entries.filter((entry) => {
    if (actorName && entry.actor?.name !== actorName) return false;
    if (actionId && entry.action !== actionId) return false;
    const day = String(entry.timestamp ?? "").slice(0, 10);
    if (fromDay && day < fromDay) return false;
    if (toDay && day > toDay) return false;
    return true;
  });
}

/** Distinct actors present in the log, for the actor filter. */
export function auditActors(entries = []) {
  const names = new Set();
  entries.forEach((entry) => {
    if (entry.actor?.name) names.add(entry.actor.name);
  });
  return [...names].sort((a, b) => a.localeCompare(b));
}