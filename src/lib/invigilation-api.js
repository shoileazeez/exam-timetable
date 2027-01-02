/**
 * Invigilation duty endpoints. Invigilators and the Examinations Office can
 * read the duty register; only the Examinations Office can assign or update
 * invigilators. Mock mode talks to the local store; live mode uses the shared
 * API client so CSRF, envelopes and 401/403 handling stay in one place.
 */
import { ApiError, ERROR_KIND } from "./api-errors";
import { USE_MOCK_DATA, apiRequest } from "./api-client";
import { sessionStore } from "./auth-api";
import { mockInvigilationStore } from "./mock-invigilation";
import { INVIGILATION_VIEWER_ROLES } from "./roles";

export {
  DUTY_STATUS,
  DUTY_STATUS_OPTIONS,
  INVIGILATOR_ROLES,
  DEFAULT_INVIGILATOR_ROLE,
  clashIdsFor,
  clashesForAssignment,
  filterDuties,
  findInvigilatorClashes,
  invigilatorRoleLabel,
  sortDuties,
  statusLabel,
  validateDuty,
} from "./invigilation-rules";

function currentActor() {
  const session = sessionStore.current();
  if (!session?.user) {
    throw new ApiError("Sign in to view invigilation duties.", {
      status: 401,
      kind: ERROR_KIND.UNAUTHENTICATED,
    });
  }
  if (!INVIGILATION_VIEWER_ROLES.includes(session.user.role)) {
    throw new ApiError("Invigilation duties are for invigilators and the Examinations Office.", {
      status: 403,
      kind: ERROR_KIND.FORBIDDEN,
    });
  }
  return { id: session.user.id, name: session.user.name, role: session.user.role };
}

export async function listDuties() {
  currentActor();
  if (USE_MOCK_DATA) {
    const { data, warnings } = await mockInvigilationStore.listDuties();
    return { duties: data.duties, warnings };
  }
  const { data, warnings } = await apiRequest("/invigilation/duties");
  return { duties: Array.isArray(data?.duties) ? data.duties : [], warnings };
}

export async function listInvigilators() {
  currentActor();
  if (USE_MOCK_DATA) {
    const { data, warnings } = await mockInvigilationStore.listInvigilators();
    return { invigilators: data.invigilators, warnings };
  }
  const { data, warnings } = await apiRequest("/invigilation/invigilators");
  return { invigilators: Array.isArray(data?.invigilators) ? data.invigilators : [], warnings };
}

export async function updateDuty({ id, invigilator, role, status }) {
  const actor = currentActor();
  if (USE_MOCK_DATA) {
    const { data, warnings } = await mockInvigilationStore.updateDuty({
      id,
      invigilator,
      role,
      status,
      actor,
    });
    return { duties: data.duties, warnings };
  }
  const { data, warnings } = await apiRequest(
    `/invigilation/duties/${encodeURIComponent(id)}`,
    { method: "POST", body: { invigilator, role, status } },
  );
  return { duties: Array.isArray(data?.duties) ? data.duties : [], warnings };
}