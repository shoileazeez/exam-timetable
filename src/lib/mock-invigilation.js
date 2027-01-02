/**
 * Mock invigilation duty register.
 *
 * Duties are seeded from the published examination timetable so every paper has
 * a roster entry. Two deliberate seed cases keep the module useful out of the
 * box: one proposed substitution that clashes with a confirmed duty, and one
 * paper still waiting for cover.
 */
import { ApiError, ERROR_KIND } from "./api-errors";
import { browserStorage } from "./browser-storage";
import { AUDIT_ACTIONS } from "./audit-rules";
import { mockAuditStore } from "./mock-audit";
import { MOCK_PUBLISHED_REVISION } from "./mock-data";
import { INVIGILATION_EDITOR_ROLES } from "./roles";
import {
  DUTY_STATUS,
  applyAssignment,
  findInvigilatorClashes,
  invigilatorRoleLabel,
  statusLabel,
  validateDuty,
} from "./invigilation-rules";

const STORAGE_KEY = "ettms.invigilation.v1";

const EXTRA_INVIGILATORS = [
  { id: "inv-p-nwachi", name: "Dr P. Nwachi", department: "Faculty of Science" },
  { id: "inv-r-adebayo", name: "Ms R. Adebayo", department: "Examinations and Records Office" },
];

const SEED_OVERRIDES = {
  // Dr A. Okonkwo is already in Hall A for CSC 315 at the same time: flagged as a clash.
  e06: {
    invigilator: "Dr A. Okonkwo",
    invigilatorRole: "assistant",
    status: DUTY_STATUS.PENDING,
  },
  // Cover still to be arranged.
  e12: { invigilator: "", invigilatorRole: "", status: DUTY_STATUS.UNASSIGNED },
};

function clone(value) {
  return value == null ? null : JSON.parse(JSON.stringify(value));
}

function slug(name) {
  return String(name ?? "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

function seedDuties() {
  return MOCK_PUBLISHED_REVISION.entries
    .filter((entry) => entry.status === "published")
    .map((entry, index) => {
      const override = SEED_OVERRIDES[entry.id] ?? {};
      const invigilator = override.invigilator ?? entry.invigilator ?? "";
      const assigned = Boolean(String(invigilator).trim());
      return {
        id: `duty-${entry.id}`,
        paperId: entry.id,
        code: entry.code,
        title: entry.title,
        date: entry.date,
        startTime: entry.startTime,
        endTime: entry.endTime,
        venue: entry.venue,
        invigilator,
        invigilatorRole: assigned
          ? (override.invigilatorRole ?? (index % 3 === 0 ? "lead" : "assistant"))
          : "",
        status:
          override.status ??
          (assigned
            ? index % 5 === 0
              ? DUTY_STATUS.PENDING
              : DUTY_STATUS.CONFIRMED
            : DUTY_STATUS.UNASSIGNED),
        updatedAt: MOCK_PUBLISHED_REVISION.publishedAt,
        updatedBy: "Examinations and Records Office",
      };
    });
}

function rosterFrom(duties) {
  const byName = new Map();
  duties.forEach((duty) => {
    const name = String(duty.invigilator ?? "").trim();
    const key = name.toLowerCase();
    if (!name || byName.has(key)) return;
    byName.set(key, { id: `inv-${slug(name)}`, name, department: "Academic staff" });
  });
  EXTRA_INVIGILATORS.forEach((item) => {
    const key = item.name.toLowerCase();
    if (!byName.has(key)) byName.set(key, item);
  });
  return [...byName.values()].sort((a, b) => a.name.localeCompare(b.name));
}

export function createInvigilationStore({ storage = null, latency = 0 } = {}) {
  let state = null;

  const wait = () =>
    latency > 0 ? new Promise((resolve) => setTimeout(resolve, latency)) : Promise.resolve();

  function ensure() {
    if (state) return state;
    const raw = storage?.get?.(STORAGE_KEY);
    if (raw) {
      try {
        const parsed = JSON.parse(raw);
        if (parsed && Array.isArray(parsed.duties) && parsed.duties.length) {
          state = parsed;
          return state;
        }
      } catch {
        state = null;
      }
    }
    state = { duties: seedDuties() };
    return state;
  }

  function persist() {
    if (state) storage?.set?.(STORAGE_KEY, JSON.stringify(state));
  }

  async function listDuties() {
    await wait();
    return { data: { duties: clone(ensure().duties) }, warnings: [] };
  }

  async function listInvigilators() {
    await wait();
    return { data: { invigilators: clone(rosterFrom(ensure().duties)) }, warnings: [] };
  }

  async function updateDuty({ id, invigilator, role, status, actor }) {
    await wait();
    if (!INVIGILATION_EDITOR_ROLES.includes(actor?.role)) {
      throw new ApiError("Only the Examinations Office can assign invigilators.", {
        status: 403,
        kind: ERROR_KIND.FORBIDDEN,
      });
    }

    const current = ensure();
    const duty = current.duties.find((item) => item.id === id);
    if (!duty) {
      throw new ApiError("That invigilation duty no longer exists.", {
        status: 404,
        kind: ERROR_KIND.NOT_FOUND,
      });
    }

    const fields = validateDuty({ invigilator, role, status });
    if (Object.keys(fields).length) {
      throw new ApiError("Check the assignment details.", {
        status: 422,
        kind: ERROR_KIND.VALIDATION,
        fields,
      });
    }

    const next = applyAssignment(duty, { invigilator, role, status });
    next.updatedAt = new Date().toISOString();
    next.updatedBy = actor.name;

    current.duties = current.duties.map((item) => (item.id === id ? next : item));
    persist();

    mockAuditStore.record({
      actor,
      action: AUDIT_ACTIONS.DUTY_UPDATED,
      summary: next.invigilator
        ? `${next.code}: ${next.invigilator} assigned as ${invigilatorRoleLabel(next.invigilatorRole).toLowerCase()} (${statusLabel(next.status).toLowerCase()}).`
        : `${next.code}: invigilator cleared, duty marked unassigned.`,
      entityId: next.id,
    });

    const duties = clone(current.duties);
    const warnings = findInvigilatorClashes(duties).map((clash) => ({
      code: clash.code,
      message: clash.message,
    }));
    return { data: { duties }, warnings };
  }

  function reset() {
    state = { duties: seedDuties() };
    storage?.remove?.(STORAGE_KEY);
    return clone(state);
  }

  return { listDuties, listInvigilators, updateDuty, reset };
}

export const mockInvigilationStore = createInvigilationStore({
  storage: browserStorage,
  latency: 140,
});