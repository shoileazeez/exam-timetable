/**
 * Command palette items. Pure module so role gating can be tested directly:
 * every item is derived from the same role rules the navigation uses.
 */
import { navForRole } from "./nav";
import { REVISION_VIEWER_ROLES, VENUE_VIEWER_ROLES, isEditor } from "./roles";
import { STATUS_LABELS } from "./revision-workflow";
import { formatExamDate } from "./timetable";

export const PALETTE_GROUPS = ["Go to", "Actions", "Courses", "Venues", "Revisions"];

const REVISION_WORKSPACE = /^\/revisions\/[^/]+$/;

export function buildPaletteItems({
  role = null,
  pathname = "/",
  courses = [],
  venues = [],
  revisions = [],
} = {}) {
  const items = [];

  navForRole(role ?? "student").forEach((section) => {
    section.items.forEach((item) => {
      if (item.phase !== "live") return;
      items.push({
        id: `route-${item.id}`,
        group: "Go to",
        label: item.label,
        hint: section.label,
        kind: "route",
        to: item.to,
        search: item.search ?? null,
      });
    });
  });

  if (!role) {
    items.push({
      id: "route-signin",
      group: "Go to",
      label: "Sign in",
      hint: "Portal access",
      kind: "route",
      to: "/login",
      search: null,
    });
  }

  const canSeeRevisions = REVISION_VIEWER_ROLES.includes(role);
  const canSeeVenues = VENUE_VIEWER_ROLES.includes(role);

  if (pathname === "/" || REVISION_WORKSPACE.test(pathname)) {
    items.push({
      id: "action-toggle-view",
      group: "Actions",
      label: "Toggle Table / Grid view",
      hint: "This page",
      kind: "command",
      command: "toggle-view",
    });
  }

  if (canSeeRevisions) {
    items.push({
      id: "action-filter-clashes",
      group: "Actions",
      label: "Filter revisions with clashes",
      hint: "Timetable revisions",
      kind: "navigate",
      to: "/revisions",
      search: { clashes: 1 },
    });
  }

  if (pathname === "/") {
    items.push({
      id: "action-toggle-my-exams",
      group: "Actions",
      label: "Toggle My Exams",
      hint: "Pinned papers",
      kind: "command",
      command: "toggle-my-exams",
    });
  } else {
    items.push({
      id: "action-toggle-my-exams",
      group: "Actions",
      label: "Open My Exams",
      hint: "Pinned papers",
      kind: "navigate",
      to: "/",
      search: { my: 1 },
    });
  }

  if (isEditor(role)) {
    items.push({
      id: "action-new-draft",
      group: "Actions",
      label: "Start a new draft revision",
      hint: "Examinations Office",
      kind: "draft",
    });
  }

  courses.forEach((row) => {
    items.push({
      id: `course-${row.code}-${row.date}-${row.time}`,
      group: "Courses",
      label: `${row.code} · ${row.title}`,
      hint: `${formatExamDate(row.date)} · ${row.time}`,
      kind: "course",
      code: row.code,
    });
  });

  if (canSeeVenues) {
    venues.forEach((venue) => {
      items.push({
        id: `venue-${venue.id}`,
        group: "Venues",
        label: venue.name,
        hint: `${venue.building} · ${venue.capacity} seats`,
        kind: "venue",
        to: "/venues",
      });
    });
  }

  if (canSeeRevisions) {
    revisions.forEach((revision) => {
      items.push({
        id: `revision-${revision.id}`,
        group: "Revisions",
        label: `Revision ${revision.revision} · ${revision.label}`,
        hint: STATUS_LABELS[revision.status] ?? revision.status,
        kind: "revision",
        revisionId: revision.id,
      });
    });
  }

  return items;
}

export function groupPaletteItems(items = []) {
  const groups = new Map();
  items.forEach((item) => {
    if (!groups.has(item.group)) groups.set(item.group, []);
    groups.get(item.group).push(item);
  });
  const order = [...PALETTE_GROUPS, ...groups.keys()];
  return [...new Set(order)]
    .filter((label) => groups.has(label))
    .map((label) => ({ label, items: groups.get(label) }));
}

export function filterPaletteItems(items = [], query = "") {
  const needle = String(query ?? "").trim().toLowerCase();
  if (!needle) return items;
  return items.filter((item) =>
    `${item.label} ${item.hint ?? ""} ${item.group}`.toLowerCase().includes(needle),
  );
}