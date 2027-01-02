/**
 * Mock venue register. Capacities are set against the seeded cohorts so the
 * utilisation bars show a realistic spread: one hall is over capacity, a few
 * are near it, the rest sit comfortably below.
 */
import { ApiError, ERROR_KIND } from "./api-errors";
import { browserStorage } from "./browser-storage";
import { AUDIT_ACTIONS } from "./audit-rules";
import { mockAuditStore } from "./mock-audit";
import { INTERNAL_ROLES } from "./roles";
import {
  normaliseVenueName,
  normalizeVenue,
  validateVenue,
} from "./venue-rules";

const STORAGE_KEY = "ettms.venues.v1";

function clone(value) {
  return value == null ? null : JSON.parse(JSON.stringify(value));
}

function seedVenues() {
  return [
    {
      id: "v-hall-a",
      name: "Main Auditorium, Hall A",
      building: "Main Auditorium",
      capacity: 520,
      accessibility: "step_free",
      availabilityStatus: "available",
    },
    {
      id: "v-hall-b",
      name: "Hall B",
      building: "Examination Halls Block",
      capacity: 280,
      accessibility: "step_free",
      availabilityStatus: "available",
    },
    {
      id: "v-hall-c",
      name: "Hall C",
      building: "Examination Halls Block",
      capacity: 210,
      accessibility: "limited",
      availabilityStatus: "available",
    },
    {
      id: "v-hall-d",
      name: "Hall D",
      building: "Examination Halls Block",
      capacity: 200,
      accessibility: "limited",
      availabilityStatus: "available",
    },
    {
      id: "v-lt1",
      name: "Lecture Theatre 1",
      building: "Science Complex",
      capacity: 190,
      accessibility: "limited",
      availabilityStatus: "available",
    },
    {
      id: "v-lt2",
      name: "Lecture Theatre 2",
      building: "Science Complex",
      capacity: 220,
      accessibility: "step_free",
      availabilityStatus: "available",
    },
    {
      id: "v-lt3",
      name: "Lecture Theatre 3",
      building: "Science Complex",
      capacity: 160,
      accessibility: "step_free",
      availabilityStatus: "available",
    },
    {
      id: "v-ew1",
      name: "Engineering Workshop 1",
      building: "Engineering Block",
      capacity: 140,
      accessibility: "limited",
      availabilityStatus: "available",
    },
    {
      id: "v-ew2",
      name: "Engineering Workshop 2",
      building: "Engineering Block",
      capacity: 180,
      accessibility: "limited",
      availabilityStatus: "maintenance",
    },
    {
      id: "v-lc2",
      name: "Laboratory Complex 2",
      building: "Science Complex",
      capacity: 160,
      accessibility: "step_free",
      availabilityStatus: "available",
    },
    {
      id: "v-moot",
      name: "Moot Court",
      building: "Law Faculty",
      capacity: 120,
      accessibility: "step_free",
      availabilityStatus: "available",
    },
  ];
}

export function createVenueStore({ storage = null, latency = 0 } = {}) {
  let state = null;

  const wait = () =>
    latency > 0 ? new Promise((resolve) => setTimeout(resolve, latency)) : Promise.resolve();

  function ensure() {
    if (state) return state;
    const raw = storage?.get?.(STORAGE_KEY);
    if (raw) {
      try {
        const parsed = JSON.parse(raw);
        if (parsed && Array.isArray(parsed.venues)) {
          state = parsed;
          return state;
        }
      } catch {
        state = null;
      }
    }
    state = { venues: seedVenues() };
    return state;
  }

  function persist() {
    if (state) storage?.set?.(STORAGE_KEY, JSON.stringify(state));
  }

  async function list() {
    await wait();
    return { data: { venues: clone(ensure().venues) }, warnings: [] };
  }

  /** Synchronous read for the revision workflow's capacity warnings. */
  function all() {
    return clone(ensure().venues);
  }

  async function saveVenue({ venue, actor }) {
    await wait();
    if (!INTERNAL_ROLES.includes(actor?.role)) {
      throw new ApiError("Only the Examinations Office and approvers can change venues.", {
        status: 403,
        kind: ERROR_KIND.FORBIDDEN,
      });
    }

    const fields = validateVenue(venue);
    if (Object.keys(fields).length) {
      throw new ApiError("Some venue details are not valid.", {
        status: 422,
        kind: ERROR_KIND.VALIDATION,
        fields,
      });
    }

    const current = ensure();
    const next = normalizeVenue(venue);
    const duplicate = current.venues.some(
      (item) => item.id !== next.id && normaliseVenueName(item.name) === normaliseVenueName(next.name),
    );
    if (duplicate) {
      throw new ApiError("A venue with that name already exists.", {
        status: 409,
        kind: ERROR_KIND.CONFLICT,
        fields: { name: "Another venue already uses this name." },
      });
    }

    const exists = current.venues.some((item) => item.id === next.id);
    current.venues = exists
      ? current.venues.map((item) => (item.id === next.id ? next : item))
      : [...current.venues, next];
    persist();

    mockAuditStore.record({
      actor,
      action: AUDIT_ACTIONS.VENUE_SAVED,
      summary: `${next.name} saved with ${next.capacity} seats.`,
      entityId: next.id,
    });

    return { data: { venues: clone(current.venues) }, warnings: [] };
  }

  function reset() {
    state = { venues: seedVenues() };
    storage?.remove?.(STORAGE_KEY);
    return clone(state);
  }

  return { list, all, saveVenue, reset };
}

export const mockVenueStore = createVenueStore({ storage: browserStorage, latency: 160 });