/**
 * Mock audit log.
 *
 * Every mutating mock store appends to this one log, so the audit page shows
 * the same history the workflow produced. Newest entries come first.
 */
import { browserStorage } from "./browser-storage";
import { AUDIT_ACTIONS, filterAuditEntries } from "./audit-rules";

const STORAGE_KEY = "ettms.audit.v1";

function clone(value) {
  return value == null ? null : JSON.parse(JSON.stringify(value));
}

function seedEntries() {
  return [
    {
      id: "a15",
      timestamp: "2026-12-16T09:30:00Z",
      actor: { name: "Ifeoma Balogun", role: "officer" },
      action: AUDIT_ACTIONS.PAPER_SAVED,
      summary: "Revision 7: CSC 350 Software Engineering added to Hall B on 2027-01-20.",
    },
    {
      id: "a14",
      timestamp: "2026-12-16T08:15:00Z",
      actor: { name: "Ifeoma Balogun", role: "officer" },
      action: AUDIT_ACTIONS.REVISION_CREATED,
      summary: "Revision 7 created from the published revision.",
    },
    {
      id: "a13",
      timestamp: "2026-12-15T14:10:00Z",
      actor: { name: "Ifeoma Balogun", role: "officer" },
      action: AUDIT_ACTIONS.REVISION_SUBMITTED,
      summary: "Revision 6 submitted for approval.",
    },
    {
      id: "a12",
      timestamp: "2026-12-15T11:05:00Z",
      actor: { name: "Ifeoma Balogun", role: "officer" },
      action: AUDIT_ACTIONS.PAPER_SAVED,
      summary: "Revision 6: CSC 315 Database Systems moved to Hall D.",
    },
    {
      id: "a11",
      timestamp: "2026-12-15T08:40:00Z",
      actor: { name: "Ifeoma Balogun", role: "officer" },
      action: AUDIT_ACTIONS.LOGIN,
      summary: "Signed in to the portal.",
    },
    {
      id: "a10",
      timestamp: "2026-12-14T09:00:00Z",
      actor: { name: "Prof. Lorna Mensah", role: "dean" },
      action: AUDIT_ACTIONS.REVISION_APPROVED,
      summary: "Revision 4 approved and published.",
    },
    {
      id: "a09",
      timestamp: "2026-12-13T10:05:00Z",
      actor: { name: "Prof. Lorna Mensah", role: "dean" },
      action: AUDIT_ACTIONS.REVISION_REJECTED,
      summary:
        "Revision 5 rejected: invigilator cover is not confirmed for two papers. Confirm cover before resubmitting.",
    },
    {
      id: "a08",
      timestamp: "2026-12-12T16:20:00Z",
      actor: { name: "Ifeoma Balogun", role: "officer" },
      action: AUDIT_ACTIONS.VENUE_SAVED,
      summary: "Hall D capacity updated to 200 seats.",
    },
    {
      id: "a07",
      timestamp: "2026-12-12T15:00:00Z",
      actor: { name: "Ifeoma Balogun", role: "officer" },
      action: AUDIT_ACTIONS.REVISION_SUBMITTED,
      summary: "Revision 5 submitted for approval.",
    },
    {
      id: "a06",
      timestamp: "2026-12-11T08:40:00Z",
      actor: { name: "Ifeoma Balogun", role: "officer" },
      action: AUDIT_ACTIONS.REVISION_CREATED,
      summary: "Revision 5 created from the published revision.",
    },
    {
      id: "a05",
      timestamp: "2026-12-10T13:15:00Z",
      actor: { name: "Dr Femi Adeyemi", role: "hod" },
      action: AUDIT_ACTIONS.MILESTONE_SAVED,
      summary: "Approval deadline set to 2026-12-10.",
    },
    {
      id: "a04",
      timestamp: "2026-12-09T10:30:00Z",
      actor: { name: "Ifeoma Balogun", role: "officer" },
      action: AUDIT_ACTIONS.OFFERING_SAVED,
      summary: "MTH 308 added to the course offerings list.",
    },
    {
      id: "a03",
      timestamp: "2026-12-08T09:05:00Z",
      actor: { name: "Dr Femi Adeyemi", role: "hod" },
      action: AUDIT_ACTIONS.LOGIN,
      summary: "Signed in to the portal.",
    },
    {
      id: "a02",
      timestamp: "2026-12-02T10:00:00Z",
      actor: { name: "Ifeoma Balogun", role: "officer" },
      action: AUDIT_ACTIONS.REVISION_CREATED,
      summary: "Revision 4 created from the published revision.",
    },
    {
      id: "a01",
      timestamp: "2026-12-02T09:50:00Z",
      actor: { name: "Amara Nwankwo", role: "student" },
      action: AUDIT_ACTIONS.LOGIN,
      summary: "Signed in to the portal.",
    },
  ];
}

export function createAuditStore({ storage = null, latency = 0 } = {}) {
  let entries = null;

  function ensure() {
    if (entries) return entries;
    const raw = storage?.get?.(STORAGE_KEY);
    if (raw) {
      try {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed?.entries)) {
          entries = parsed.entries;
          return entries;
        }
      } catch {
        entries = null;
      }
    }
    entries = seedEntries();
    return entries;
  }

  function persist() {
    storage?.set?.(STORAGE_KEY, JSON.stringify({ entries }));
  }

  /** Synchronous so other mock stores can log without awaiting. */
  function record({ actor, action, summary, entityId = null }) {
    const entry = {
      id: `a${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`,
      timestamp: new Date().toISOString(),
      actor: { name: actor?.name ?? "System", role: actor?.role ?? null },
      action,
      summary,
      entityId,
    };
    ensure().unshift(entry);
    persist();
    return entry;
  }

  async function list(filters = {}) {
    if (latency > 0) await new Promise((resolve) => setTimeout(resolve, latency));
    return { data: { entries: clone(filterAuditEntries(ensure(), filters)) }, warnings: [] };
  }

  function reset() {
    entries = seedEntries();
    storage?.remove?.(STORAGE_KEY);
    return clone(entries);
  }

  return { list, record, reset };
}

export const mockAuditStore = createAuditStore({ storage: browserStorage, latency: 120 });