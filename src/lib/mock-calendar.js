/**
 * Mock academic calendar. Public to read; only the Examinations Office and the
 * approvers can add or update milestones.
 */
import { ApiError, ERROR_KIND } from "./api-errors";
import { browserStorage } from "./browser-storage";
import { AUDIT_ACTIONS } from "./audit-rules";
import { mockAuditStore } from "./mock-audit";
import { normalizeMilestone, sortMilestones, validateMilestone } from "./calendar-rules";
import { CALENDAR_EDITOR_ROLES } from "./roles";

const STORAGE_KEY = "ettms.calendar.v1";

function clone(value) {
  return value == null ? null : JSON.parse(JSON.stringify(value));
}

function seedMilestones() {
  return [
    {
      id: "m01",
      title: "Semester 1 begins",
      date: "2026-09-14",
      endDate: null,
      category: "semester",
      description: "Teaching starts for all faculties.",
    },
    {
      id: "m02",
      title: "Draft timetable deadline",
      date: "2026-11-20",
      endDate: null,
      category: "deadline",
      description: "The Examinations Office submits the draft for departmental review.",
    },
    {
      id: "m03",
      title: "Approval deadline",
      date: "2026-12-10",
      endDate: null,
      category: "deadline",
      description: "Heads of department and the dean sign off the examination timetable.",
    },
    {
      id: "m04",
      title: "Publication of the examination timetable",
      date: "2026-12-14",
      endDate: null,
      category: "publication",
      description: "Revision 4 goes live on the public register.",
    },
    {
      id: "m05",
      title: "Resit draft window",
      date: "2026-12-15",
      endDate: "2026-12-24",
      category: "deadline",
      description: "Resit papers can be drafted and submitted for approval.",
    },
    {
      id: "m06",
      title: "Semester 1 examination period",
      date: "2027-01-11",
      endDate: "2027-01-22",
      category: "examination",
      description: "Examinations run across all campuses, morning and afternoon sessions.",
    },
    {
      id: "m07",
      title: "Semester 1 ends",
      date: "2027-02-05",
      endDate: null,
      category: "semester",
      description: "Last day of teaching and assessment for the semester.",
    },
    {
      id: "m08",
      title: "Semester 2 begins",
      date: "2027-02-22",
      endDate: null,
      category: "semester",
      description: "Teaching starts for the second semester.",
    },
  ];
}

export function createCalendarStore({ storage = null, latency = 0 } = {}) {
  let state = null;

  const wait = () =>
    latency > 0 ? new Promise((resolve) => setTimeout(resolve, latency)) : Promise.resolve();

  function ensure() {
    if (state) return state;
    const raw = storage?.get?.(STORAGE_KEY);
    if (raw) {
      try {
        const parsed = JSON.parse(raw);
        if (parsed && Array.isArray(parsed.milestones)) {
          state = parsed;
          return state;
        }
      } catch {
        state = null;
      }
    }
    state = { milestones: seedMilestones() };
    return state;
  }

  function persist() {
    if (state) storage?.set?.(STORAGE_KEY, JSON.stringify(state));
  }

  async function list() {
    await wait();
    return { data: { milestones: clone(sortMilestones(ensure().milestones)) }, warnings: [] };
  }

  async function saveMilestone({ milestone, actor }) {
    await wait();
    if (!CALENDAR_EDITOR_ROLES.includes(actor?.role)) {
      throw new ApiError("Only the Examinations Office and approvers can change the calendar.", {
        status: 403,
        kind: ERROR_KIND.FORBIDDEN,
      });
    }

    const fields = validateMilestone(milestone);
    if (Object.keys(fields).length) {
      throw new ApiError("Some milestone details are not valid.", {
        status: 422,
        kind: ERROR_KIND.VALIDATION,
        fields,
      });
    }

    const current = ensure();
    const next = normalizeMilestone(milestone);
    const exists = current.milestones.some((item) => item.id === next.id);
    current.milestones = exists
      ? current.milestones.map((item) => (item.id === next.id ? next : item))
      : [...current.milestones, next];
    persist();

    mockAuditStore.record({
      actor,
      action: AUDIT_ACTIONS.MILESTONE_SAVED,
      summary: `${next.title} set to ${next.date}${next.endDate ? ` to ${next.endDate}` : ""}.`,
      entityId: next.id,
    });

    return { data: { milestones: clone(sortMilestones(current.milestones)) }, warnings: [] };
  }

  function reset() {
    state = { milestones: seedMilestones() };
    storage?.remove?.(STORAGE_KEY);
    return clone(state);
  }

  return { list, saveMilestone, reset };
}

export const mockCalendarStore = createCalendarStore({ storage: browserStorage, latency: 160 });