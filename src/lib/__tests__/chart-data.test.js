import { describe, expect, it } from "vitest";
import {
  dayLabel,
  examDistribution,
  examPeriodSummary,
  offeringBreakdown,
  shortExamDate,
} from "@/lib/chart-data";

const entries = [
  {
    id: "a",
    code: "CSC 301",
    date: "2027-01-11",
    startTime: "09:00",
    endTime: "11:00",
    venue: "Hall A",
    cohort: 200,
  },
  {
    id: "b",
    code: "MTH 205",
    date: "2027-01-11",
    startTime: "09:00",
    endTime: "11:00",
    venue: "Hall B",
    cohort: 150,
  },
  {
    id: "c",
    code: "PHY 101",
    date: "2027-01-12",
    startTime: "14:00",
    endTime: "16:00",
    venue: "Hall A",
    cohort: 90,
  },
];

describe("chart data", () => {
  it("formats compact axis and day labels", () => {
    expect(shortExamDate("2027-01-11")).toBe("Mon 11 Jan");
    expect(dayLabel("2027-01-11")).toBe("Mon 11");
    expect(shortExamDate("")).toBe("");
  });

  it("builds exams per day with slot segments and cohort load per slot", () => {
    const { days, slots, max, maxCohort } = examDistribution(entries, []);

    expect(days.map((day) => day.total)).toEqual([2, 1]);
    expect(days[0].segments).toHaveLength(1);
    expect(days[0].segments[0]).toMatchObject({ slot: "09:00", count: 2, cohort: 350 });
    expect(max).toBe(2);
    expect(slots.map((slot) => slot.slot)).toEqual(["09:00", "14:00"]);
    expect(slots[0]).toMatchObject({ exams: 2, cohort: 350 });
    expect(maxCohort).toBe(350);
  });

  it("groups offerings by department or level with scheduled vs unscheduled counts", () => {
    const offerings = [
      { code: "CSC 301", department: "Computer Science", level: 300 },
      { code: "CSC 315", department: "Computer Science", level: 300 },
      { code: "MTH 205", department: "Mathematics", level: 200 },
    ];
    const missing = new Set(["CSC 315"]);

    const byDepartment = offeringBreakdown(offerings, missing, "department");
    expect(byDepartment[0]).toMatchObject({
      label: "Computer Science",
      total: 2,
      scheduled: 1,
      unscheduled: 1,
    });
    expect(byDepartment[1]).toMatchObject({ label: "Mathematics", scheduled: 1, unscheduled: 0 });

    const byLevel = offeringBreakdown(offerings, missing, "level");
    expect(byLevel.map((group) => group.label)).toEqual(["Level 300", "Level 200"]);
    expect(byLevel[0]).toMatchObject({ total: 2, scheduled: 1, unscheduled: 1 });
  });

  it("summarises an upcoming examination period from public dates only", () => {
    const rows = entries.map((entry) => ({ date: entry.date }));
    const summary = examPeriodSummary(rows, new Date("2027-01-05T12:00:00Z"));

    expect(summary.state).toBe("upcoming");
    expect(summary.days.map((day) => day.count)).toEqual([2, 1]);
    expect(summary.span).toBe(2);
    expect(summary.daysUntilStart).toBe(6);
    expect(summary.progress).toBe(0);
  });

  it("tracks progress through an active period and completion after it", () => {
    const rows = entries.map((entry) => ({ date: entry.date }));

    const active = examPeriodSummary(rows, new Date("2027-01-11T08:00:00Z"));
    expect(active.state).toBe("active");
    expect(active.dayOfPeriod).toBe(1);
    expect(active.progress).toBe(0.5);

    const ended = examPeriodSummary(rows, new Date("2027-02-01T08:00:00Z"));
    expect(ended.state).toBe("ended");
    expect(ended.progress).toBe(1);
  });

  it("returns null without dated rows", () => {
    expect(examPeriodSummary([], new Date())).toBeNull();
    expect(examPeriodSummary([{ code: "CSC 301" }], new Date())).toBeNull();
  });
});