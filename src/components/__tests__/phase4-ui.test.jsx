import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import PrintHeader from "@/components/print/PrintHeader";
import PrintPreviewDialog from "@/components/print/PrintPreviewDialog";
import PrintSignOff from "@/components/print/PrintSignOff";
import BulkActionBar from "@/components/revisions/BulkActionBar";
import BulkEditDialog from "@/components/revisions/BulkEditDialog";
import ChangeDiffCards from "@/components/revisions/ChangeDiffCards";
import ChangeKpiStrip from "@/components/revisions/ChangeKpiStrip";
import LoadHeatmap from "@/components/revisions/LoadHeatmap";
import RescheduleGrid from "@/components/revisions/RescheduleGrid";
import RevisionDetailView from "@/components/revisions/RevisionDetailView";
import RevisionsQueuePage from "@/components/revisions/RevisionsQueuePage";
import CommandPalette from "@/components/shell/CommandPalette";
import PortalShell from "@/components/shell/PortalShell";
import TopBar from "@/components/shell/TopBar";
import NextExamStrip from "@/components/timetable/NextExamStrip";
import PublicTimetablePage from "@/components/timetable/PublicTimetablePage";
import PublicTimetableTable from "@/components/timetable/PublicTimetableTable";
import { buildHeatmap } from "@/lib/heatmap";
import { examKey, nextExam } from "@/lib/my-exams";
import { revisionDiff } from "@/lib/revision-workflow";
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

const rows = toPublicRows([record]);

describe("phase 4 modules", () => {
  it("all resolve to components", () => {
    [
      CommandPalette,
      PortalShell,
      TopBar,
      BulkEditDialog,
      PrintPreviewDialog,
      RevisionDetailView,
      RevisionsQueuePage,
      PublicTimetablePage,
    ].forEach((component) => {
      expect(typeof component).toBe("function");
    });
  });
});

describe("public timetable pin controls", () => {
  it("renders a pressed pin control for pinned public rows and nothing internal", () => {
    const html = renderToStaticMarkup(
      <PublicTimetableTable
        rows={rows}
        pinnedKeys={[examKey(rows[0])]}
        onTogglePin={() => {}}
      />,
    );

    expect(html).toContain('aria-pressed="true"');
    expect(html).toContain("Unpin CSC 301 from My Exams");
    expect(html).not.toContain("Okonkwo");
    expect(html).not.toContain("Seating plan");
  });

  it("renders an unpressed pin control when the row is not pinned", () => {
    const html = renderToStaticMarkup(
      <PublicTimetableTable rows={rows} pinnedKeys={[]} onTogglePin={() => {}} />,
    );
    expect(html).toContain('aria-pressed="false"');
    expect(html).toContain("Pin CSC 301 to My Exams");
  });

  it("omits pin controls when no handler is supplied", () => {
    const html = renderToStaticMarkup(<PublicTimetableTable rows={rows} />);
    expect(html).not.toContain("My Exams");
    expect(html).not.toContain("aria-pressed");
  });
});

describe("next exam countdown strip", () => {
  const now = new Date(2026, 11, 18, 20, 29);

  it("shows the next pinned exam and its countdown", () => {
    const next = nextExam(rows, now);
    const html = renderToStaticMarkup(<NextExamStrip next={next} pinnedCount={1} />);

    expect(html).toContain("Next pinned exam");
    expect(html).toContain("CSC 301");
    expect(html).toContain("In 24 days");
    expect(html).toContain("Main Auditorium, Hall A");
  });

  it("renders nothing when nothing is pinned and a message when all pins are past", () => {
    expect(renderToStaticMarkup(<NextExamStrip next={null} pinnedCount={0} />)).toBe("");
    expect(renderToStaticMarkup(<NextExamStrip next={null} pinnedCount={2} />)).toContain(
      "No upcoming pinned exams",
    );
  });
});

describe("exam-load heatmap rendering", () => {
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
  ];

  it("renders a pressed cell and a clear filter control for the selected slot", () => {
    const heatmap = buildHeatmap(entries, [{ id: "v-d", name: "Hall D", capacity: 200 }]);
    const html = renderToStaticMarkup(
      <LoadHeatmap
        heatmap={heatmap}
        selection={{ date: "2027-01-11", slot: "09:00" }}
        onSelect={() => {}}
      />,
    );

    expect(html).toContain("Exam-load heatmap");
    expect(html).toContain("Clear filter");
    expect(html).toContain('aria-pressed="true"');
    expect(html).toContain("2 exams, cohort 400, Heavy load");
    expect(html).toContain("1 exam, cohort 250, Clash or over capacity");
    expect(html).toContain("Normal load");
  });

  it("renders nothing without a matrix", () => {
    expect(
      renderToStaticMarkup(
        <LoadHeatmap heatmap={{ days: [], slots: [], rows: [] }} onSelect={() => {}} />,
      ),
    ).toBe("");
  });
});

