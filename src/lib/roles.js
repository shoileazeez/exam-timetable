/**
 * Role model for the portal.
 *
 * The ids match the portal navigation so a signed-in user sees exactly the
 * sections their role is allowed to open.
 */
export const ROLES = [
  { id: "student", label: "Student", scope: "Published timetable only" },
  { id: "invigilator", label: "Invigilator", scope: "Duties and hall allocations" },
  { id: "officer", label: "Exams Officer", scope: "Drafting and publication" },
  { id: "hod", label: "Head of Department", scope: "Departmental review" },
  { id: "dean", label: "Dean of Faculty", scope: "Faculty approval" },
];

export const ALL_ROLES = ROLES.map((role) => role.id);

export function roleLabel(roleId) {
  return ROLES.find((role) => role.id === roleId)?.label ?? "Visitor";
}

export const EDITOR_ROLES = ["officer"];
export const APPROVER_ROLES = ["hod", "dean"];
export const REVISION_VIEWER_ROLES = ["officer", "hod", "dean"];

/** Staff roles that work on the internal planning modules. */
export const INTERNAL_ROLES = ["officer", "hod", "dean"];
export const CALENDAR_EDITOR_ROLES = INTERNAL_ROLES;
export const OFFERING_VIEWER_ROLES = INTERNAL_ROLES;
export const VENUE_VIEWER_ROLES = INTERNAL_ROLES;
export const AUDIT_VIEWER_ROLES = APPROVER_ROLES;
export const INVIGILATION_VIEWER_ROLES = ["invigilator", "officer"];
export const INVIGILATION_EDITOR_ROLES = ["officer"];

export const ACCESS = {
  ALLOW: "allow",
  SIGN_IN: "signin",
  FORBIDDEN: "forbidden",
};

export function isEditor(role) {
  return EDITOR_ROLES.includes(role);
}

export function isApprover(role) {
  return APPROVER_ROLES.includes(role);
}

export function isInternal(role) {
  return INTERNAL_ROLES.includes(role);
}

export function canEditCalendar(role) {
  return CALENDAR_EDITOR_ROLES.includes(role);
}

export function canViewRevisions(role) {
  return REVISION_VIEWER_ROLES.includes(role);
}

export function canManageInvigilation(role) {
  return INVIGILATION_EDITOR_ROLES.includes(role);
}

/**
 * Gating decision for a protected route.
 * No session at all means sign in; a signed-in user without the role gets 403.
 */
export function resolveAccess(role, allow = []) {
  if (!role) return ACCESS.SIGN_IN;
  if (!allow.length) return ACCESS.ALLOW;
  return allow.includes(role) ? ACCESS.ALLOW : ACCESS.FORBIDDEN;
}

/** Where a role lands after signing in. */
export function homePathFor(role) {
  if (isApprover(role)) return "/approvals";
  if (isEditor(role)) return "/revisions";
  return "/";
}

/** Only same-origin absolute paths are accepted as a post-sign-in destination. */
export function safeReturnTo(value, fallback = "/") {
  const candidate = typeof value === "string" ? value.trim() : "";
  if (!candidate.startsWith("/") || candidate.startsWith("//")) return fallback;
  if (candidate.startsWith("/login")) return fallback;
  return candidate;
}