import { describe, expect, it } from "vitest";
import { ACCESS, resolveAccess } from "@/lib/roles";
import { ROUTE_ACCESS, accessFor } from "@/lib/access-rules";
import { findNavItem, navForRole } from "@/lib/nav";
import {
  DUTY_STATUS,
  clashesForAssignment,
  filterDuties,
  findInvigilatorClashes,
  validateDuty,
} from "@/lib/invigilation-rules";
import { createInvigilationStore } from "@/lib/mock-invigilation";
import { createMemoryStorage } from "@/lib/browser-storage";
import { mockAuditStore } from "@/lib/mock-audit";

const officer = { id: "u-officer", name: "Ifeoma Balogun", role: "officer" };
const student = { id: "u-student", name: "Amara Nwankwo", role: "student" };

function freshStore() {
  return createInvigilationStore({ storage: createMemoryStorage(), latency: 0 });
}

describe("invigilation navigation and access", () => {
  it("lists Invigilation duties as a live route for the Exam Officer", () => {
    const item = navForRole("officer")
      .flatMap((section) => section.items)
      .find((entry) => entry.id === "invigilation");

    expect(item).toMatchObject({ to: "/invigilation", phase: "live" });
    expect(item.search).toBeUndefined();
    expect(findNavItem("/invigilation")?.item.id).toBe("invigilation");
  });

  it("keeps Invigilation duties visible to invigilators and hides it from students", () => {
    const has = (role) =>
      navForRole(role).some((section) => section.items.some((item) => item.id === "invigilation"));

    expect(has("invigilator")).toBe(true);
    expect(has("officer")).toBe(true);
    expect(has("student")).toBe(false);
    expect(has("hod")).toBe(false);
    expect(has("dean")).toBe(false);
  });

  it("lets the Exam Officer and invigilators open the route", () => {
    expect(accessFor("/invigilation")).toEqual(ROUTE_ACCESS["/invigilation"]);
    expect(resolveAccess("officer", accessFor("/invigilation"))).toBe(ACCESS.ALLOW);
    expect(resolveAccess("invigilator", accessFor("/invigilation"))).toBe(ACCESS.ALLOW);
    expect(resolveAccess("student", accessFor("/invigilation"))).toBe(ACCESS.FORBIDDEN);
    expect(resolveAccess(null, accessFor("/invigilation"))).toBe(ACCESS.SIGN_IN);
  });
});

describe("invigilation duty rules", () => {
  const base = {
    id: "a",
    code: "CSC 301",
    date: "2027-01-11",
    startTime: "09:00",
    endTime: "11:00",
    invigilator: "Dr A. Okonkwo",
  };
  const overlapping = {
    id: "b",
    code: "MTH 205",
    date: "2027-01-11",
    startTime: "10:00",
    endTime: "12:00",
    invigilator: "Dr A. Okonkwo",
  };

  it("flags the same invigilator on overlapping papers the same day only", () => {
    const otherDay = { ...overlapping, id: "c", date: "2027-01-12" };
    const otherPerson = { ...overlapping, id: "d", invigilator: "Dr F. Adeyemi" };
    const unassigned = { ...overlapping, id: "e", invigilator: "" };

    const clashes = findInvigilatorClashes([base, overlapping, otherDay, otherPerson, unassigned]);

    expect(clashes).toHaveLength(1);
    expect(clashes[0]).toMatchObject({
      code: "invigilator_clash",
      dutyIds: ["a", "b"],
      codes: ["CSC 301", "MTH 205"],
    });
    expect(clashes[0].message).toContain("Dr A. Okonkwo");
  });

  it("previews the clash a candidate assignment would create", () => {
    const candidate = clashesForAssignment(base, "Dr A. Okonkwo", [base, overlapping]);
    expect(candidate).toHaveLength(1);
    expect(clashesForAssignment(base, "Dr F. Adeyemi", [base, overlapping])).toEqual([]);
    expect(clashesForAssignment(base, "", [base, overlapping])).toEqual([]);
  });

  it("requires an invigilator, a role and a matching status", () => {
    expect(validateDuty({ invigilator: "", role: "", status: DUTY_STATUS.CONFIRMED })).toMatchObject(
      { invigilator: expect.any(String) },
    );
    expect(validateDuty({ invigilator: "Dr A. Okonkwo", role: "", status: DUTY_STATUS.PENDING }))
      .toMatchObject({ role: expect.any(String) });
    expect(
      validateDuty({ invigilator: "Dr A. Okonkwo", role: "lead", status: DUTY_STATUS.UNASSIGNED }),
    ).toMatchObject({ status: expect.any(String) });
    expect(
      validateDuty({ invigilator: "Dr A. Okonkwo", role: "lead", status: DUTY_STATUS.CONFIRMED }),
    ).toEqual({});
    expect(validateDuty({ invigilator: "", role: "", status: DUTY_STATUS.UNASSIGNED })).toEqual({});
  });

  it("filters duties by search text and status", () => {
    const list = [
      { ...base, status: DUTY_STATUS.CONFIRMED },
      { ...overlapping, status: DUTY_STATUS.PENDING },
      { id: "c", code: "LAW 210", title: "Constitutional Law", venue: "Moot Court", date: "2027-01-14", startTime: "14:00", endTime: "16:00", invigilator: "", status: DUTY_STATUS.UNASSIGNED },
    ];

    expect(filterDuties(list, { query: "okonkwo" })).toHaveLength(2);
    expect(filterDuties(list, { query: "moot" })).toHaveLength(1);
    expect(filterDuties(list, { status: DUTY_STATUS.UNASSIGNED })).toHaveLength(1);
    expect(filterDuties(list, { status: "all", query: "" })).toHaveLength(3);
  });
});

