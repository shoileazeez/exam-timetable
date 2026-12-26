import fs from "node:fs";
import path from "node:path";
import process from "node:process";
import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import ExamLoadChart from "@/components/charts/ExamLoadChart";
import OfferingsBreakdownChart from "@/components/charts/OfferingsBreakdownChart";
import ScheduleDensityStrip from "@/components/charts/ScheduleDensityStrip";
import VenueCapacityChart from "@/components/charts/VenueCapacityChart";
import LoginBrandPanel from "@/components/auth/LoginBrandPanel";
import PermissionMatrix from "@/components/profile/PermissionMatrix";
import LoadHeatmap from "@/components/revisions/LoadHeatmap";
import ThemeToggle from "@/components/shell/ThemeToggle";
import PublicTimetableTable from "@/components/timetable/PublicTimetableTable";
import { buildHeatmap } from "@/lib/heatmap";
import { buildPermissionMatrix } from "@/lib/permission-matrix";
import { ThemeProvider } from "@/lib/ThemeContext";
import { toPublicRows } from "@/lib/timetable";

const COMPONENTS_ROOT = path.resolve(process.cwd(), "src/components");
const SCANNED_DIRS = [
  "audit",
  "brand",
  "calendar",
  "charts",
  "common",
  "invigilation",
  "offerings",
  "print",
  "profile",
  "revisions",
  "shell",
  "timetable",
  "venues",
];

function collectSourceFiles(dir) {
  const out = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name === "__tests__") continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...collectSourceFiles(full));
    else if (/\.(jsx?|mjs)$/.test(entry.name)) out.push(full);
  }
  return out;
}

const entries = [
  {
    id: "a",
    code: "CSC 301",
    title: "Algorithms",
    date: "2027-01-11",
    startTime: "09:00",
    endTime: "11:00",
    durationMins: 120,
    venue: "Hall A",
    cohort: 200,
  },
  {
    id: "b",
    code: "MTH 205",
    title: "Linear Algebra",
    date: "2027-01-11",
    startTime: "09:00",
    endTime: "11:00",
    durationMins: 120,
    venue: "Hall B",
    cohort: 150,
  },
  {
    id: "c",
    code: "PHY 101",
    title: "Thermal Physics",
    date: "2027-01-12",
    startTime: "14:00",
    endTime: "16:00",
    durationMins: 120,
    venue: "Hall A",
    cohort: 90,
  },
];

describe("profile and access render safety", () => {
  it("memoises the permission matrix component", () => {
    expect(PermissionMatrix.$$typeof).toBe(Symbol.for("react.memo"));
  });

  it("caches matrix rows per role and highlights the signed-in role", () => {
    const first = buildPermissionMatrix("officer");
    const second = buildPermissionMatrix("officer");
    const student = buildPermissionMatrix("student");

    expect(first).toBe(second);
    expect(first.columns.find((column) => column.current)?.id).toBe("officer");
    expect(student.columns.find((column) => column.current)?.id).toBe("student");

    const editRow = first.rows.find((row) => row.id === "revisions-edit");
    expect(editRow.cells.find((cell) => cell.roleId === "officer").allowed).toBe(true);
    expect(editRow.cells.find((cell) => cell.roleId === "student").allowed).toBe(false);
  });

  it("renders a table for tablet and desktop and stacked cards for mobile", () => {
    const html = renderToStaticMarkup(<PermissionMatrix role="officer" />);

    expect(html).toContain('data-view="table"');
    expect(html).toContain('data-view="cards"');
    expect(html).toContain("View the published examination timetable");
    expect(html).toContain('aria-label="Allowed"');
    expect(html).toContain('aria-label="Not available"');
    expect(html).not.toContain("overflow-x-auto");
    expect(html).not.toContain("min-w-[");
  });

  it("keeps the redirect out of the route guard so gated pages do not follow every location change", () => {
    const source = fs.readFileSync(
      path.resolve(process.cwd(), "src/components/auth/RequireRole.jsx"),
      "utf8",
    );
    expect(source).toContain("function SignInRedirect()");
    expect(source).toContain("useLocation()");
    expect(source).toMatch(/function SignInRedirect\(\)[\s\S]*?return <Navigate/);
  });

  it("caches navigation sections per role", () => {
    const navModule = fs.readFileSync(path.resolve(process.cwd(), "src/lib/nav.js"), "utf8");
    expect(navModule).toContain("navCache");
  });
});

