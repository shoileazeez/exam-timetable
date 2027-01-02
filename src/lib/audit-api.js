/**
 * Audit trail endpoint. Read-only and limited to heads of department and the
 * dean (the approvers). Mock mode reads the log the other mock stores write to.
 */
import { ApiError, ERROR_KIND } from "./api-errors";
import { USE_MOCK_DATA, apiRequest } from "./api-client";
import { sessionStore } from "./auth-api";
import { mockAuditStore } from "./mock-audit";
import { AUDIT_VIEWER_ROLES } from "./roles";

export {
  ACTION_LABELS,
  AUDIT_ACTIONS,
  AUDIT_ACTION_OPTIONS,
  actionLabel,
  auditActors,
  filterAuditEntries,
} from "./audit-rules";

function requireAuditor() {
  const session = sessionStore.current();
  if (!session?.user) {
    throw new ApiError("Sign in to view the audit trail.", {
      status: 401,
      kind: ERROR_KIND.UNAUTHENTICATED,
    });
  }
  if (!AUDIT_VIEWER_ROLES.includes(session.user.role)) {
    throw new ApiError("The audit trail is limited to heads of department and the dean.", {
      status: 403,
      kind: ERROR_KIND.FORBIDDEN,
    });
  }
  return session.user;
}

export async function listAuditEntries(filters = {}) {
  requireAuditor();

  if (USE_MOCK_DATA) {
    const { data, warnings } = await mockAuditStore.list(filters);
    return { entries: data.entries, warnings };
  }

  const params = new URLSearchParams();
  Object.entries(filters).forEach(([key, value]) => {
    if (value) params.set(key, String(value));
  });
  const query = params.toString();
  const { data, warnings } = await apiRequest(`/audit-trail${query ? `?${query}` : ""}`);
  return { entries: Array.isArray(data?.entries) ? data.entries : [], warnings };
}