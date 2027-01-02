/**
 * Who may open which portal route, and the capability matrix shown on the
 * profile page. One source of truth for gating and for the permissions table.
 */
import {
  ALL_ROLES,
  APPROVER_ROLES,
  AUDIT_VIEWER_ROLES,
  CALENDAR_EDITOR_ROLES,
  EDITOR_ROLES,
  INTERNAL_ROLES,
  INVIGILATION_EDITOR_ROLES,
  INVIGILATION_VIEWER_ROLES,
  REVISION_VIEWER_ROLES,
} from "./roles";

export const ROUTE_ACCESS = {
  "/revisions": REVISION_VIEWER_ROLES,
  "/approvals": REVISION_VIEWER_ROLES,
  "/offerings": INTERNAL_ROLES,
  "/venues": INTERNAL_ROLES,
  "/invigilation": INVIGILATION_VIEWER_ROLES,
  "/audit": AUDIT_VIEWER_ROLES,
  "/calendar": ALL_ROLES,
  "/profile": ALL_ROLES,
};

/** Role list for a pathname; unknown paths are open to every signed-in role. */
export function accessFor(pathname) {
  const path = String(pathname ?? "");
  const key = Object.keys(ROUTE_ACCESS).find(
    (route) => path === route || path.startsWith(`${route}/`),
  );
  return key ? ROUTE_ACCESS[key] : ALL_ROLES;
}

export const CAPABILITIES = [
  { id: "timetable", label: "View the published examination timetable", roles: ALL_ROLES },
  { id: "calendar-view", label: "View the academic calendar", roles: ALL_ROLES },
  { id: "calendar-edit", label: "Add or update calendar milestones", roles: CALENDAR_EDITOR_ROLES },
  {
    id: "revisions-view",
    label: "View timetable revisions and the approvals queue",
    roles: REVISION_VIEWER_ROLES,
  },
  {
    id: "revisions-edit",
    label: "Draft papers and submit a revision for approval",
    roles: EDITOR_ROLES,
  },
  {
    id: "revisions-approve",
    label: "Approve, publish or reject a revision",
    roles: APPROVER_ROLES,
  },
  { id: "offerings", label: "Manage course offerings", roles: INTERNAL_ROLES },
  { id: "venues", label: "Manage venues and capacity", roles: INTERNAL_ROLES },
  {
    id: "invigilation-view",
    label: "View invigilation duties and clashes",
    roles: INVIGILATION_VIEWER_ROLES,
  },
  {
    id: "invigilation-edit",
    label: "Assign or update invigilators",
    roles: INVIGILATION_EDITOR_ROLES,
  },
  { id: "audit", label: "View the audit trail", roles: AUDIT_VIEWER_ROLES },
  { id: "profile", label: "View profile and access", roles: ALL_ROLES },
];