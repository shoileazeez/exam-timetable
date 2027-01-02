import { beforeEach, describe, expect, it } from "vitest";
import { sessionStore } from "@/lib/auth-api";
import { createMemoryStorage } from "@/lib/browser-storage";
import {
  buildPaletteItems,
  filterPaletteItems,
  groupPaletteItems,
} from "@/lib/command-palette";
import {
  CELL_STATE,
  buildHeatmap,
  filterEntriesBySlot,
  hasClashOrOverCapacity,
  hasEntryInSlot,
  parseSlotKey,
  slotKey,
} from "@/lib/heatmap";
import { mockAuditStore } from "@/lib/mock-audit";
import { createRevisionStore, mockRevisionStore } from "@/lib/mock-revisions";
import {
  MY_EXAMS_STORAGE_KEY,
  buildIcs,
  countdownLabel,
  createMyExamsStore,
  daysUntil,
  eventWindow,
  examKey,
  nextExam,
  pinnedRows,
  upcomingExams,
} from "@/lib/my-exams";
import { DROP_STATE, canReschedule, evaluateDrop, shiftEntryToSlot } from "@/lib/reschedule-rules";
import { bulkRemoveEntries, bulkUpdateEntries, revisionDiff } from "@/lib/revision-workflow";

const officer = { id: "u-officer", name: "Ifeoma Balogun", role: "officer" };
const dean = { id: "u-dean", name: "Prof. Lorna Mensah", role: "dean" };
const student = { id: "u-student", name: "Amara Nwankwo", role: "student" };

function capture(fn) {
  try {
    fn();
  } catch (error) {
    return error;
  }
  return null;
}

describe("exam-load heatmap", () => {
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
      cohort: 200,
    },
    {
      id: "c",
      code: "PHY 101",
      date: "2027-01-12",
      startTime: "14:00",
      endTime: "16:00",
      venue: "Hall D",
      cohort: 250,
    },
    {
      id: "d",
      code: "CHM 201",
      date: "2027-01-13",
      startTime: "14:00",
      endTime: "16:00",
      venue: "Hall C",
      cohort: 40,
    },
  ];
  const venues = [{ id: "v-d", name: "Hall D", capacity: 200 }];

  it("builds a days × slots matrix with counts and cohort load", () => {
    const heatmap = buildHeatmap(entries, venues);

    expect(heatmap.days).toEqual(["2027-01-11", "2027-01-12", "2027-01-13"]);
    expect(heatmap.slots).toEqual(["09:00", "14:00"]);
    expect(heatmap.rows).toHaveLength(3);

    const heavy = heatmap.rows[0].cells.find((cell) => cell.slot === "09:00");
    expect(heavy).toMatchObject({ count: 2, cohort: 400, state: CELL_STATE.HEAVY });

    const over = heatmap.rows[1].cells.find((cell) => cell.slot === "14:00");
    expect(over.state).toBe(CELL_STATE.CLASH);
    expect(over.capacity[0].code).toBe("venue_over_capacity");

    const normal = heatmap.rows[2].cells.find((cell) => cell.slot === "14:00");
    expect(normal).toMatchObject({ count: 1, cohort: 40, state: CELL_STATE.NORMAL });

    const empty = heatmap.rows[0].cells.find((cell) => cell.slot === "14:00");
    expect(empty.count).toBe(0);
  });

  it("flags a cell red when two papers clash in the same venue", () => {
    const clashEntries = [
      { ...entries[0], id: "x1", code: "CSC 301", venue: "Hall A" },
      { ...entries[1], id: "x2", code: "MTH 205", venue: "Hall A" },
    ];
    const heatmap = buildHeatmap(clashEntries, []);
    const cell = heatmap.rows[0].cells[0];

    expect(cell.state).toBe(CELL_STATE.CLASH);
    expect(cell.clashes).toHaveLength(1);
    expect(cell.messages[0]).toContain("Hall A");
  });

  it("filters entries to the selected day and time slot", () => {
    expect(filterEntriesBySlot(entries, { date: "2027-01-11", slot: "09:00" })).toHaveLength(2);
    expect(filterEntriesBySlot(entries, null)).toHaveLength(4);
    expect(hasEntryInSlot(entries, { date: "2027-01-11", slot: "14:00" })).toBe(false);
    expect(hasEntryInSlot(entries, { date: "2027-01-12", slot: "14:00" })).toBe(true);
  });

  it("round-trips a slot key", () => {
    expect(parseSlotKey(slotKey("2027-01-11", "09:00"))).toEqual({
      date: "2027-01-11",
      slot: "09:00",
    });
    expect(parseSlotKey("nonsense")).toBeNull();
  });

  it("detects revisions with a clash or an over-capacity paper", () => {
    expect(hasClashOrOverCapacity(entries, venues)).toBe(true);
    expect(
      hasClashOrOverCapacity(
        entries.filter((entry) => entry.code !== "PHY 101"),
        venues,
      ),
    ).toBe(false);
  });
});

