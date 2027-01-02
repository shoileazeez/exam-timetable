/**
 * Course offerings endpoints. Internal: the Examinations Office and approvers.
 */
import { ApiError, ERROR_KIND } from "./api-errors";
import { USE_MOCK_DATA, apiRequest } from "./api-client";
import { sessionStore } from "./auth-api";
import { mockOfferingStore } from "./mock-offerings";
import { INTERNAL_ROLES } from "./roles";

export {
  LEVELS,
  departmentsOf,
  filterOfferings,
  levelFromCode,
  missingFromRevision,
  sortOfferings,
} from "./offering-rules";

function currentActor() {
  const session = sessionStore.current();
  if (!session?.user) {
    throw new ApiError("Sign in to manage course offerings.", {
      status: 401,
      kind: ERROR_KIND.UNAUTHENTICATED,
    });
  }
  if (!INTERNAL_ROLES.includes(session.user.role)) {
    throw new ApiError("Course offerings are managed by the Examinations Office and approvers.", {
      status: 403,
      kind: ERROR_KIND.FORBIDDEN,
    });
  }
  return { id: session.user.id, name: session.user.name, role: session.user.role };
}

export async function listOfferings() {
  currentActor();
  if (USE_MOCK_DATA) {
    const { data, warnings } = await mockOfferingStore.list();
    return { offerings: data.offerings, warnings };
  }
  const { data, warnings } = await apiRequest("/offerings");
  return { offerings: Array.isArray(data?.offerings) ? data.offerings : [], warnings };
}

export async function saveOffering({ offering }) {
  const actor = currentActor();
  if (USE_MOCK_DATA) {
    const { data, warnings } = await mockOfferingStore.saveOffering({ offering, actor });
    return { offerings: data.offerings, warnings };
  }
  const { data, warnings } = await apiRequest("/offerings", { method: "POST", body: offering });
  return { offerings: Array.isArray(data?.offerings) ? data.offerings : [], warnings };
}