describe("reschedule grid guardrails", () => {
  const entries = [
    {
      id: "e1",
      code: "CSC 301",
      title: "Algorithms",
      date: "2027-01-11",
      startTime: "09:00",
      endTime: "11:00",
      durationMins: 120,
      venue: "Hall B",
      cohort: 100,
    },
  ];

  it("shows drag handles and the reschedule hint for an editable draft", () => {
    const html = renderToStaticMarkup(
      <RescheduleGrid
        entries={entries}
        venues={[]}
        revisionId="rev-7"
        canDrag
        onSaved={() => {}}
        onError={() => {}}
      />,
    );
    expect(html).toContain("Drag a paper to another day or slot");
    expect(html).toContain("Move CSC 301");
  });

  it("disables dragging for non-Officer or non-Draft views", () => {
    const html = renderToStaticMarkup(
      <RescheduleGrid
        entries={entries}
        venues={[]}
        revisionId="rev-6"
        canDrag={false}
        onSaved={() => {}}
        onError={() => {}}
      />,
    );
    expect(html).not.toContain("Drag a paper to another day or slot");
    expect(html).not.toContain("Move CSC 301");
    expect(html).toContain("CSC 301");
  });
});

describe("before/after comparison rendering", () => {
  const published = {
    revision: 4,
    entries: [
      {
        id: "p1",
        code: "CSC 315",
        title: "Database Systems",
        date: "2027-01-12",
        startTime: "14:00",
        endTime: "16:30",
        venue: "Main Auditorium, Hall A",
      },
      {
        id: "p2",
        code: "MTH 205",
        title: "Linear Algebra II",
        date: "2027-01-11",
        startTime: "09:00",
        endTime: "11:00",
        venue: "Hall B",
      },
    ],
  };
  const revision = {
    entries: [
      { ...published.entries[0], venue: "Hall D" },
      { ...published.entries[1], date: "2027-01-13" },
    ],
  };
  const diff = revisionDiff(revision, published);

  it("renders the KPI strip", () => {
    const html = renderToStaticMarkup(<ChangeKpiStrip kpis={diff.kpis} />);
    expect(html).toContain("Moved papers");
    expect(html).toContain("Venue changes");
    expect(html).toContain("New clashes");
  });

  it("renders previous values struck through and proposed values after an arrow", () => {
    const html = renderToStaticMarkup(<ChangeDiffCards diff={diff} />);

    expect(html).toContain("Before and after (2)");
    expect(html).toContain("line-through");
    expect(html).toContain("Main Auditorium, Hall A");
    expect(html).toContain("Hall D");
    expect(html).toContain("Mon 11 Jan 2027");
    expect(html).toContain("Wed 13 Jan 2027");
    expect(html).toContain("lucide-arrow-right");
  });
});

describe("bulk action bar", () => {
  it("lists the bulk actions while papers are selected", () => {
    const html = renderToStaticMarkup(
      <BulkActionBar count={3} onAction={() => {}} onClear={() => {}} />,
    );
    expect(html).toContain("3 papers selected");
    expect(html).toContain("Reassign venue");
    expect(html).toContain("Move date and time");
    expect(html).toContain("Delete");
  });

  it("renders nothing with no selection", () => {
    expect(
      renderToStaticMarkup(<BulkActionBar count={0} onAction={() => {}} onClear={() => {}} />),
    ).toBe("");
  });
});

describe("official print template", () => {
  it("renders the printable header block with institution, period, status and timestamp", () => {
    const html = renderToStaticMarkup(
      <PrintHeader
        title="Northfield University"
        subtitle="Examinations and Records Office · Semester 1 examinations, 2026/2027"
        meta={["Revision 7", "Resit papers", "Draft", "Printed 18 Dec 2026, 20:29"]}
      />,
    );

    expect(html).toContain("print-only");
    expect(html).toContain("Northfield University");
    expect(html).toContain("Semester 1 examinations, 2026/2027");
    expect(html).toContain("Draft");
    expect(html).toContain("Printed 18 Dec 2026, 20:29");
  });

  it("renders the optional sign-off footer for internal drafts", () => {
    const html = renderToStaticMarkup(<PrintSignOff />);
    expect(html).toContain("print-only");
    expect(html).toContain("Sign-off");
    expect(html).toContain("Prepared by (Examinations Office)");
    expect(html).toContain("Checked by (Head of Department)");
    expect(html).toContain("Approved by (Dean of Faculty)");
  });
});