describe("My Exam Schedule builder", () => {
  const rows = [
    {
      code: "CSC 301",
      title: "Algorithms and Complexity",
      date: "2027-01-11",
      time: "09:00 - 11:00",
      duration: "120 mins",
      venue: "Main Auditorium, Hall A",
    },
    {
      code: "MTH 205",
      title: "Linear Algebra II",
      date: "2027-01-12",
      time: "14:00 - 16:30",
      duration: "150 mins",
      venue: "Hall B",
    },
  ];

  it("pins exams in localStorage using public fields only", () => {
    const storage = createMemoryStorage();
    const store = createMyExamsStore({ storage });
    const first = examKey(rows[0]);
    const second = examKey({ ...rows[1], code: "mth 205" });

    expect(store.list()).toEqual([]);
    expect(store.toggle(first)).toEqual([first]);
    expect(store.toggle(second)).toEqual([first, second]);
    expect(JSON.parse(storage.get(MY_EXAMS_STORAGE_KEY))).toEqual([first, second]);
    expect(first).toBe("CSC 301|2027-01-11|09:00 - 11:00");
    expect(store.has(second)).toBe(true);

    expect(store.toggle(first)).toEqual([second]);
    expect(store.remove(second)).toEqual([]);
    expect(store.clear()).toEqual([]);
  });

  it("ignores corrupted stored values", () => {
    const storage = createMemoryStorage();
    storage.set(MY_EXAMS_STORAGE_KEY, "{not json");
    expect(createMyExamsStore({ storage }).list()).toEqual([]);
    storage.set(MY_EXAMS_STORAGE_KEY, JSON.stringify({ a: 1 }));
    expect(createMyExamsStore({ storage }).list()).toEqual([]);
  });

  it("filters rows down to the pinned keys", () => {
    const pinned = pinnedRows(rows, [examKey(rows[0])]);
    expect(pinned).toHaveLength(1);
    expect(pinned[0].code).toBe("CSC 301");
  });

  it("counts down the days until the next pinned exam", () => {
    const now = new Date(2026, 11, 18, 20, 29);
    expect(daysUntil("2027-01-11", now)).toBe(24);
    expect(countdownLabel(0)).toBe("Today");
    expect(countdownLabel(1)).toBe("Tomorrow");
    expect(countdownLabel(24)).toBe("In 24 days");

    const next = nextExam(rows, now);
    expect(next.row.code).toBe("CSC 301");
    expect(next.days).toBe(24);
    expect(upcomingExams(rows, now)).toHaveLength(2);
    expect(nextExam([{ ...rows[0], date: "2026-12-01" }], now)).toBeNull();
  });

  it("generates an .ics calendar with one event per pinned exam", () => {
    const ics = buildIcs(rows, { now: new Date("2026-12-18T20:29:00Z") });

    expect(ics.startsWith("BEGIN:VCALENDAR\r\n")).toBe(true);
    expect(ics.endsWith("END:VCALENDAR\r\n")).toBe(true);
    expect(ics.match(/BEGIN:VEVENT/g)).toHaveLength(2);
    expect(ics).toContain("DTSTART:20270111T090000");
    expect(ics).toContain("DTEND:20270111T110000");
    expect(ics).toContain("DTSTART:20270112T140000");
    expect(ics).toContain("DTEND:20270112T163000");
    expect(ics).toContain("SUMMARY:CSC 301 Algorithms and Complexity");
    expect(ics).toContain("LOCATION:Main Auditorium\\, Hall A");
    expect(ics).toContain("DTSTAMP:20261218T202900Z");

    // Same rows produce the same UID regardless of when the file is generated.
    const later = buildIcs(rows, { now: new Date("2027-02-01T00:00:00Z") });
    const uidOf = (text) => text.match(/UID:[^\r\n]+/g);
    expect(uidOf(ics)).toEqual(uidOf(later));
  });

  it("escapes special characters and skips rows without a time", () => {
    const ics = buildIcs(
      [
        { ...rows[0], title: "Data, Structures; & More" },
        { ...rows[1], time: "" },
      ],
      { now: new Date("2026-12-18T00:00:00Z") },
    );

    expect(ics.match(/BEGIN:VEVENT/g)).toHaveLength(1);
    expect(ics).toContain("SUMMARY:CSC 301 Data\\, Structures\\; & More");
  });

  it("derives the end time from the duration when only a start time is given", () => {
    expect(eventWindow({ time: "09:00 - 11:00" })).toEqual({ start: "09:00", end: "11:00" });
    expect(eventWindow({ time: "09:00", duration: "90 mins" })).toEqual({
      start: "09:00",
      end: "10:30",
    });
    expect(eventWindow({ time: "" })).toBeNull();
  });
});