describe("no horizontal overflow regressions", () => {
  it("no app component uses a horizontal scroll container or an unbounded min width", () => {
    const files = SCANNED_DIRS.flatMap((dir) => collectSourceFiles(path.join(COMPONENTS_ROOT, dir)));
    const offenders = [];

    for (const file of files) {
      const relative = path.relative(COMPONENTS_ROOT, file);
      const source = fs.readFileSync(file, "utf8");
      if (source.includes("overflow-x-auto") || source.includes("overflow-x-scroll")) {
        offenders.push(`${relative}: overflow-x container`);
      }
      source.split("\n").forEach((line, index) => {
        if (line.includes("min-w-[") && !line.includes("sm:min-w-[")) {
          offenders.push(`${relative}:${index + 1}: unbounded min-w-[`);
        }
      });
    }

    expect(offenders).toEqual([]);
  });

  it("clips the portal shell horizontally", () => {
    const source = fs.readFileSync(
      path.join(COMPONENTS_ROOT, "shell", "PortalShell.jsx"),
      "utf8",
    );
    expect(source).toContain("overflow-x-clip");
  });

  it("renders the public table as a fit-width table plus stacked cards", () => {
    const rows = toPublicRows([{ ...entries[0], status: "published" }]);
    const html = renderToStaticMarkup(<PublicTimetableTable rows={rows} />);

    expect(html).toContain('data-view="table"');
    expect(html).toContain('data-view="cards"');
    expect(html).toContain("table-fixed");
    expect(html).not.toContain("overflow-x-auto");
    expect(html).not.toContain("min-w-[");
  });

  it("renders the heatmap without a fixed minimum width and keeps the queue dual-view", () => {
    // RevisionQueue renders router Links, so its structure is checked at source level;
    // the static scan above already proves it has no scroll container.
    const queueSource = fs.readFileSync(
      path.join(COMPONENTS_ROOT, "revisions", "RevisionQueue.jsx"),
      "utf8",
    );
    expect(queueSource).toContain('data-view="table"');
    expect(queueSource).toContain('data-view="cards"');
    expect(queueSource).toContain("table-fixed");
    expect(queueSource).not.toContain("min-w-[");

    const heatmap = buildHeatmap(entries, []);
    const html = renderToStaticMarkup(<LoadHeatmap heatmap={heatmap} onSelect={() => {}} />);
    expect(html).toContain("table-fixed");
    expect(html).not.toContain("min-w-[");
    expect(html).not.toContain("overflow-x-auto");
  });
});

describe("theme toggle", () => {
  it("renders an accessible Sun/Moon switch inside the theme provider", () => {
    const html = renderToStaticMarkup(
      <ThemeProvider>
        <ThemeToggle />
      </ThemeProvider>,
    );
    expect(html).toContain('aria-label="Switch to dark theme"');
    expect(html).toContain('aria-pressed="false"');
  });
});

describe("inline data graphics", () => {
  it("renders the exam distribution and venue capacity charts from real records", () => {
    const venues = [
      { id: "v-a", name: "Hall A", building: "Main", capacity: 100 },
      { id: "v-b", name: "Hall B", building: "Main", capacity: 200 },
    ];

    const load = renderToStaticMarkup(<ExamLoadChart entries={entries} venues={venues} />);
    expect(load).toContain("Exams per day");
    expect(load).toContain("Cohort load by slot");
    expect(load).toContain("Heavy load");
    expect(load).toContain("Mon 11 Jan");

    const capacity = renderToStaticMarkup(<VenueCapacityChart venues={venues} entries={entries} />);
    expect(capacity).toContain("Hall A");
    expect(capacity).toContain("Over capacity");
    expect(capacity).toContain("Near capacity");
  });

  it("renders the offerings breakdown with scheduled and unscheduled totals", () => {
    const html = renderToStaticMarkup(
      <OfferingsBreakdownChart
        offerings={[
          { code: "CSC 301", department: "Computer Science", level: 300 },
          { code: "CSC 315", department: "Computer Science", level: 300 },
        ]}
        missingCodes={new Set(["CSC 315"])}
      />,
    );
    expect(html).toContain("Computer Science");
    expect(html).toContain("1 scheduled · 1 unscheduled");
    expect(html).toContain("Scheduled in draft");
    expect(html).toContain("Missing from draft");
  });

  it("renders the public density strip and progress bar from public dates", () => {
    const html = renderToStaticMarkup(
      <ScheduleDensityStrip rows={entries.map((entry) => ({ date: entry.date }))} />,
    );
    expect(html).toContain("Examination period");
    expect(html).toContain('role="progressbar"');
    expect(html).toContain("papers");
  });
});

describe("split sign-in brand panel", () => {
  it("renders institution branding, the crest and the session status strip", () => {
    const html = renderToStaticMarkup(<LoginBrandPanel />);
    expect(html).toContain("Northfield University");
    expect(html).toContain("Examination Timetable Management System");
    expect(html).toContain("Northfield University crest");
    expect(html).toContain("Session scheduling");
    expect(html).toContain("Conflict detection");
    expect(html).toContain("Multi-tier approval");
    expect(html).toContain("Current session");
  });
});