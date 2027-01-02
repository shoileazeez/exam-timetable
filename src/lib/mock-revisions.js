/**
 * Mock backend for timetable revisions.
 *
 * The store mirrors the real API contract (envelope in, ApiError out) so the
 * UI cannot tell which one it is talking to. It seeds the same published
 * revision the Phase 1 public view used, plus the three newer revisions that
 * were already listed on the public page.
 */
import { ApiError, ERROR_KIND } from "./api-errors";
import { browserStorage } from "./browser-storage";
import { AUDIT_ACTIONS } from "./audit-rules";
import { mockAuditStore } from "./mock-audit";
import { MOCK_PUBLISHED_REVISION } from "./mock-data";
import { mockVenueStore } from "./mock-venues";
import { EDITOR_ROLES } from "./roles";
import * as workflow from "./revision-workflow";

const { STATUS } = workflow;
const STORAGE_KEY = "ettms.revisions.v1";

function clone(value) {
  return value == null ? null : JSON.parse(JSON.stringify(value));
}

function rawEntry(id) {
  return MOCK_PUBLISHED_REVISION.entries.find((entry) => entry.id === id);
}

function asDraft(entries) {
  return entries.filter(Boolean).map((entry) => ({ ...entry, status: STATUS.DRAFT }));
}

/** Current venue register, for capacity warnings on the papers. */
function venueRegister() {
  return mockVenueStore.all();
}

function notFoundError() {
  return new ApiError("That revision no longer exists.", {
    status: 404,
    kind: ERROR_KIND.NOT_FOUND,
  });
}

function seedState() {
  const base = MOCK_PUBLISHED_REVISION.entries.filter(
    (entry) => entry.status === STATUS.PUBLISHED,
  );

  const published = {
    id: "rev-4",
    revision: 4,
    status: STATUS.PUBLISHED,
    label: "Semester 1 examination timetable",
    note: "Current published schedule",
    createdAt: "2026-12-02T10:00:00Z",
    updatedAt: MOCK_PUBLISHED_REVISION.publishedAt,
    publishedAt: MOCK_PUBLISHED_REVISION.publishedAt,
    approvedBy: MOCK_PUBLISHED_REVISION.approvedBy,
    createdBy: "Examinations and Records Office",
    entries: base.map((entry) => ({ ...entry, status: STATUS.PUBLISHED })),
  };

  const rejected = {
    id: "rev-5",
    revision: 5,
    status: STATUS.REJECTED,
    label: "Resit schedule",
    note: "Resit schedule returned for revision",
    createdAt: "2026-12-11T08:40:00Z",
    updatedAt: "2026-12-13T10:05:00Z",
    createdBy: "Ifeoma Balogun",
    rejectedBy: "Prof. Lorna Mensah",
    rejectedAt: "2026-12-13T10:05:00Z",
    rejectionNote:
      "Invigilator cover is not confirmed for two papers. Confirm cover before resubmitting.",
    entries: asDraft([...base, rawEntry("e22")]),
  };

  const pendingEntries = asDraft(base).map((entry) =>
    entry.code === "CSC 315" ? { ...entry, venue: "Hall D" } : entry,
  );
  pendingEntries.push(...asDraft([rawEntry("e23")]));

  const pending = {
    id: "rev-6",
    revision: 6,
    status: STATUS.PENDING,
    label: "Hall D capacity change",
    note: "Hall D capacity reduced, two papers moved",
    createdAt: "2026-12-14T11:20:00Z",
    updatedAt: "2026-12-15T14:10:00Z",
    createdBy: "Ifeoma Balogun",
    submittedBy: "Ifeoma Balogun",
    submittedAt: "2026-12-15T14:10:00Z",
    entries: pendingEntries,
  };

  const draftEntries = asDraft(base).map((entry) =>
    entry.code === "ENG 411" ? { ...entry, venue: "Engineering Workshop 1" } : entry,
  );
  draftEntries.push(...asDraft([rawEntry("e21"), rawEntry("e22")]));

  const draft = {
    id: "rev-7",
    revision: 7,
    status: STATUS.DRAFT,
    label: "Resit papers for final year courses",
    note: "Resit papers for two final year courses",
    createdAt: "2026-12-16T08:15:00Z",
    updatedAt: "2026-12-16T09:30:00Z",
    createdBy: "Ifeoma Balogun",
    entries: draftEntries,
  };

  return { revisions: [published, rejected, pending, draft] };
}