describe("drag-and-drop rescheduling guardrails", () => {
  const draft = { id: "rev-7", status: "draft", entries: [] };
  const pending = { id: "rev-6", status: "pending_approval", entries: [] };
  const venues = [
    { id: "v-b", name: "Hall B", capacity: 200 },
    { id: "v-c", name: "Hall C", capacity: 300 },
  ];
  const entries = [
    {
      id: "e1",
      code: "CSC 301",
      title: "Algorithms",
      date: "2027-01-11",
      startTime: "09:00",
      endTime: "11:00",
      venue: "Hall B",
      cohort: 150,
    },
    {
      id: "e2",
      code: "MTH 205",
      title: "Linear Algebra",
      date: "2027-01-11",
      startTime: "09:00",
      endTime: "11:00",
      venue: "Hall C",
      cohort: 100,
    },
    {
      id: "e3",
      code: "PHY 101",
      title: "Physics",
      date: "2027-01-12",
      startTime: "14:00",
      endTime: "16:00",
      venue: "Hall B",
      cohort: 180,
    },
    {
      id: "e4",
      code: "BIO 108",
      title: "Biology",
      date: "2027-01-13",
      startTime: "09:00",
      endTime: "11:00",
      venue: "Hall C",
      cohort: 50,
    },
  ];

  it("allows dragging only for an Exam Officer on a Draft revision", () => {
    expect(canReschedule("officer", draft)).toBe(true);
    expect(canReschedule("hod", draft)).toBe(false);
    expect(canReschedule("dean", draft)).toBe(false);
    expect(canReschedule("student", draft)).toBe(false);
    expect(canReschedule("officer", pending)).toBe(false);
    expect(canReschedule("officer", null)).toBe(false);
    expect(canReschedule(null, draft)).toBe(false);
  });

  it("moves a paper to the new slot and keeps its duration", () => {
    const moved = shiftEntryToSlot(entries[0], { date: "2027-01-13", slot: "14:00" });
    expect(moved).toMatchObject({
      id: "e1",
      date: "2027-01-13",
      startTime: "14:00",
      endTime: "16:00",
      durationMins: 120,
      venue: "Hall B",
    });
    expect(shiftEntryToSlot(entries[0], { date: "2027-01-13", slot: "bad" })).toBeNull();
  });

  it("reports clear, near capacity and blocked drop zones with a tooltip", () => {
    const clear = evaluateDrop({
      entries,
      venues,
      entry: entries[1],
      date: "2027-01-12",
      slot: "14:00",
    });
    expect(clear.state).toBe(DROP_STATE.CLEAR);
    expect(clear.tooltip).toContain("clear");

    const near = evaluateDrop({
      entries,
      venues,
      entry: entries[2],
      date: "2027-01-12",
      slot: "09:00",
    });
    expect(near.state).toBe(DROP_STATE.NEAR);
    expect(near.tooltip).toContain("90%");

    const clash = evaluateDrop({
      entries,
      venues,
      entry: entries[1],
      date: "2027-01-13",
      slot: "09:00",
    });
    expect(clash.state).toBe(DROP_STATE.BLOCKED);
    expect(clash.tooltip).toContain("Hall C");

    const over = evaluateDrop({
      entries,
      venues: [{ id: "v-b", name: "Hall B", capacity: 150 }],
      entry: entries[2],
      date: "2027-01-12",
      slot: "09:00",
    });
    expect(over.state).toBe(DROP_STATE.BLOCKED);
    expect(over.tooltip).toContain("seats 150");
  });

  it("treats dropping on the current slot as a clear no-op", () => {
    const same = evaluateDrop({
      entries,
      venues,
      entry: entries[0],
      date: "2027-01-11",
      slot: "09:00",
    });
    expect(same.state).toBe(DROP_STATE.CLEAR);
    expect(same.tooltip).toContain("Current slot");
  });
});

