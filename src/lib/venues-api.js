/**
 * Venue register endpoints. Internal: the Examinations Office and approvers.
 */
import { ApiError, ERROR_KIND } from "./api-errors";
import { USE_MOCK_DATA, apiRequest } from "./api-client";
import { sessionStore } from "./auth-api";
import { mockVenueStore } from "./mock-venues";
import { INTERNAL_ROLES } from "./roles";

export {
  ACCESSIBILITY_OPTIONS,
  AVAILABILITY_STATUS,
  NEAR_CAPACITY_THRESHOLD,
  UTILISATION,
  UTILISATION_LABELS,
  accessibilityLabel,
  availabilityLabel,
  findCapacityWarnings,
  utilisationFor,
  utilisationStatus,
  venueUtilisation,
} from "./venue-rules";

function currentActor() {
  const session = sessionStore.current();
  if (!session?.user) {
    throw new ApiError("Sign in to manage venues.", {
      status: 401,
      kind: ERROR_KIND.UNAUTHENTICATED,
    });
  }
  if (!INTERNAL_ROLES.includes(session.user.role)) {
    throw new ApiError("Venues are managed by the Examinations Office and approvers.", {
      status: 403,
      kind: ERROR_KIND.FORBIDDEN,
    });
  }
  return { id: session.user.id, name: session.user.name, role: session.user.role };
}

export async function listVenues() {
  currentActor();
  if (USE_MOCK_DATA) {
    const { data, warnings } = await mockVenueStore.list();
    return { venues: data.venues, warnings };
  }
  const { data, warnings } = await apiRequest("/venues");
  return { venues: Array.isArray(data?.venues) ? data.venues : [], warnings };
}

export async function saveVenue({ venue }) {
  const actor = currentActor();
  if (USE_MOCK_DATA) {
    const { data, warnings } = await mockVenueStore.saveVenue({ venue, actor });
    return { venues: data.venues, warnings };
  }
  const { data, warnings } = await apiRequest("/venues", { method: "POST", body: venue });
  return { venues: Array.isArray(data?.venues) ? data.venues : [], warnings };
}