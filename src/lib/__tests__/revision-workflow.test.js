import { describe, expect, it } from "vitest";
import {
  STATUS,
  approveRevision,
  computeDurationMins,
  findVenueClashes,
  rejectRevision,
  reopenRevision,
  revisionChanges,
  saveEntry,
  submitForApproval,
  validateEntryFields,
} from "@/lib/revision-workflow";

const officer = { id: "u-officer", name: "Ifeoma Balogun", role: "officer" };
const dean = { id: "u-dean", name: "Prof. Lorna Mensah", role: "dean" };
const student = { id: "u-student", name: "Amara Nwankwo", role: "student" };

const paper = {
  id: "a1",
  code: "CSC 101",
  title: "Introduction to Computing",
  date: "2027-01-11",
  startTime: "09:00",
  endTime: "11:00",
  durationMins: 120,
  venue: "Hall A",
  invigilator: "Dr A. Okonkwo",
  cohort: 120,
  notes: "Internal only",
  status: STATUS.DRAFT,
};

function draft(entries = [paper]) {
  return {
    id: "rev-9",
    revision: 9,
    status: STATUS.DRAFT,
    label: "Test revision",
    updatedAt: "2026-12-16T09:00:00Z",
    entries,
  };
}

function published(entries = [paper]) {
  return {
    id: "rev-4",
    revision: 4,
    status: STATUS.PUBLISHED,
    entries: entries.map((entry) => ({ ...entry, status: STATUS.PUBLISHED })),
  };
}

describe("draft to pending approval", () => {
  it("moves a draft to pending approval without mutating the input", () => {
    const revision = draft();
    const { revision: next } = submitForApproval(revision, officer);

    expect(next.status).toBe(STATUS.PENDING);
    expect(next.submittedBy).toBe(officer.name);
    expect(revision.status).toBe(STATUS.DRAFT);
  });

  it("refuses to submit an empty revision with 422", () => {
    expect(() => submitForApproval(draft([]), officer)).toThrow(
      expect.objectContaining({ status: 422, kind: "validation" }),
    );
  });

  it("refuses to submit with a venue clash, reporting 409 and warnings", () => {
    const clash = { ...paper, id: "a2", code: "CSC 102", startTime: "10:00", endTime: "12:00" };
    const revision = draft([paper, clash]);

    try {
      submitForApproval(revision, officer);
      throw new Error("expected a conflict");
    } catch (error) {
      expect(error.status).toBe(409);
      expect(error.kind).toBe("conflict");
      expect(error.code).toBe("venue_clash");
      expect(error.warnings[0].codes).toEqual(["CSC 101", "CSC 102"]);
    }
  });

  it("forbids a student from submitting with 403", () => {
    expect(() => submitForApproval(draft(), student)).toThrow(
      expect.objectContaining({ status: 403, kind: "forbidden" }),
    );
  });

  it("refuses to submit a revision that is already pending with 409", () => {
    const { revision: pending } = submitForApproval(draft(), officer);
    expect(() => submitForApproval(pending, officer)).toThrow(
      expect.objectContaining({ status: 409, code: "invalid_transition" }),
    );
  });
});

describe("rejection with a required reason", () => {
  it("rejects a pending revision and records the note", () => {
    const { revision: pending } = submitForApproval(draft(), officer);
    const { revision: rejected } = rejectRevision(
      pending,
      dean,
      "Invigilator cover is not confirmed for two papers.",
    );

    expect(rejected.status).toBe(STATUS.REJECTED);
    expect(rejected.rejectionNote).toBe("Invigilator cover is not confirmed for two papers.");
    expect(rejected.rejectedBy).toBe(dean.name);
  });

  it("refuses a missing or too short note with 422 field errors", () => {
    const { revision: pending } = submitForApproval(draft(), officer);

    expect(() => rejectRevision(pending, dean, "")).toThrow(
      expect.objectContaining({ status: 422, fields: { note: expect.any(String) } }),
    );
    expect(() => rejectRevision(pending, dean, "Too short")).toThrow(
      expect.objectContaining({ status: 422 }),
    );
  });

  it("forbids the officer from rejecting their own revision with 403", () => {
    const { revision: pending } = submitForApproval(draft(), officer);
    expect(() => rejectRevision(pending, officer, "A perfectly long reason.")).toThrow(
      expect.objectContaining({ status: 403 }),
    );
  });
});

