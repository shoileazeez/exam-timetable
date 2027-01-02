import {
  BookOpen,
  Building2,
  CalendarDays,
  CalendarRange,
  ClipboardList,
  GitBranch,
  ScrollText,
  ShieldCheck,
  UserRound,
} from "lucide-react";
import {
  ALL_ROLES,
  AUDIT_VIEWER_ROLES,
  INTERNAL_ROLES,
  INVIGILATION_VIEWER_ROLES,
  REVISION_VIEWER_ROLES,
  ROLES,
  roleLabel,
} from "@/lib/roles";

export { ROLES, ALL_ROLES, roleLabel };

/**
 * Role model. A signed-in session decides which of these the portal shows;
 * signed-out visitors see the public register only.
 */
export const NAV_SECTIONS = [
  {
    id: "register",
    label: "Public register",
    items: [
      {
        id: "timetable",
        label: "Examination timetable",
        to: "/",
        icon: CalendarDays,
        phase: "live",
        roles: ALL_ROLES,
      },
      {
        id: "calendar",
        label: "Academic calendar",
        to: "/calendar",
        icon: CalendarRange,
        phase: "live",
        roles: ALL_ROLES,
      },
    ],
  },
  {
    id: "planning",
    label: "Planning",
    items: [
      {
        id: "revisions",
        label: "Timetable revisions",
        to: "/revisions",
        icon: GitBranch,
        phase: "live",
        roles: REVISION_VIEWER_ROLES,
      },
      {
        id: "offerings",
        label: "Course offerings",
        to: "/offerings",
        icon: BookOpen,
        phase: "live",
        roles: INTERNAL_ROLES,
      },
      {
        id: "venues",
        label: "Venues and capacity",
        to: "/venues",
        icon: Building2,
        phase: "live",
        roles: INTERNAL_ROLES,
      },
      {
        id: "invigilation",
        label: "Invigilation duties",
        to: "/invigilation",
        icon: UserRound,
        phase: "live",
        roles: INVIGILATION_VIEWER_ROLES,
      },
    ],
  },
  {
    id: "governance",
    label: "Governance",
    items: [
      {
        id: "approvals",
        label: "Approvals queue",
        to: "/approvals",
        icon: ClipboardList,
        phase: "live",
        roles: REVISION_VIEWER_ROLES,
      },
      {
        id: "audit",
        label: "Audit trail",
        to: "/audit",
        icon: ScrollText,
        phase: "live",
        roles: AUDIT_VIEWER_ROLES,
      },
    ],
  },
  {
    id: "account",
    label: "My account",
    items: [
      {
        id: "profile",
        label: "Profile and access",
        to: "/profile",
        icon: ShieldCheck,
        phase: "live",
        roles: ALL_ROLES,
      },
    ],
  },
];

const navCache = new Map();

/** Sections filtered to the items the role may see; cached per role. */
export function navForRole(roleId) {
  const key = roleId ?? "student";
  if (navCache.has(key)) return navCache.get(key);
  const sections = NAV_SECTIONS.map((section) => ({
    ...section,
    items: section.items.filter((item) => item.roles.includes(key)),
  })).filter((section) => section.items.length > 0);
  navCache.set(key, sections);
  return sections;
}

export function isNavItemActive(item, pathname, search = {}) {
  const onPath =
    item.to === "/" ? pathname === "/" : pathname === item.to || pathname.startsWith(`${item.to}/`);
  if (!onPath) return false;
  if (!item.search) return true;
  return Object.entries(item.search).every(([key, value]) => search[key] === value);
}

export function findNavItem(pathname, search = {}) {
  for (const section of NAV_SECTIONS) {
    for (const item of section.items) {
      if (isNavItemActive(item, pathname, search)) return { section, item };
    }
  }
  return null;
}

/** Copy for placeholder pages of modules that are still planned. */
export const MODULES = {
  invigilation: {
    title: "Invigilation duties",
    summary: "Assign invigilators to halls and sessions, with workload balancing across the period.",
    includes: [
      "Duty roster by session",
      "Invigilator availability",
      "Workload summary",
    ],
  },
};

export function moduleMeta(moduleId) {
  return MODULES[moduleId] ?? MODULES.invigilation;
}