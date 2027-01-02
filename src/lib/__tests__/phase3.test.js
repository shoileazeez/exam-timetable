import { describe, expect, it } from "vitest";
import { ACCESS, resolveAccess } from "@/lib/roles";
import { ROUTE_ACCESS, accessFor } from "@/lib/access-rules";
import { createMemoryStorage } from "@/lib/browser-storage";
import { createCalendarStore } from "@/lib/mock-calendar";
import { createOfferingStore } from "@/lib/mock-offerings";
import { createRevisionStore } from "@/lib/mock-revisions";
import { createVenueStore } from "@/lib/mock-venues";
import { mockAuditStore } from "@/lib/mock-audit";
import { filterAuditEntries } from "@/lib/audit-rules";
import { MILESTONE_STATUS, milestoneStatus, validateMilestone } from "@/lib/calendar-rules";
import {
  filterOfferings,
  missingFromRevision,
  validateOffering,
} from "@/lib/offering-rules";
import {
  UTILISATION,
  findCapacityWarnings,
  utilisationStatus,
  venueUtilisation,
} from "@/lib/venue-rules";

const officer = { id: "u-officer", name: "Ifeoma Balogun", role: "officer" };
const dean = { id: "u-dean", name: "Prof. Lorna Mensah", role: "dean" };
const student = { id: "u-student", name: "Amara Nwankwo", role: "student" };

describe("phase 3 route access", () => {
  it("sends signed-out visitors to sign in for the internal modules", () => {
    ["/offerings", "/venues", "/audit"].forEach((route) => {
      expect(resolveAccess(null, accessFor(route))).toBe(ACCESS.SIGN_IN);
    });
  });

  it("forbids students from course offerings, venues and the audit trail", () => {
    ["/offerings", "/venues", "/audit"].forEach((route) => {
      expect(resolveAccess("student", accessFor(route))).toBe(ACCESS.FORBIDDEN);
    });
  });

  it("lets the Examinations Office and approvers into offerings and venues", () => {
    ["officer", "hod", "dean"].forEach((role) => {
      expect(resolveAccess(role, ROUTE_ACCESS["/offerings"])).toBe(ACCESS.ALLOW);
      expect(resolveAccess(role, ROUTE_ACCESS["/venues"])).toBe(ACCESS.ALLOW);
    });
  });

  it("limits the audit trail to heads of department and the dean", () => {
    expect(resolveAccess("officer", ROUTE_ACCESS["/audit"])).toBe(ACCESS.FORBIDDEN);
    expect(resolveAccess("hod", ROUTE_ACCESS["/audit"])).toBe(ACCESS.ALLOW);
    expect(resolveAccess("dean", ROUTE_ACCESS["/audit"])).toBe(ACCESS.ALLOW);
  });

  it("keeps the academic calendar and profile open to every signed-in role", () => {
    expect(resolveAccess("student", ROUTE_ACCESS["/calendar"])).toBe(ACCESS.ALLOW);
    expect(resolveAccess(null, ROUTE_ACCESS["/calendar"])).toBe(ACCESS.SIGN_IN);
    expect(resolveAccess("student", ROUTE_ACCESS["/profile"])).toBe(ACCESS.ALLOW);
  });

  it("maps a nested path to its module's roles", () => {
    expect(accessFor("/offerings/off-csc-301")).toEqual(ROUTE_ACCESS["/offerings"]);
    expect(accessFor("/audit/anything")).toEqual(ROUTE_ACCESS["/audit"]);
  });
});