describe("before/after change comparison", () => {
  it("counts moved papers, venue changes and new clashes", () => {
    const published = {
      revision: 4,
      entries: [
        {
          id: "p1",
          code: "CSC 301",
          title: "Algorithms",
          date: "2027-01-11",
          startTime: "09:00",
          endTime: "11:00",
          venue: "Hall A",
          cohort: 100,
        },
        {
          id: "p2",
          code: "MTH 205",
          title: "Linear Algebra",
          date: "2027-01-11",
          startTime: "09:00",
          endTime: "11:00",
          venue: "Hall B",
          cohort: 100,
        },
      ],
    };
    const revision = {
      entries: [
        { ...published.entries[0], startTime: "14:00", endTime: "16:00" },
        { ...published.entries[1], startTime: "14:00", endTime: "16:00", venue: "Hall A" },
      ],
    };

    const diff = revisionDiff(revision, published);

    expect(diff.kpis).toEqual({ movedPapers: 2, venueChanges: 1, newClashes: 1 });
    expect(diff.changed).toHaveLength(2);
    expect(diff.venueChanges[0]).toMatchObject({
      moved: true,
      venueChanged: true,
      previous: { venue: "Hall B" },
      entry: { venue: "Hall A" },
    });
    expect(diff.moved[0].previous.startTime).toBe("09:00");
  });

  it("compares the seeded pending revision against the published one", async () => {
    const revisions = createRevisionStore({ storage: createMemoryStorage(), latency: 0 });
    const published = (await revisions.getRevision("rev-4")).data.revision;
    const pending = (await revisions.getRevision("rev-6")).data.revision;

    const diff = revisionDiff(pending, published);

    expect(diff.kpis.venueChanges).toBe(1);
    expect(diff.kpis.newClashes).toBe(0);
    expect(diff.venueChanges[0].entry.code).toBe("CSC 315");
    expect(diff.venueChanges[0].previous.venue).toBe("Main Auditorium, Hall A");
    expect(diff.venueChanges[0].entry.venue).toBe("Hall D");
    expect(diff.added.map((entry) => entry.code)).toContain("ENG 412");
  });
});

