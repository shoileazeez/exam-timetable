/**
 * Venue rules: validation, utilisation and over-capacity warnings.
 * Pure module shared by the venue store, the revision workflow and the tests.
 */
export const ACCESSIBILITY_OPTIONS = [
  { id: "step_free", label: "Step-free access" },
  { id: "limited", label: "Limited access" },
  { id: "none", label: "No step-free access" },
];

export const AVAILABILITY_STATUS = [
  { id: "available", label: "Available" },
  { id: "maintenance", label: "Under maintenance" },
  { id: "closed", label: "Closed" },
];

const ACCESSIBILITY_IDS = ACCESSIBILITY_OPTIONS.map((option) => option.id);
const AVAILABILITY_IDS = AVAILABILITY_STATUS.map((option) => option.id);

export const UTILISATION = {
  OK: "ok",
  NEAR: "near",
  OVER: "over",
};

export const UTILISATION_LABELS = {
  ok: "Within capacity",
  near: "Near capacity",
  over: "Over capacity",
};

/** At or above this share of capacity a venue counts as near capacity. */
export const NEAR_CAPACITY_THRESHOLD = 0.85;

export function accessibilityLabel(id) {
  return ACCESSIBILITY_OPTIONS.find((option) => option.id === id)?.label ?? "Not recorded";
}

export function availabilityLabel(id) {
  return AVAILABILITY_STATUS.find((option) => option.id === id)?.label ?? "Unknown";
}

export function normaliseVenueName(name) {
  return String(name ?? "").trim().toLowerCase();
}

export function findVenue(venues = [], name) {
  const key = normaliseVenueName(name);
  if (!key) return null;
  return venues.find((venue) => normaliseVenueName(venue.name) === key) ?? null;
}

export function utilisationStatus(ratio) {
  if (!Number.isFinite(ratio) || ratio <= 0) return UTILISATION.OK;
  if (ratio > 1) return UTILISATION.OVER;
  if (ratio >= NEAR_CAPACITY_THRESHOLD) return UTILISATION.NEAR;
  return UTILISATION.OK;
}

/** One scheduled paper against one venue. Null when either number is missing. */
export function utilisationFor(entry, venue) {
  const capacity = Number(venue?.capacity) || 0;
  const cohort = Number(entry?.cohort) || 0;
  if (!capacity || !cohort) return null;
  const ratio = cohort / capacity;
  return {
    capacity,
    cohort,
    ratio,
    spare: capacity - cohort,
    status: utilisationStatus(ratio),
  };
}

/** Papers whose cohort is larger than the hall they are scheduled in. Warnings only. */
export function findCapacityWarnings(entries = [], venues = []) {
  const warnings = [];
  entries.forEach((entry) => {
    const venue = findVenue(venues, entry.venue);
    if (!venue) return;
    const use = utilisationFor(entry, venue);
    if (!use || use.status !== UTILISATION.OVER) return;
    warnings.push({
      code: "venue_over_capacity",
      severity: "warning",
      codes: [entry.code],
      message: `${entry.code} has a cohort of ${use.cohort} in ${venue.name}, which seats ${use.capacity}.`,
    });
  });
  return warnings;
}

/** Peak load per venue across the papers of one revision. */
export function venueUtilisation(venues = [], entries = []) {
  return venues.map((venue) => {
    const key = normaliseVenueName(venue.name);
    const sessions = entries.filter((entry) => normaliseVenueName(entry.venue) === key);
    const peak = sessions.reduce((max, entry) => Math.max(max, Number(entry.cohort) || 0), 0);
    const capacity = Number(venue.capacity) || 0;
    const ratio = capacity ? peak / capacity : 0;
    return {
      venue,
      sessions: sessions.length,
      peak,
      capacity,
      ratio,
      status: utilisationStatus(ratio),
    };
  });
}

export function validateVenue(input = {}) {
  const fields = {};
  const name = String(input.name ?? "").trim();
  const building = String(input.building ?? "").trim();
  const capacity = Number(input.capacity);
  const accessibility = String(input.accessibility ?? "").trim();
  const availabilityStatus = String(input.availabilityStatus ?? "").trim();

  if (name.length < 3) fields.name = "Enter the venue name.";
  if (building.length < 2) fields.building = "Enter the building.";
  if (!Number.isInteger(capacity) || capacity < 1 || capacity > 2000) {
    fields.capacity = "Enter the seating capacity as a whole number between 1 and 2000.";
  }
  if (!ACCESSIBILITY_IDS.includes(accessibility)) {
    fields.accessibility = "Choose the access level.";
  }
  if (!AVAILABILITY_IDS.includes(availabilityStatus)) {
    fields.availabilityStatus = "Choose the availability.";
  }

  return fields;
}

export function normalizeVenue(input = {}) {
  return {
    id: input.id || `v${Date.now().toString(36)}${Math.random().toString(36).slice(2, 5)}`,
    name: String(input.name ?? "").trim(),
    building: String(input.building ?? "").trim(),
    capacity: Number(input.capacity) || 0,
    accessibility: String(input.accessibility ?? "").trim(),
    availabilityStatus: String(input.availabilityStatus ?? "").trim(),
  };
}