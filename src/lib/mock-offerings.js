/**
 * Mock course offerings register.
 *
 * Seeded from the published timetable so cohort sizes and durations match the
 * papers, plus two courses that have no paper in the current draft revision so
 * the "missing from draft" flag has something to show.
 */
import { ApiError, ERROR_KIND } from "./api-errors";
import { browserStorage } from "./browser-storage";
import { AUDIT_ACTIONS } from "./audit-rules";
import { mockAuditStore } from "./mock-audit";
import { MOCK_PUBLISHED_REVISION } from "./mock-data";
import {
  levelFromCode,
  normalizeCode,
  normalizeOffering,
  sortOfferings,
  validateOffering,
} from "./offering-rules";
import { INTERNAL_ROLES } from "./roles";

const STORAGE_KEY = "ettms.offerings.v1";

const DEPARTMENT_BY_PREFIX = {
  CSC: "Computer Science",
  MTH: "Mathematics",
  PHY: "Physics",
  ENG: "Engineering",
  STA: "Statistics",
  BIO: "Biological Sciences",
  CHM: "Chemistry",
  LAW: "Law",
  ACC: "Accounting",
};

const EXTRA_COURSES = [
  {
    code: "CSC 410",
    title: "Machine Learning",
    department: "Computer Science",
    level: 400,
    cohortSize: 64,
    examDurationMins: 120,
    defaultInvigilator: "Dr A. Okonkwo",
  },
  {
    code: "BIO 302",
    title: "Genetics",
    department: "Biological Sciences",
    level: 300,
    cohortSize: 88,
    examDurationMins: 90,
    defaultInvigilator: "Dr N. Eze",
  },
];

function clone(value) {
  return value == null ? null : JSON.parse(JSON.stringify(value));
}

function seedOfferings() {
  const byCode = new Map();

  MOCK_PUBLISHED_REVISION.entries
    .filter((entry) => entry.status === "published")
    .forEach((entry) => {
      if (byCode.has(entry.code)) return;
      const prefix = entry.code.split(" ")[0];
      byCode.set(entry.code, {
        id: `off-${entry.code.replace(/\s+/g, "-").toLowerCase()}`,
        code: entry.code,
        title: entry.title,
        department: DEPARTMENT_BY_PREFIX[prefix] ?? "General Studies",
        level: levelFromCode(entry.code),
        cohortSize: entry.cohort,
        examDurationMins: entry.durationMins,
        defaultInvigilator: entry.invigilator,
      });
    });

  EXTRA_COURSES.forEach((course) => {
    byCode.set(course.code, {
      id: `off-${course.code.replace(/\s+/g, "-").toLowerCase()}`,
      ...course,
    });
  });

  return sortOfferings([...byCode.values()]);
}

export function createOfferingStore({ storage = null, latency = 0 } = {}) {
  let state = null;

  const wait = () =>
    latency > 0 ? new Promise((resolve) => setTimeout(resolve, latency)) : Promise.resolve();

  function ensure() {
    if (state) return state;
    const raw = storage?.get?.(STORAGE_KEY);
    if (raw) {
      try {
        const parsed = JSON.parse(raw);
        if (parsed && Array.isArray(parsed.offerings)) {
          state = parsed;
          return state;
        }
      } catch {
        state = null;
      }
    }
    state = { offerings: seedOfferings() };
    return state;
  }

  function persist() {
    if (state) storage?.set?.(STORAGE_KEY, JSON.stringify(state));
  }

  async function list() {
    await wait();
    return { data: { offerings: clone(sortOfferings(ensure().offerings)) }, warnings: [] };
  }

  async function saveOffering({ offering, actor }) {
    await wait();
    if (!INTERNAL_ROLES.includes(actor?.role)) {
      throw new ApiError("Only the Examinations Office and approvers can change course offerings.", {
        status: 403,
        kind: ERROR_KIND.FORBIDDEN,
      });
    }

    const fields = validateOffering(offering);
    if (Object.keys(fields).length) {
      throw new ApiError("Some course details are not valid.", {
        status: 422,
        kind: ERROR_KIND.VALIDATION,
        fields,
      });
    }

    const current = ensure();
    const next = normalizeOffering(offering);
    const editingId = offering?.id ?? null;
    const duplicate = current.offerings.some(
      (item) => item.id !== editingId && normalizeCode(item.code) === next.code,
    );
    if (duplicate) {
      throw new ApiError("That course code is already on the list.", {
        status: 409,
        kind: ERROR_KIND.CONFLICT,
        fields: { code: "Another course already uses this code." },
      });
    }

    const exists = current.offerings.some((item) => item.id === next.id);
    current.offerings = exists
      ? current.offerings.map((item) => (item.id === next.id ? next : item))
      : [...current.offerings, next];
    persist();

    mockAuditStore.record({
      actor,
      action: AUDIT_ACTIONS.OFFERING_SAVED,
      summary: `${next.code} ${next.title} saved to the course offerings list.`,
      entityId: next.id,
    });

    return { data: { offerings: clone(sortOfferings(current.offerings)) }, warnings: [] };
  }

  function reset() {
    state = { offerings: seedOfferings() };
    storage?.remove?.(STORAGE_KEY);
    return clone(state);
  }

  return { list, saveOffering, reset };
}

export const mockOfferingStore = createOfferingStore({ storage: browserStorage, latency: 160 });