describe("command palette role gating", () => {
  const base = {
    pathname: "/",
    courses: [
      {
        code: "CSC 301",
        title: "Algorithms and Complexity",
        date: "2027-01-11",
        time: "09:00 - 11:00",
      },
    ],
    venues: [{ id: "v-b", name: "Hall B", building: "Exams Block", capacity: 280 }],
    revisions: [{ id: "rev-7", revision: 7, label: "Resit papers", status: "draft" }],
  };

  it("gives students public routes, courses and My Exams but no staff actions", () => {
    const items = buildPaletteItems({ ...base, role: "student" });
    const ids = items.map((item) => item.id);

    expect(ids).toContain("route-timetable");
    expect(ids).toContain("course-CSC 301-2027-01-11-09:00 - 11:00");
    expect(ids).toContain("action-toggle-view");
    expect(ids).toContain("action-toggle-my-exams");
    expect(ids).not.toContain("action-new-draft");
    expect(ids).not.toContain("action-filter-clashes");
    expect(items.some((item) => item.group === "Venues")).toBe(false);
    expect(items.some((item) => item.group === "Revisions")).toBe(false);
  });

  it("gives the Exam Officer draft creation, clash filtering, venues and revisions", () => {
    const items = buildPaletteItems({ ...base, role: "officer", pathname: "/revisions" });
    const ids = items.map((item) => item.id);

    expect(ids).toContain("action-new-draft");
    expect(ids).toContain("action-filter-clashes");
    expect(items.some((item) => item.group === "Venues")).toBe(true);
    expect(items.some((item) => item.kind === "revision")).toBe(true);
    expect(ids).not.toContain("action-toggle-view");
    expect(items.find((item) => item.id === "action-toggle-my-exams").kind).toBe("navigate");
  });

  it("gives signed-out visitors sign-in and public pages only", () => {
    const items = buildPaletteItems({ ...base, role: null });
    const ids = items.map((item) => item.id);

    expect(ids).toContain("route-signin");
    expect(ids).toContain("route-timetable");
    expect(ids).not.toContain("action-new-draft");
    expect(ids).not.toContain("action-filter-clashes");
    expect(items.some((item) => item.group === "Revisions")).toBe(false);
    expect(items.some((item) => item.group === "Venues")).toBe(false);
  });

  it("groups and filters items for the palette list", () => {
    const items = buildPaletteItems({ ...base, role: "officer" });
    const groups = groupPaletteItems(items).map((group) => group.label);

    expect(groups[0]).toBe("Go to");
    expect(groups[1]).toBe("Actions");
    expect(filterPaletteItems(items, "draft").some((item) => item.id === "action-new-draft")).toBe(
      true,
    );
    expect(filterPaletteItems(items, "zzzz")).toEqual([]);
  });
});