describe("venue capacity warnings", () => {
  const venues = [
    { id: "v1", name: "Hall D", capacity: 200 },
    { id: "v2", name: "Main Auditorium, Hall A", capacity: 520 },
  ];

  it("warns when a paper's cohort exceeds the seats in its hall", () => {
    const warnings = findCapacityWarnings(
      [
        { code: "PHY 101", venue: "Hall D", cohort: 202 },
        { code: "CSC 301", venue: "Main Auditorium, Hall A", cohort: 214 },
      ],
      venues,
    );

    expect(warnings).toHaveLength(1);
    expect(warnings[0]).toMatchObject({
      code: "venue_over_capacity",
      severity: "warning",
      codes: ["PHY 101"],
    });
    expect(warnings[0].message).toContain("202");
    expect(warnings[0].message).toContain("200");
  });

  it("ignores papers in a hall that is not on the register", () => {
    expect(
      findCapacityWarnings([{ code: "CSC 101", venue: "Unknown Hall", cohort: 999 }], venues),
    ).toEqual([]);
  });

  it("classifies utilisation into within, near and over capacity", () => {
    expect(utilisationStatus(0.5)).toBe(UTILISATION.OK);
    expect(utilisationStatus(0.9)).toBe(UTILISATION.NEAR);
    expect(utilisationStatus(1)).toBe(UTILISATION.NEAR);
    expect(utilisationStatus(1.02)).toBe(UTILISATION.OVER);
  });

  it("reports the peak cohort per venue", () => {
    const rows = venueUtilisation(venues, [
      { code: "A", venue: "Hall D", cohort: 120 },
      { code: "B", venue: "Hall D", cohort: 202 },
      { code: "C", venue: "Main Auditorium, Hall A", cohort: 100 },
    ]);

    expect(rows[0]).toMatchObject({
      sessions: 2,
      peak: 202,
      capacity: 200,
      status: UTILISATION.OVER,
    });
    expect(rows[1]).toMatchObject({ sessions: 1, peak: 100, status: UTILISATION.OK });
  });

  it("feeds the capacity warning into the revision workflow on submit", async () => {
    const revisions = createRevisionStore({ storage: createMemoryStorage(), latency: 0 });

    const { data, warnings } = await revisions.submitRevision({
      revisionId: "rev-7",
      actor: officer,
    });

    expect(data.revision.status).toBe("pending_approval");
    expect(
      warnings.some(
        (warning) => warning.code === "venue_over_capacity" && warning.codes.includes("PHY 101"),
      ),
    ).toBe(true);
  });

  it("validates venue capacity and refuses duplicate names", async () => {
    const venuesStore = createVenueStore({ storage: createMemoryStorage(), latency: 0 });

    await expect(
      venuesStore.saveVenue({
        actor: officer,
        venue: {
          name: "New Hall",
          building: "Annex",
          capacity: 0,
          accessibility: "limited",
          availabilityStatus: "available",
        },
      }),
    ).rejects.toMatchObject({ status: 422, fields: { capacity: expect.any(String) } });

    await expect(
      venuesStore.saveVenue({
        actor: officer,
        venue: {
          name: "Hall D",
          building: "Examination Halls Block",
          capacity: 180,
          accessibility: "limited",
          availabilityStatus: "available",
        },
      }),
    ).rejects.toMatchObject({ status: 409 });
  });

  it("refuses venue edits from a student and logs a valid save", async () => {
    const venuesStore = createVenueStore({ storage: createMemoryStorage(), latency: 0 });
    const venue = {
      id: "v-hall-d",
      name: "Hall D",
      building: "Examination Halls Block",
      capacity: 210,
      accessibility: "limited",
      availabilityStatus: "available",
    };

    await expect(venuesStore.saveVenue({ actor: student, venue })).rejects.toMatchObject({
      status: 403,
    });

    const { data } = await venuesStore.saveVenue({ actor: officer, venue });
    expect(data.venues.find((item) => item.id === "v-hall-d").capacity).toBe(210);

    const entries = (await mockAuditStore.list({ action: "venue.saved" })).data.entries;
    expect(entries[0].summary).toContain("Hall D saved with 210 seats");
  });
});

describe("audit trail logging", () => {
  it("logs paper edits, rejection with its reason, and approval", async () => {
    const revisions = createRevisionStore({ storage: createMemoryStorage(), latency: 0 });

    await revisions.saveEntry({
      revisionId: "rev-7",
      actor: officer,
      entry: {
        code: "CSC 410",
        title: "Machine Learning",
        date: "2027-01-19",
        startTime: "09:00",
        endTime: "11:00",
        venue: "Hall C",
        cohort: 64,
        invigilator: "Dr A. Okonkwo",
      },
    });
    await revisions.submitRevision({ revisionId: "rev-7", actor: officer });
    await revisions.rejectRevision({
      revisionId: "rev-7",
      actor: dean,
      note: "Invigilator cover is not confirmed for the resit papers.",
    });
    await revisions.approveRevision({ revisionId: "rev-6", actor: dean });

    const entries = (await mockAuditStore.list({})).data.entries;

    expect(entries[0]).toMatchObject({
      action: "revision.approved",
      actor: { name: "Prof. Lorna Mensah", role: "dean" },
    });
    expect(entries[0].summary).toContain("Revision 6 approved and published");

    const rejected = entries.find(
      (entry) => entry.action === "revision.rejected" && entry.summary.includes("Revision 7"),
    );
    expect(rejected.summary).toContain("Invigilator cover is not confirmed");

    const edited = entries.find(
      (entry) => entry.action === "revision.paper_saved" && entry.summary.includes("CSC 410"),
    );
    expect(edited.summary).toContain("Revision 7");
    expect(edited.actor.name).toBe("Ifeoma Balogun");
  });

  it("filters by actor, action and date range", () => {
    const entries = [
      {
        id: "1",
        timestamp: "2026-12-16T09:30:00Z",
        actor: { name: "Ifeoma Balogun", role: "officer" },
        action: "revision.paper_saved",
        summary: "saved",
      },
      {
        id: "2",
        timestamp: "2026-12-14T09:00:00Z",
        actor: { name: "Prof. Lorna Mensah", role: "dean" },
        action: "revision.approved",
        summary: "approved",
      },
      {
        id: "3",
        timestamp: "2026-12-13T10:05:00Z",
        actor: { name: "Prof. Lorna Mensah", role: "dean" },
        action: "revision.rejected",
        summary: "rejected",
      },
    ];

    expect(filterAuditEntries(entries, { actor: "Ifeoma Balogun" })).toHaveLength(1);
    expect(filterAuditEntries(entries, { action: "revision.approved" })).toHaveLength(1);
    expect(filterAuditEntries(entries, { from: "2026-12-14", to: "2026-12-16" })).toHaveLength(2);
    expect(filterAuditEntries(entries, { actor: "Prof. Lorna Mensah", from: "2026-12-14" })).toHaveLength(
      1,
    );
    expect(filterAuditEntries(entries, {})).toHaveLength(3);
  });
});

