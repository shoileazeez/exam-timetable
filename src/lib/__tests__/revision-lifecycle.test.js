import { beforeEach, describe, expect, it } from "vitest";
import { fetchPublicTimetable } from "@/lib/api-client";
import { sessionStore } from "@/lib/auth-api";
import { mockRevisionStore } from "@/lib/mock-revisions";
import {
  approveRevision,
  createRevision,
  getRevision,
  listRevisions,
  rejectRevision,
  reopenRevision,
  saveEntry,
  submitRevision,
} from "@/lib/revisions-api";

const OFFICER = { email: "officer@northfield.edu", password: "northfield" };
const DEAN = { email: "dean@northfield.edu", password: "northfield" };
const STUDENT = { email: "student@northfield.edu", password: "northfield" };

async function signInAs(account) {
  await sessionStore.signIn(account);
}

async function publicView() {
  const { entries, revision } = await fetchPublicTimetable();
  return { revision, codes: entries.map((entry) => entry.code), entries };
}

beforeEach(() => {
  mockRevisionStore.reset();
  sessionStore.clear();
});

describe("public timetable isolation", () => {
  it("serves the latest published revision and nothing newer", async () => {
    const view = await publicView();

    expect(view.revision).toBe(4);
    expect(view.codes).toHaveLength(20);
    expect(view.codes).not.toContain("CSC 350");
  });

  it("stays readable when nobody is signed in", async () => {
    const view = await publicView();
    expect(view.codes.length).toBeGreaterThan(0);
  });

  it("refuses to list revisions without a session", async () => {
    await expect(listRevisions()).rejects.toMatchObject({
      status: 401,
      kind: "unauthenticated",
    });
  });
});

describe("role enforcement against the mock backend", () => {
  it("forbids a student from starting a revision with 403", async () => {
    await signInAs(STUDENT);
    await expect(createRevision()).rejects.toMatchObject({ status: 403, kind: "forbidden" });
  });

  it("forbids an officer from publishing with 403", async () => {
    await signInAs(OFFICER);
    await expect(approveRevision({ revisionId: "rev-6" })).rejects.toMatchObject({
      status: 403,
      kind: "forbidden",
    });
  });

  it("reports a venue clash on the seeded draft as 409", async () => {
    await signInAs(OFFICER);
    await expect(
      saveEntry({
        revisionId: "rev-7",
        entry: {
          code: "NEW 101",
          title: "Clash check",
          date: "2027-01-15",
          startTime: "10:00",
          endTime: "12:00",
          venue: "Main Auditorium, Hall A",
        },
      }),
    ).rejects.toMatchObject({ status: 409, code: "venue_clash" });
  });

  it("reports invalid paper details as 422", async () => {
    await signInAs(OFFICER);
    await expect(
      saveEntry({
        revisionId: "rev-7",
        entry: { code: "x", title: "", date: "", startTime: "", endTime: "", venue: "" },
      }),
    ).rejects.toMatchObject({ status: 422, kind: "validation" });
  });
});

describe("draft to pending to rejected to published", () => {
  it("never lets an unpublished edit reach the public timetable", async () => {
    await signInAs(OFFICER);
    const before = await publicView();

    const { revision: draftRevision } = await createRevision();
    expect(draftRevision.status).toBe("draft");

    const { revision: edited } = await saveEntry({
      revisionId: draftRevision.id,
      entry: {
        code: "PHY 999",
        title: "Quantum Field Theory",
        date: "2027-01-22",
        startTime: "09:00",
        endTime: "11:00",
        venue: "Hall Z",
        invigilator: "Dr Test Person",
        cohort: 42,
        notes: "Internal note that must never publish",
      },
    });
    expect(edited.entries.some((entry) => entry.code === "PHY 999")).toBe(true);

    const afterEdit = await publicView();
    expect(afterEdit.revision).toBe(before.revision);
    expect(afterEdit.codes).toEqual(before.codes);

    const { revision: pending } = await submitRevision({ revisionId: draftRevision.id });
    expect(pending.status).toBe("pending_approval");
    expect((await publicView()).codes).toEqual(before.codes);

    await signInAs(DEAN);
    const { revision: rejected } = await rejectRevision({
      revisionId: draftRevision.id,
      note: "Confirm invigilator cover for the new paper before publishing.",
    });
    expect(rejected.status).toBe("rejected");
    expect(rejected.rejectionNote).toBe(
      "Confirm invigilator cover for the new paper before publishing.",
    );
    expect((await publicView()).codes).toEqual(before.codes);

    await signInAs(OFFICER);
    const { revision: reopened } = await reopenRevision({ revisionId: draftRevision.id });
    expect(reopened.status).toBe("draft");
    expect(reopened.rejectionNote).toBe(
      "Confirm invigilator cover for the new paper before publishing.",
    );

    await submitRevision({ revisionId: draftRevision.id });

    await signInAs(DEAN);
    const { revision: publishedRevision } = await approveRevision({
      revisionId: draftRevision.id,
    });
    expect(publishedRevision.status).toBe("published");

    const after = await publicView();
    expect(after.revision).toBe(draftRevision.revision);
    expect(after.codes).toContain("PHY 999");

    const row = after.entries.find((entry) => entry.code === "PHY 999");
    expect(Object.keys(row).sort()).toEqual([
      "code",
      "date",
      "duration",
      "time",
      "title",
      "venue",
    ]);
    expect(row.invigilator).toBeUndefined();
    expect(row.notes).toBeUndefined();
    expect(row.cohort).toBeUndefined();
  });

  it("supersedes the previous published revision on approval", async () => {
    await signInAs(DEAN);
    await approveRevision({ revisionId: "rev-6" });

    const { revisions } = await listRevisions();
    const previous = revisions.find((revision) => revision.revision === 4);
    const current = revisions.find((revision) => revision.revision === 6);

    expect(previous.status).toBe("superseded");
    expect(current.status).toBe("published");

    const view = await publicView();
    expect(view.revision).toBe(6);
    expect(view.codes).toContain("ENG 412");
  });

  it("keeps a rejected revision out of the public view until it is republished", async () => {
    await signInAs(DEAN);
    await rejectRevision({ revisionId: "rev-6", note: "Hall D change needs faculty sign-off." });

    const view = await publicView();
    expect(view.revision).toBe(4);
    expect(view.codes).not.toContain("ENG 412");

    const { revision } = await getRevision("rev-6");
    expect(revision.status).toBe("rejected");
    expect(revision.rejectionNote).toBe("Hall D change needs faculty sign-off.");
  });
});