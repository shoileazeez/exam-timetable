/**
 * Academic calendar rules. Pure: the mock store, the page and the tests all
 * use the same status and validation logic.
 */
export const MILESTONE_CATEGORIES = [
  { id: "semester", label: "Semester" },
  { id: "deadline", label: "Deadline" },
  { id: "examination", label: "Examination period" },
  { id: "publication", label: "Publication" },
];

const CATEGORY_IDS = MILESTONE_CATEGORIES.map((category) => category.id);

export const MILESTONE_STATUS = {
  COMPLETED: "completed",
  ACTIVE: "active",
  UPCOMING: "upcoming",
};

export const MILESTONE_STATUS_LABELS = {
  completed: "Completed",
  active: "Active",
  upcoming: "Upcoming",
};

const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

export function categoryLabel(id) {
  return MILESTONE_CATEGORIES.find((category) => category.id === id)?.label ?? id;
}

/** Today as YYYY-MM-DD in UTC, so status never depends on the browser time zone. */
export function todayIso(now = new Date()) {
  return now.toISOString().slice(0, 10);
}

export function isValidDate(value) {
  const text = String(value ?? "").trim();
  if (!DATE_PATTERN.test(text)) return false;
  const date = new Date(`${text}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === text;
}

/** A milestone is active from its start date to its end date, inclusive. */
export function milestoneStatus(milestone, today = todayIso()) {
  const day = String(today ?? "").slice(0, 10);
  const start = String(milestone?.date ?? "").slice(0, 10);
  const end = milestone?.endDate ? String(milestone.endDate).slice(0, 10) : start;
  if (!start || !day) return MILESTONE_STATUS.UPCOMING;
  if (day < start) return MILESTONE_STATUS.UPCOMING;
  if (day > end) return MILESTONE_STATUS.COMPLETED;
  return MILESTONE_STATUS.ACTIVE;
}

export function validateMilestone(input = {}) {
  const fields = {};
  const title = String(input.title ?? "").trim();
  const date = String(input.date ?? "").trim();
  const endDate = String(input.endDate ?? "").trim();
  const category = String(input.category ?? "").trim();
  const description = String(input.description ?? "").trim();

  if (title.length < 3) fields.title = "Enter a milestone title.";
  if (!date) fields.date = "Choose a date.";
  else if (!isValidDate(date)) fields.date = "Choose a valid date.";

  if (endDate) {
    if (!isValidDate(endDate)) fields.endDate = "Choose a valid end date.";
    else if (isValidDate(date) && endDate < date) {
      fields.endDate = "The end date must be on or after the start date.";
    }
  }

  if (!CATEGORY_IDS.includes(category)) fields.category = "Choose a milestone type.";
  if (description.length > 240) fields.description = "Keep the note under 240 characters.";

  return fields;
}

export function normalizeMilestone(input = {}) {
  return {
    id: input.id || `m${Date.now().toString(36)}${Math.random().toString(36).slice(2, 5)}`,
    title: String(input.title ?? "").trim(),
    date: String(input.date ?? "").trim(),
    endDate: String(input.endDate ?? "").trim() || null,
    category: String(input.category ?? "").trim(),
    description: String(input.description ?? "").trim(),
  };
}

export function sortMilestones(milestones = []) {
  return [...milestones].sort((a, b) => {
    const byDate = String(a.date ?? "").localeCompare(String(b.date ?? ""));
    if (byDate !== 0) return byDate;
    return String(a.title ?? "").localeCompare(String(b.title ?? ""));
  });
}