describe("rejected back to draft", () => {
  it("reopens a rejected revision for editing", () => {
    const { revision: pending } = submitForApproval(draft(), officer);
    const { revision: rejected } = rejectRevision(pending, dean, "Venue not confirmed for Hall A.");
    const { revision: reopened } = reopenRevision(rejected, officer);

    expect(reopened.status).toBe(STATUS.DRAFT);
    expect(reopened.rejectionNote).toBe("Venue not confirmed for Hall A.");
  });

  it("refuses to reopen a draft with 409", () => {
    expect(() => reopenRevision(draft(), officer)).toThrow(
      expect.objectContaining({ status: 409 }),
    );
  });
});

describe("approve and publish", () => {
  it("publishes a pending revision and marks every paper published", () => {
    const { revision: pending } = submitForApproval(draft(), officer);
    const { revision: live } = approveRevision(pending, dean);

    expect(live.status).toBe(STATUS.PUBLISHED);
    expect(live.approvedBy).toBe(dean.name);
    expect(live.entries.every((entry) => entry.status === STATUS.PUBLISHED)).toBe(true);
  });

  it("forbids the officer from publishing with 403", () => {
    const { revision: pending } = submitForApproval(draft(), officer);
    expect(() => approveRevision(pending, officer)).toThrow(
      expect.objectContaining({ status: 403 }),
    );
  });

  it("refuses to publish a draft that was never submitted with 409", () => {
    expect(() => approveRevision(draft(), dean)).toThrow(
      expect.objectContaining({ status: 409, code: "invalid_transition" }),
    );
  });
});

describe("editing a paper", () => {
  it("adds a paper to a draft and computes its duration", () => {
    const { revision: next } = saveEntry(
      draft(),
      {
        code: "csc 210",
        title: "Data Structures",
        date: "2027-01-12",
        startTime: "14:00",
        endTime: "16:30",
        venue: "Hall B",
      },
      officer,
    );

    expect(next.entries).toHaveLength(2);
    const added = next.entries.find((entry) => entry.code === "CSC 210");
    expect(added.durationMins).toBe(150);
    expect(added.status).toBe(STATUS.DRAFT);
  });

  it("reports field errors as 422 with one entry per bad field", () => {
    try {
      saveEntry(
        draft(),
        {
          code: "bad",
          title: "x",
          date: "",
          startTime: "11:00",
          endTime: "10:00",
          venue: "",
        },
        officer,
      );
      throw new Error("expected validation errors");
    } catch (error) {
      expect(error.status).toBe(422);
      expect(Object.keys(error.fields).sort()).toEqual([
        "code",
        "date",
        "endTime",
        "title",
        "venue",
      ]);
    }
  });

  it("reports a hall double booking as 409 with clash warnings", () => {
    try {
      saveEntry(
        draft(),
        {
          code: "CSC 102",
          title: "Programming",
          date: "2027-01-11",
          startTime: "10:00",
          endTime: "12:00",
          venue: "Hall A",
        },
        officer,
      );
      throw new Error("expected a venue clash");
    } catch (error) {
      expect(error.status).toBe(409);
      expect(error.warnings).toHaveLength(1);
    }
  });

  it("forbids editing a revision that is no longer a draft", () => {
    const { revision: pending } = submitForApproval(draft(), officer);
    expect(() =>
      saveEntry(pending, { ...paper, id: "a3", code: "CSC 300", venue: "Hall Z" }, officer),
    ).toThrow(expect.objectContaining({ status: 409 }));
  });
});

describe("helpers", () => {
  it("computes a duration and rejects an inverted range", () => {
    expect(computeDurationMins("09:00", "11:00")).toBe(120);
    expect(computeDurationMins("11:00", "09:00")).toBeNull();
    expect(computeDurationMins("", "11:00")).toBeNull();
  });

  it("finds no clash when the halls differ", () => {
    expect(findVenueClashes([paper, { ...paper, id: "a2", venue: "Hall B" }])).toHaveLength(0);
  });

  it("counts added, changed and removed papers against the published revision", () => {
    const base = [paper, { ...paper, id: "a2", code: "MTH 101", venue: "Hall B" }];
    const next = draft([
      { ...paper, venue: "Hall C" },
      { ...paper, id: "a3", code: "PHY 101", venue: "Hall D" },
    ]);

    const changes = revisionChanges(next, published(base));

    expect(changes.added.map((entry) => entry.code)).toEqual(["PHY 101"]);
    expect(changes.changed.map((entry) => entry.code)).toEqual(["CSC 101"]);
    expect(changes.removed.map((entry) => entry.code)).toEqual(["MTH 101"]);
    expect(changes.count).toBe(3);
  });

  it("validates a course code pattern", () => {
    expect(validateEntryFields({ ...paper })).toEqual({});
    expect(validateEntryFields({ ...paper, code: "CSC" }).code).toBeTruthy();
    expect(validateEntryFields({ ...paper, cohort: "-2" }).cohort).toBeTruthy();
  });
});