describe("bulk actions on a draft revision", () => {
  const baseRevision = {
    id: "rev-x",
    revision: 9,
    status: "draft",
    entries: [
      {
        id: "a",
        code: "CSC 301",
        title: "Algorithms",
        date: "2027-01-11",
        startTime: "09:00",
        endTime: "11:00",
        venue: "Hall A",
        cohort: 100,
        invigilator: "Dr A",
        notes: "",
      },
      {
        id: "b",
        code: "MTH 205",
        title: "Linear Algebra",
        date: "2027-01-12",
        startTime: "09:00",
        endTime: "11:00",
        venue: "Hall B",
        cohort: 80,
        invigilator: "Dr B",
        notes: "",
      },
      {
        id: "c",
        code: "PHY 101",
        title: "Physics",
        date: "2027-01-12",
        startTime: "14:00",
        endTime: "16:30",
        venue: "Hall B",
        cohort: 90,
        invigilator: "Dr C",
        notes: "",
      },
    ],
  };

  beforeEach(() => {
    mockRevisionStore.reset();
    sessionStore.clear();
  });

  it("reassigns one venue across the selected papers", () => {
    const result = bulkUpdateEntries(baseRevision, ["a", "b"], { venue: "Hall C" }, officer);

    expect(result.updated).toBe(2);
    expect(result.revision.entries.find((entry) => entry.id === "a").venue).toBe("Hall C");
    expect(result.revision.entries.find((entry) => entry.id === "b").venue).toBe("Hall C");
    expect(result.revision.entries.find((entry) => entry.id === "c").venue).toBe("Hall B");
  });

  it("shifts selected papers to a new date and slot, keeping each duration", () => {
    const result = bulkUpdateEntries(
      baseRevision,
      ["a", "c"],
      { date: "2027-01-14", startTime: "14:00" },
      officer,
    );

    expect(result.revision.entries.find((entry) => entry.id === "a")).toMatchObject({
      date: "2027-01-14",
      startTime: "14:00",
      endTime: "16:00",
      durationMins: 120,
    });
    expect(result.revision.entries.find((entry) => entry.id === "c")).toMatchObject({
      date: "2027-01-14",
      startTime: "14:00",
      endTime: "16:30",
      durationMins: 150,
    });
  });

  it("surfaces a venue clash as 409 and refuses invalid input as 422", () => {
    const clash = capture(() =>
      bulkUpdateEntries(
        baseRevision,
        ["a"],
        { venue: "Hall B", date: "2027-01-12", startTime: "09:00" },
        officer,
      ),
    );
    expect(clash).toMatchObject({ status: 409, code: "venue_clash" });

    const emptySelection = capture(() =>
      bulkUpdateEntries(baseRevision, [], { venue: "Hall C" }, officer),
    );
    expect(emptySelection).toMatchObject({ status: 422, fields: { entries: expect.any(String) } });

    const noChanges = capture(() => bulkUpdateEntries(baseRevision, ["a"], {}, officer));
    expect(noChanges).toMatchObject({ status: 422 });

    const badVenue = capture(() => bulkUpdateEntries(baseRevision, ["a"], { venue: "" }, officer));
    expect(badVenue).toMatchObject({ status: 422, fields: { venue: expect.any(String) } });
  });

  it("enforces the role and Draft guardrails on bulk update and delete", () => {
    expect(capture(() => bulkUpdateEntries(baseRevision, ["a"], { venue: "Hall C" }, dean))).toMatchObject(
      { status: 403 },
    );
    expect(capture(() => bulkRemoveEntries(baseRevision, ["a"], student))).toMatchObject({
      status: 403,
    });
    const pending = { ...baseRevision, status: "pending_approval" };
    expect(capture(() => bulkUpdateEntries(pending, ["a"], { venue: "Hall C" }, officer))).toMatchObject(
      { status: 409 },
    );
    expect(capture(() => bulkRemoveEntries(pending, ["a"], officer))).toMatchObject({ status: 409 });
    expect(capture(() => bulkRemoveEntries(baseRevision, [], officer))).toMatchObject({
      status: 422,
    });
  });

  it("deletes the selected papers at once", () => {
    const result = bulkRemoveEntries(baseRevision, ["b", "c"], officer);
    expect(result.removed).toBe(2);
    expect(result.revision.entries.map((entry) => entry.id)).toEqual(["a"]);
  });

  it("bulk updates through the mock store, returns capacity warnings and logs the audit entry", async () => {
    const { data, warnings } = await mockRevisionStore.bulkUpdateEntries({
      revisionId: "rev-7",
      entryIds: ["e14"],
      changes: { venue: "Hall B" },
      actor: officer,
    });

    expect(data.revision.entries.find((entry) => entry.id === "e14").venue).toBe("Hall B");
    expect(warnings.some((warning) => warning.code === "venue_over_capacity")).toBe(true);

    const audit = (await mockAuditStore.list({})).data.entries;
    expect(audit[0].summary).toContain("Revision 7: 1 paper updated to Hall B");
  });

  it("returns a 409 clash from the mock store and bulk deletes through it", async () => {
    await expect(
      mockRevisionStore.bulkUpdateEntries({
        revisionId: "rev-7",
        entryIds: ["e14"],
        changes: { date: "2027-01-20", startTime: "14:00" },
        actor: officer,
      }),
    ).rejects.toMatchObject({ status: 409, code: "venue_clash" });

    const { data } = await mockRevisionStore.bulkDeleteEntries({
      revisionId: "rev-7",
      entryIds: ["e21", "e22"],
      actor: officer,
    });
    expect(data.revision.entries.some((entry) => entry.id === "e21" || entry.id === "e22")).toBe(
      false,
    );
  });
});