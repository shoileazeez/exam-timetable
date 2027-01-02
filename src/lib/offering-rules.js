/**
 * Course offering rules. Pure: shared by the mock store, the page and tests.
 */
export const LEVELS = [100, 200, 300, 400];

const CODE_PATTERN = /^[A-Z]{2,4}\s?\d{3}[A-Z]?$/;

/** "csc301" becomes "CSC 301" so codes match the timetable entries. */
export function normalizeCode(code) {
  const text = String(code ?? "")
    .trim()
    .toUpperCase()
    .replace(/\s+/g, " ");
  const match = /^([A-Z]{2,4})\s?(\d{3}[A-Z]?)$/.exec(text);
  return match ? `${match[1]} ${match[2]}` : text;
}

export function levelFromCode(code) {
  const match = /\d{3}/.exec(String(code ?? ""));
  if (!match) return 100;
  return Math.floor(Number(match[0]) / 100) * 100;
}

export function validateOffering(input = {}) {
  const fields = {};
  const code = normalizeCode(input.code);
  const title = String(input.title ?? "").trim();
  const department = String(input.department ?? "").trim();
  const level = Number(input.level);
  const cohortSize = Number(input.cohortSize);
  const examDurationMins = Number(input.examDurationMins);
  const defaultInvigilator = String(input.defaultInvigilator ?? "").trim();

  if (!code) fields.code = "Enter the course code, for example CSC 301.";
  else if (!CODE_PATTERN.test(code)) fields.code = "Use a course code such as CSC 301.";

  if (title.length < 3) fields.title = "Enter the course title.";
  if (department.length < 2) fields.department = "Enter the department.";
  if (!LEVELS.includes(level)) fields.level = "Choose a level.";

  if (!Number.isInteger(cohortSize) || cohortSize < 1 || cohortSize > 5000) {
    fields.cohortSize = "Enter the cohort size as a whole number between 1 and 5000.";
  }
  if (!Number.isInteger(examDurationMins) || examDurationMins < 30 || examDurationMins > 360) {
    fields.examDurationMins = "Enter a duration between 30 and 360 minutes.";
  }
  if (defaultInvigilator.length < 2) {
    fields.defaultInvigilator = "Enter the default invigilator.";
  }

  return fields;
}

export function normalizeOffering(input = {}) {
  const code = normalizeCode(input.code);
  return {
    id: input.id || `off-${code.replace(/\s+/g, "-").toLowerCase()}`,
    code,
    title: String(input.title ?? "").trim(),
    department: String(input.department ?? "").trim(),
    level: Number(input.level) || levelFromCode(code),
    cohortSize: Number(input.cohortSize) || 0,
    examDurationMins: Number(input.examDurationMins) || 0,
    defaultInvigilator: String(input.defaultInvigilator ?? "").trim(),
  };
}

export function sortOfferings(offerings = []) {
  return [...offerings].sort((a, b) => String(a.code ?? "").localeCompare(String(b.code ?? "")));
}

export function filterOfferings(offerings = [], { query = "", department = "", level = "" } = {}) {
  const needle = String(query ?? "").trim().toLowerCase();
  return offerings.filter((offering) => {
    if (needle && !`${offering.code} ${offering.title}`.toLowerCase().includes(needle)) return false;
    if (department && offering.department !== department) return false;
    if (level && Number(offering.level) !== Number(level)) return false;
    return true;
  });
}

export function departmentsOf(offerings = []) {
  const names = new Set(offerings.map((offering) => offering.department).filter(Boolean));
  return [...names].sort((a, b) => a.localeCompare(b));
}

/** Courses on the master list that have no paper in the given revision. */
export function missingFromRevision(offerings = [], revision) {
  const codes = new Set(
    (revision?.entries ?? []).map((entry) => String(entry.code ?? "").trim().toUpperCase()),
  );
  return offerings.filter((offering) => !codes.has(String(offering.code ?? "").trim().toUpperCase()));
}