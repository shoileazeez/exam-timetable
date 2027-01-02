import { describe, expect, it } from "vitest";
import {
  PUBLIC_FIELDS,
  countDistinctDates,
  filterByCourseCode,
  formatDuration,
  formatExamDate,
  isEmptyTimetable,
  sortByDate,
  toPublicRows,
} from "@/lib/timetable";

const rows = [
  { code: "CSC 315", title: "Database Systems", date: "2027-01-12", time: "14:00 - 16:30", duration: "150 mins", venue: "Hall A" },
  { code: "CSC 301", title: "Algorithms", date: "2027-01-11", time: "09:00 - 11:00", duration: "120 mins", venue: "Hall B" },
  { code: "MTH 205", title: "Linear Algebra II", date: "2027-01-11", time: "09:00 - 11:00", duration: "120 mins", venue: "Hall C" },
  { code: "ENG 411", title: "Control Systems", date: "2027-01-14", time: "09:00 - 12:00", duration: "180 mins", venue: "Workshop 2" },
];

describe("filterByCourseCode", () => {
  it("matches a partial code case-insensitively", () => {
    expect(filterByCourseCode(rows, "csc").map((row) => row.code)).toEqual(["CSC 315", "CSC 301"]);
  });

  it("ignores spaces in the query and the code", () => {
    expect(filterByCourseCode(rows, "csc301").map((row) => row.code)).toEqual(["CSC 301"]);
  });

  it("returns every row for an empty query", () => {
    expect(filterByCourseCode(rows, "   ")).toHaveLength(4);
  });

  it("does not match on the course title", () => {
    expect(filterByCourseCode(rows, "Database")).toHaveLength(0);
  });
});

describe("sortByDate", () => {
  it("sorts ascending by date then time", () => {
    expect(sortByDate(rows, "asc").map((row) => row.code)).toEqual([
      "CSC 301",
      "MTH 205",
      "CSC 315",
      "ENG 411",
    ]);
  });

  it("sorts descending by date", () => {
    expect(sortByDate(rows, "desc").map((row) => row.code)).toEqual([
      "ENG 411",
      "CSC 315",
      "MTH 205",
      "CSC 301",
    ]);
  });

  it("does not mutate the input array", () => {
    const original = [...rows];
    sortByDate(rows, "desc");
    expect(rows).toEqual(original);
  });
});

describe("toPublicRows", () => {
  const records = [
    {
      id: "1",
      code: "CSC 301",
      title: "Algorithms",
      date: "2027-01-11",
      startTime: "09:00",
      endTime: "11:00",
      durationMins: 120,
      venue: "Hall A",
      status: "published",
      invigilator: "Dr A. Okonkwo",
      cohort: 214,
      notes: "Seating plan held internally",
    },
    { id: "2", code: "CSC 350", title: "Software Engineering", date: "2027-01-20", startTime: "09:00", endTime: "11:00", durationMins: 120, venue: "Hall B", status: "draft" },
    { id: "3", code: "MTH 210", title: "Discrete Mathematics", date: "2027-01-20", startTime: "14:00", endTime: "16:00", durationMins: 120, venue: "Hall D", status: "rejected" },
    { id: "4", code: "ENG 412", title: "Power Electronics", date: "2027-01-21", startTime: "09:00", endTime: "11:30", durationMins: 150, venue: "Workshop 2", status: "pending_approval" },
  ];

  it("keeps published records only", () => {
    expect(toPublicRows(records).map((row) => row.code)).toEqual(["CSC 301"]);
  });

  it("exposes exactly the six public fields", () => {
    const [row] = toPublicRows(records);
    expect(Object.keys(row).sort()).toEqual([...PUBLIC_FIELDS].sort());
  });

  it("never carries internal fields through", () => {
    const [row] = toPublicRows(records);
    expect(row.invigilator).toBeUndefined();
    expect(row.notes).toBeUndefined();
    expect(row.cohort).toBeUndefined();
    expect(row.status).toBeUndefined();
  });

  it("formats the time range and duration", () => {
    const [row] = toPublicRows(records);
    expect(row.time).toBe("09:00 - 11:00");
    expect(row.duration).toBe("120 mins");
  });
});

describe("formatting helpers", () => {
  it("formats an ISO date without a timezone shift", () => {
    expect(formatExamDate("2027-01-11")).toBe("Mon 11 Jan 2027");
  });

  it("formats a duration in minutes", () => {
    expect(formatDuration(150)).toBe("150 mins");
    expect(formatDuration(0)).toBe("");
  });

  it("detects an empty timetable", () => {
    expect(isEmptyTimetable([])).toBe(true);
    expect(isEmptyTimetable(rows)).toBe(false);
  });

  it("counts distinct examination days", () => {
    expect(countDistinctDates(rows)).toBe(3);
  });
});