describe("mock invigilation register", () => {
  it("seeds a duty for every published paper with a flagged clash and one unassigned paper", async () => {
    const store = freshStore();
    const { data } = await store.listDuties();

    expect(data.duties).toHaveLength(20);
    expect(data.duties.every((duty) => duty.date && duty.startTime && duty.venue && duty.code)).toBe(
      true,
    );

    const clashes = findInvigilatorClashes(data.duties);
    expect(clashes).toHaveLength(1);
    expect(clashes[0].codes).toEqual(["CSC 315", "STA 202"]);

    const unassigned = data.duties.filter((duty) => duty.status === DUTY_STATUS.UNASSIGNED);
    expect(unassigned.map((duty) => duty.code)).toEqual(["LAW 210"]);
  });

  it("offers a roster of invigilators for assignment", async () => {
    const store = freshStore();
    const { data } = await store.listInvigilators();
    const names = data.invigilators.map((person) => person.name);

    expect(names).toContain("Dr A. Okonkwo");
    expect(names).toContain("Dr P. Nwachi");
    expect(names).toContain("Ms R. Adebayo");
  });

  it("lets the Exam Officer assign an invigilator and refuses other roles", async () => {
    const store = freshStore();
    const duty = (await store.listDuties()).data.duties.find((item) => item.code === "LAW 210");

    await expect(
      store.updateDuty({
        id: duty.id,
        invigilator: "Dr P. Nwachi",
        role: "lead",
        status: DUTY_STATUS.CONFIRMED,
        actor: student,
      }),
    ).rejects.toMatchObject({ status: 403 });

    await expect(
      store.updateDuty({
        id: duty.id,
        invigilator: "",
        role: "",
        status: DUTY_STATUS.CONFIRMED,
        actor: officer,
      }),
    ).rejects.toMatchObject({ status: 422, fields: { invigilator: expect.any(String) } });

    const { data, warnings } = await store.updateDuty({
      id: duty.id,
      invigilator: "Dr P. Nwachi",
      role: "lead",
      status: DUTY_STATUS.CONFIRMED,
      actor: officer,
    });

    expect(data.duties.find((item) => item.id === duty.id)).toMatchObject({
      invigilator: "Dr P. Nwachi",
      invigilatorRole: "lead",
      status: DUTY_STATUS.CONFIRMED,
      updatedBy: officer.name,
    });
    // The seeded CSC 315 / STA 202 clash is still reported as a warning.
    expect(warnings.some((warning) => warning.code === "invigilator_clash")).toBe(true);

    const audit = (await mockAuditStore.list({ action: "invigilation.duty_updated" })).data.entries;
    expect(audit[0].summary).toContain("LAW 210");
    expect(audit[0].summary).toContain("Dr P. Nwachi");
  });

  it("flags a new clash when the officer double-books an invigilator", async () => {
    const store = freshStore();
    const duties = (await store.listDuties()).data.duties;
    // PHY 101 runs 2027-01-15 09:00-11:00, the same slot as CSC 210 (Dr A. Okonkwo).
    const phy = duties.find((duty) => duty.code === "PHY 101");

    const { data, warnings } = await store.updateDuty({
      id: phy.id,
      invigilator: "Dr A. Okonkwo",
      role: "assistant",
      status: DUTY_STATUS.PENDING,
      actor: officer,
    });

    const clashes = findInvigilatorClashes(data.duties);
    expect(clashes).toHaveLength(2);
    expect(
      clashes.some((clash) => clash.codes.includes("PHY 101") && clash.codes.includes("CSC 210")),
    ).toBe(true);
    expect(warnings.some((warning) => warning.message.includes("PHY 101"))).toBe(true);
  });

  it("clears an assignment back to unassigned", async () => {
    const store = freshStore();
    const duty = (await store.listDuties()).data.duties.find((item) => item.code === "CSC 315");

    const { data } = await store.updateDuty({
      id: duty.id,
      invigilator: "",
      role: "",
      status: DUTY_STATUS.UNASSIGNED,
      actor: officer,
    });

    expect(data.duties.find((item) => item.id === duty.id)).toMatchObject({
      invigilator: "",
      invigilatorRole: "",
      status: DUTY_STATUS.UNASSIGNED,
    });
  });
});