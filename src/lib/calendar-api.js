/**
 * Academic calendar endpoints. Reading is public; saving requires a session and
 * an editor role (enforced by the mock store and the real API alike).
 */
import { ApiError, ERROR_KIND } from "./api-errors";
import { USE_MOCK_DATA, apiRequest } from "./api-client";
import { sessionStore } from "./auth-api";
import { mockCalendarStore } from "./mock-calendar";

export {
  MILESTONE_CATEGORIES,
  MILESTONE_STATUS,
  MILESTONE_STATUS_LABELS,
  categoryLabel,
  milestoneStatus,
  sortMilestones,
  todayIso,
  validateMilestone,
} from "./calendar-rules";

function currentActor() {
  const session = sessionStore.current();
  if (!session?.user) {
    throw new ApiError("Sign in to change the academic calendar.", {
      status: 401,
      kind: ERROR_KIND.UNAUTHENTICATED,
    });
  }
  return { id: session.user.id, name: session.user.name, role: session.user.role };
}

export async function listMilestones() {
  if (USE_MOCK_DATA) {
    const { data, warnings } = await mockCalendarStore.list();
    return { milestones: data.milestones, warnings };
  }
  const { data, warnings } = await apiRequest("/academic-calendar");
  return { milestones: Array.isArray(data?.milestones) ? data.milestones : [], warnings };
}

export async function saveMilestone({ milestone }) {
  const actor = currentActor();
  if (USE_MOCK_DATA) {
    const { data, warnings } = await mockCalendarStore.saveMilestone({ milestone, actor });
    return { milestones: data.milestones, warnings };
  }
  const { data, warnings } = await apiRequest("/academic-calendar", {
    method: "POST",
    body: milestone,
  });
  return { milestones: Array.isArray(data?.milestones) ? data.milestones : [], warnings };
}