describe("academic calendar", () => {
  it("marks milestones completed, active and upcoming against today", () => {
    const today = "2026-12-18";
    expect(milestoneStatus({ date: "2026-12-14" }, today)).toBe(MILESTONE_STATUS.COMPLETED);
    expect(milestoneStatus({ date: "2026-12-15", endDate: "2026-12-24" }, today)).toBe(
      MILESTONE_STATUS.ACTIVE,
    );
    expect(milestoneStatus({ date: "2027-01-11", endDate: "2027-01-22" }, today)).toBe(
      MILESTONE_STATUS.UPCOMING,
    );
  });

  it("validates title, date, end date and type", () => {
    expect(validateMilestone({ title: "", date: "", category: "deadline" })).toMatchObject({
      title: expect.any(String),
      date: expect.any(String),
    });
    expect(
      validateMilestone({
        title: "Exam period",
        date: "2027-01-11",
        endDate: "2027-01-10",
        category: "examination",
      }),
    ).toMatchObject({ endDate: expect.any(String) });
    expect(
      validateMilestone({
        title: "Exam period",
        date: "2027-01-11",
        endDate: "2027-01-22",
        category: "examination",
      }),
    ).toEqual({});
  });

  it("lets the Exams Officer add a milestone and refuses a student", async () => {
    const calendar = createCalendarStore({ storage: createMemoryStorage(), latency: 0 });
    const milestone = {
      title: "Reading week",
      date: "2027-01-04",
      category: "semester",
      description: "No examinations scheduled.",
    };

    await expect(calendar.saveMilestone({ milestone, actor: student })).rejects.toMatchObject({
      status: 403,
    });

    const { data } = await calendar.saveMilestone({ milestone, actor: officer });
    expect(data.milestones.some((item) => item.title === "Reading week")).toBe(true);
  });
});

describe("course offerings", () => {
  const offerings = [
    {
      code: "CSC 301",
      title: "Algorithms and Complexity",
      department: "Computer Science",
      level: 300,
    },
    { code: "CSC 410", title: "Machine Learning", department: "Computer Science", level: 400 },
    { code: "MTH 205", title: "Linear Algebra II", department: "Mathematics", level: 200 },
  ];

  it("flags courses that have no paper in the draft revision", () => {
    const missing = missingFromRevision(offerings, { entries: [{ code: "CSC 301" }] });
    expect(missing.map((item) => item.code)).toEqual(["CSC 410", "MTH 205"]);
  });

  it("filters by search text, department and level", () => {
    expect(filterOfferings(offerings, { query: "algorithms" })).toHaveLength(1);
    expect(filterOfferings(offerings, { department: "Mathematics" })).toHaveLength(1);
    expect(filterOfferings(offerings, { level: 400 })).toHaveLength(1);
    expect(filterOfferings(offerings, {})).toHaveLength(3);
  });

  it("validates a new course", () => {
    expect(
      validateOffering({
        code: "",
        title: "X",
        department: "",
        level: 999,
        cohortSize: 0,
        examDurationMins: 5,
        defaultInvigilator: "",
      }),
    ).toMatchObject({ code: expect.any(String), cohortSize: expect.any(String) });
  });

  it("refuses a duplicate course code and saves a new course", async () => {
    const store = createOfferingStore({ storage: createMemoryStorage(), latency: 0 });

    await expect(
      store.saveOffering({
        actor: officer,
        offering: {
          code: "csc301",
          title: "Duplicate",
          department: "Computer Science",
          level: 300,
          cohortSize: 10,
          examDurationMins: 120,
          defaultInvigilator: "Dr A. Okonkwo",
        },
      }),
    ).rejects.toMatchObject({ status: 409, fields: { code: expect.any(String) } });

    const { data } = await store.saveOffering({
      actor: officer,
      offering: {
        code: "csc 450",
        title: "Distributed Systems",
        department: "Computer Science",
        level: 400,
        cohortSize: 70,
        examDurationMins: 120,
        defaultInvigilator: "Dr A. Okonkwo",
      },
    });

    expect(data.offerings.some((item) => item.code === "CSC 450")).toBe(true);
  });
});