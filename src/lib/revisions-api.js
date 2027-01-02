/**
 * Revision endpoints. Mock mode talks to the local store; live mode uses the
 * shared API client so CSRF, envelopes and 401/403 handling stay in one place.
 */
import { ApiError, ERROR_KIND } from "./api-errors";
import { USE_MOCK_DATA, apiRequest } from "./api-client";
import { sessionStore } from "./auth-api";
import { mockRevisionStore } from "./mock-revisions";

function currentActor() {
  const session = sessionStore.current();
  if (!session?.user) {
    throw new ApiError("Sign in to manage timetable revisions.", {
      status: 401,
      kind: ERROR_KIND.UNAUTHENTICATED,
    });
  }
  return { id: session.user.id, name: session.user.name, role: session.user.role };
}

function toRevision(envelope) {
  return { revision: envelope.data?.revision ?? null, warnings: envelope.warnings ?? [] };
}

function revisionPath(revisionId, suffix = "") {
  return `/revisions/${encodeURIComponent(revisionId)}${suffix}`;
}

export async function listRevisions() {
  currentActor();
  if (USE_MOCK_DATA) {
    const envelope = await mockRevisionStore.listRevisions();
    return { revisions: envelope.data.revisions, warnings: envelope.warnings };
  }
  const { data, warnings } = await apiRequest("/revisions");
  return { revisions: Array.isArray(data?.revisions) ? data.revisions : [], warnings };
}

export async function getRevision(revisionId) {
  currentActor();
  if (USE_MOCK_DATA) {
    return toRevision(await mockRevisionStore.getRevision(revisionId));
  }
  return toRevision(await apiRequest(revisionPath(revisionId)));
}

/**
 * The revision staff are working on: the newest draft, or the newest revision
 * when nothing is in draft. Used for venue utilisation and the missing-course flag.
 */
export async function getWorkingRevision() {
  const { revisions } = await listRevisions();
  const drafts = revisions.filter((item) => item.status === "draft");
  const pool = drafts.length ? drafts : revisions;
  const newest = [...pool].sort((a, b) => b.revision - a.revision)[0];
  if (!newest) return null;
  const { revision } = await getRevision(newest.id);
  return revision;
}

export async function createRevision() {
  const actor = currentActor();
  if (USE_MOCK_DATA) {
    return toRevision(await mockRevisionStore.createRevision({ actor }));
  }
  return toRevision(await apiRequest("/revisions", { method: "POST", body: {} }));
}

export async function saveEntry({ revisionId, entry }) {
  const actor = currentActor();
  if (USE_MOCK_DATA) {
    return toRevision(await mockRevisionStore.saveEntry({ revisionId, entry, actor }));
  }
  return toRevision(
    await apiRequest(revisionPath(revisionId, "/entries"), { method: "POST", body: entry }),
  );
}

export async function deleteEntry({ revisionId, entryId }) {
  const actor = currentActor();
  if (USE_MOCK_DATA) {
    return toRevision(await mockRevisionStore.deleteEntry({ revisionId, entryId, actor }));
  }
  return toRevision(
    await apiRequest(revisionPath(revisionId, `/entries/${encodeURIComponent(entryId)}`), {
      method: "DELETE",
    }),
  );
}

export async function bulkUpdateEntries({ revisionId, entryIds, changes }) {
  const actor = currentActor();
  if (USE_MOCK_DATA) {
    return toRevision(
      await mockRevisionStore.bulkUpdateEntries({ revisionId, entryIds, changes, actor }),
    );
  }
  return toRevision(
    await apiRequest(revisionPath(revisionId, "/entries/bulk"), {
      method: "POST",
      body: { entryIds, changes },
    }),
  );
}

export async function bulkDeleteEntries({ revisionId, entryIds }) {
  const actor = currentActor();
  if (USE_MOCK_DATA) {
    return toRevision(
      await mockRevisionStore.bulkDeleteEntries({ revisionId, entryIds, actor }),
    );
  }
  return toRevision(
    await apiRequest(revisionPath(revisionId, "/entries/bulk-delete"), {
      method: "POST",
      body: { entryIds },
    }),
  );
}

export async function submitRevision({ revisionId }) {
  const actor = currentActor();
  if (USE_MOCK_DATA) {
    return toRevision(await mockRevisionStore.submitRevision({ revisionId, actor }));
  }
  return toRevision(await apiRequest(revisionPath(revisionId, "/submit"), { method: "POST" }));
}

export async function reopenRevision({ revisionId }) {
  const actor = currentActor();
  if (USE_MOCK_DATA) {
    return toRevision(await mockRevisionStore.reopenRevision({ revisionId, actor }));
  }
  return toRevision(await apiRequest(revisionPath(revisionId, "/reopen"), { method: "POST" }));
}

export async function approveRevision({ revisionId }) {
  const actor = currentActor();
  if (USE_MOCK_DATA) {
    return toRevision(await mockRevisionStore.approveRevision({ revisionId, actor }));
  }
  return toRevision(await apiRequest(revisionPath(revisionId, "/approve"), { method: "POST" }));
}

export async function rejectRevision({ revisionId, note }) {
  const actor = currentActor();
  if (USE_MOCK_DATA) {
    return toRevision(await mockRevisionStore.rejectRevision({ revisionId, actor, note }));
  }
  return toRevision(
    await apiRequest(revisionPath(revisionId, "/reject"), { method: "POST", body: { note } }),
  );
}