export function createRevisionStore({ storage = null, latency = 0 } = {}) {
  let state = null;

  const wait = () =>
    latency > 0 ? new Promise((resolve) => setTimeout(resolve, latency)) : Promise.resolve();

  function ensure() {
    if (state) return state;
    const raw = storage?.get?.(STORAGE_KEY);
    if (raw) {
      try {
        const parsed = JSON.parse(raw);
        if (parsed && Array.isArray(parsed.revisions) && parsed.revisions.length) {
          state = parsed;
          return state;
        }
      } catch {
        state = null;
      }
    }
    state = seedState();
    return state;
  }

  function persist() {
    if (state) storage?.set?.(STORAGE_KEY, JSON.stringify(state));
  }

  function find(revisionId) {
    return ensure().revisions.find((revision) => revision.id === revisionId) ?? null;
  }

  function replace(next) {
    const current = ensure();
    current.revisions = current.revisions.map((revision) =>
      revision.id === next.id ? next : revision,
    );
  }

  function latestPublished() {
    const published = ensure().revisions.filter(
      (revision) => revision.status === STATUS.PUBLISHED,
    );
    if (!published.length) return null;
    return [...published].sort((a, b) => b.revision - a.revision)[0];
  }

  function newerThan(revisionNumber) {
    const published = latestPublished();
    return ensure()
      .revisions.filter(
        (revision) => revision.revision > revisionNumber && revision.status !== STATUS.SUPERSEDED,
      )
      .sort((a, b) => b.revision - a.revision)
      .map((revision) => ({
        revision: revision.revision,
        status: revision.status,
        updatedAt: revision.updatedAt,
        changes: workflow.revisionChanges(revision, published).count,
        note: revision.note,
      }));
  }

  async function listRevisions() {
    await wait();
    const revisions = [...ensure().revisions]
      .sort((a, b) => b.revision - a.revision)
      .map(clone);
    return { data: { revisions }, warnings: [] };
  }

  async function getRevision(revisionId) {
    await wait();
    const revision = find(revisionId);
    if (!revision) throw notFoundError();
    return { data: { revision: clone(revision) }, warnings: [] };
  }

  async function createRevision({ actor }) {
    await wait();
    if (!EDITOR_ROLES.includes(actor?.role)) {
      throw new ApiError("Only the Examinations Office can start a revision.", {
        status: 403,
        kind: ERROR_KIND.FORBIDDEN,
      });
    }

    const current = ensure();
    const nextNumber = Math.max(...current.revisions.map((revision) => revision.revision)) + 1;
    const source = latestPublished();
    const revision = {
      id: `rev-${nextNumber}`,
      revision: nextNumber,
      status: STATUS.DRAFT,
      label: `Revision ${nextNumber}`,
      note: "New draft revision",
      createdAt: workflow.nowIso(),
      updatedAt: workflow.nowIso(),
      createdBy: actor.name,
      entries: (source?.entries ?? []).map((entry) => ({ ...entry, status: STATUS.DRAFT })),
    };

    current.revisions.push(revision);
    persist();
    mockAuditStore.record({
      actor,
      action: AUDIT_ACTIONS.REVISION_CREATED,
      summary: `Revision ${nextNumber} created from ${source ? `revision ${source.revision}` : "an empty schedule"}.`,
      entityId: revision.id,
    });
    return { data: { revision: clone(revision) }, warnings: [] };
  }

  async function saveEntry({ revisionId, entry, actor }) {
    await wait();
    const revision = find(revisionId);
    if (!revision) throw notFoundError();
    const { revision: next, entry: saved } = workflow.saveEntry(revision, entry, actor);
    replace(next);
    persist();
    mockAuditStore.record({
      actor,
      action: AUDIT_ACTIONS.PAPER_SAVED,
      summary: `Revision ${revision.revision}: ${saved.code} saved to ${saved.venue} on ${saved.date}.`,
      entityId: revision.id,
    });
    return {
      data: { revision: clone(next) },
      warnings: workflow.warningsForRevision(next, venueRegister()),
    };
  }

  async function deleteEntry({ revisionId, entryId, actor }) {
    await wait();
    const revision = find(revisionId);
    if (!revision) throw notFoundError();
    const removed = revision.entries.find((item) => item.id === entryId);
    const { revision: next } = workflow.removeEntry(revision, entryId, actor);
    replace(next);
    persist();
    mockAuditStore.record({
      actor,
      action: AUDIT_ACTIONS.PAPER_REMOVED,
      summary: `Revision ${revision.revision}: ${removed?.code ?? "paper"} removed.`,
      entityId: revision.id,
    });
    return {
      data: { revision: clone(next) },
      warnings: workflow.warningsForRevision(next, venueRegister()),
    };
  }

  async function bulkUpdateEntries({ revisionId, entryIds, changes, actor }) {
    await wait();
    const revision = find(revisionId);
    if (!revision) throw notFoundError();
    const { revision: next, updated } = workflow.bulkUpdateEntries(
      revision,
      entryIds,
      changes,
      actor,
    );
    replace(next);
    persist();

    const parts = [];
    if (changes?.venue) parts.push(`to ${changes.venue}`);
    if (changes?.date) parts.push(`on ${changes.date}`);
    if (changes?.startTime) parts.push(`at ${changes.startTime}`);
    mockAuditStore.record({
      actor,
      action: AUDIT_ACTIONS.PAPER_SAVED,
      summary: `Revision ${revision.revision}: ${updated} ${updated === 1 ? "paper" : "papers"} updated${parts.length ? ` ${parts.join(" ")}` : ""}.`,
      entityId: revision.id,
    });

    return {
      data: { revision: clone(next) },
      warnings: workflow.warningsForRevision(next, venueRegister()),
    };
  }

  async function bulkDeleteEntries({ revisionId, entryIds, actor }) {
    await wait();
    const revision = find(revisionId);
    if (!revision) throw notFoundError();
    const { revision: next, removed } = workflow.bulkRemoveEntries(revision, entryIds, actor);
    replace(next);
    persist();
    mockAuditStore.record({
      actor,
      action: AUDIT_ACTIONS.PAPER_REMOVED,
      summary: `Revision ${revision.revision}: ${removed} ${removed === 1 ? "paper" : "papers"} removed.`,
      entityId: revision.id,
    });
    return {
      data: { revision: clone(next) },
      warnings: workflow.warningsForRevision(next, venueRegister()),
    };
  }

  async function submitRevision({ revisionId, actor }) {
    await wait();
    const revision = find(revisionId);
    if (!revision) throw notFoundError();
    const { revision: next } = workflow.submitForApproval(revision, actor);
    replace(next);
    persist();
    mockAuditStore.record({
      actor,
      action: AUDIT_ACTIONS.REVISION_SUBMITTED,
      summary: `Revision ${revision.revision} submitted for approval.`,
      entityId: revision.id,
    });
    return {
      data: { revision: clone(next) },
      warnings: workflow.warningsForRevision(next, venueRegister()),
    };
  }

  async function reopenRevision({ revisionId, actor }) {
    await wait();
    const revision = find(revisionId);
    if (!revision) throw notFoundError();
    const { revision: next } = workflow.reopenRevision(revision, actor);
    replace(next);
    persist();
    mockAuditStore.record({
      actor,
      action: AUDIT_ACTIONS.REVISION_REOPENED,
      summary: `Revision ${revision.revision} reopened for editing.`,
      entityId: revision.id,
    });
    return {
      data: { revision: clone(next) },
      warnings: workflow.warningsForRevision(next, venueRegister()),
    };
  }

  async function approveRevision({ revisionId, actor }) {
    await wait();
    const revision = find(revisionId);
    if (!revision) throw notFoundError();
    const { revision: next } = workflow.approveRevision(revision, actor);

    const current = ensure();
    current.revisions = current.revisions.map((item) => {
      if (item.id === next.id) return next;
      if (item.status === STATUS.PUBLISHED) return workflow.supersedeRevision(item);
      return item;
    });

    persist();
    mockAuditStore.record({
      actor,
      action: AUDIT_ACTIONS.REVISION_APPROVED,
      summary: `Revision ${revision.revision} approved and published.`,
      entityId: revision.id,
    });
    return {
      data: { revision: clone(next) },
      warnings: workflow.warningsForRevision(next, venueRegister()),
    };
  }

  async function rejectRevision({ revisionId, actor, note }) {
    await wait();
    const revision = find(revisionId);
    if (!revision) throw notFoundError();
    const { revision: next } = workflow.rejectRevision(revision, actor, note);
    replace(next);
    persist();
    mockAuditStore.record({
      actor,
      action: AUDIT_ACTIONS.REVISION_REJECTED,
      summary: `Revision ${revision.revision} rejected: ${next.rejectionNote}`,
      entityId: revision.id,
    });
    return {
      data: { revision: clone(next) },
      warnings: workflow.warningsForRevision(next, venueRegister()),
    };
  }

  function reset() {
    state = seedState();
    storage?.remove?.(STORAGE_KEY);
    return clone(state);
  }

  return {
    listRevisions,
    getRevision,
    createRevision,
    saveEntry,
    deleteEntry,
    bulkUpdateEntries,
    bulkDeleteEntries,
    submitRevision,
    reopenRevision,
    approveRevision,
    rejectRevision,
    latestPublished,
    newerThan,
    reset,
  };
}

export const mockRevisionStore = createRevisionStore({ storage: browserStorage, latency: 180 });