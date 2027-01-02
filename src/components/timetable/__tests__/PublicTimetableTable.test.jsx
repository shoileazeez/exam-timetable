import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import PublicTimetableTable from "@/components/timetable/PublicTimetableTable";
import { NoMatchState, TimetableEmptyState } from "@/components/timetable/TimetableStates";
import { toPublicRows } from "@/lib/timetable";

const record = {
  id: "e01",
  code: "CSC 301",
  title: "Algorithms and Complexity",
  date: "2027-01-11",
  startTime: "09:00",
  endTime: "11:00",
  durationMins: 120,
  venue: "Main Auditorium, Hall A",
  status: "published",
  invigilator: "Dr A. Okonkwo",
  cohort: 214,
  notes: "Seating plan held by the Exams Office",
};

function render(rows) {
  return renderToStaticMarkup(<PublicTimetableTable rows={toPublicRows(rows)} />);
}

describe("PublicTimetableTable", () => {
  it("renders the six public fields", () => {
    const html = render([record]);

    expect(html).toContain("CSC 301");
    expect(html).toContain("Algorithms and Complexity");
    expect(html).toContain("Mon 11 Jan 2027");
    expect(html).toContain("09:00 - 11:00");
    expect(html).toContain("120 mins");
    expect(html).toContain("Main Auditorium, Hall A");
  });

  it("never renders staff, notes or cohort data", () => {
    const html = render([record]);

    expect(html).not.toContain("Okonkwo");
    expect(html).not.toContain("Seating plan");
    expect(html).not.toContain("214");
  });

  it("skips entries that are not published", () => {
    const html = render([
      record,
      { ...record, id: "e21", code: "CSC 350", status: "draft" },
      { ...record, id: "e22", code: "MTH 210", status: "rejected" },
      { ...record, id: "e23", code: "ENG 412", status: "pending_approval" },
    ]);

    expect(html).toContain("CSC 301");
    expect(html).not.toContain("CSC 350");
    expect(html).not.toContain("MTH 210");
    expect(html).not.toContain("ENG 412");
  });
});

describe("empty states", () => {
  it("shows the no timetable published message", () => {
    const html = renderToStaticMarkup(<TimetableEmptyState />);
    expect(html).toContain("No timetable published yet");
  });

  it("shows the no match message with the query", () => {
    const html = renderToStaticMarkup(<NoMatchState query="ZZZ 999" onClear={() => {}} />);
    expect(html).toContain("No papers match");
    expect(html).toContain("ZZZ 999");
  });
});