import fs from "node:fs";
import path from "node:path";
import process from "node:process";
import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import InstitutionLogo from "@/components/brand/InstitutionLogo";
import SessionLoadingScreen from "@/components/auth/SessionLoadingScreen";
import DutyClashBanner from "@/components/invigilation/DutyClashBanner";
import DutySummary from "@/components/invigilation/DutySummary";
import DutyTable from "@/components/invigilation/DutyTable";
import InvigilationPage from "@/components/invigilation/InvigilationPage";
import PrintHeader from "@/components/print/PrintHeader";
import PageHeader from "@/components/timetable/PageHeader";
import { findInvigilatorClashes } from "@/lib/invigilation-rules";

const ROOT = process.cwd();
const SRC = path.resolve(ROOT, "src");
const read = (relative) => fs.readFileSync(path.join(SRC, relative), "utf8");

const duties = [
  {
    id: "duty-e05",
    code: "CSC 315",
    title: "Database Systems",
    date: "2027-01-12",
    startTime: "14:00",
    endTime: "16:30",
    venue: "Main Auditorium, Hall A",
    invigilator: "Dr A. Okonkwo",
    invigilatorRole: "lead",
    status: "confirmed",
  },
  {
    id: "duty-e06",
    code: "STA 202",
    title: "Probability and Statistical Inference",
    date: "2027-01-12",
    startTime: "14:00",
    endTime: "16:00",
    venue: "Hall C",
    invigilator: "Dr A. Okonkwo",
    invigilatorRole: "assistant",
    status: "pending",
  },
  {
    id: "duty-e12",
    code: "LAW 210",
    title: "Constitutional Law",
    date: "2027-01-14",
    startTime: "14:00",
    endTime: "16:00",
    venue: "Moot Court",
    invigilator: "",
    invigilatorRole: "",
    status: "unassigned",
  },
];
const clashes = findInvigilatorClashes(duties);

describe("shared institutional logo", () => {
  it("renders the sign-in crest as the single shared emblem", () => {
    const html = renderToStaticMarkup(<InstitutionLogo className="h-8 w-8" />);
    expect(html).toContain("Northfield University crest");
    expect(html).toContain(">NU</text>");
    expect(html).toContain("h-8 w-8");
  });

  it("replaces the NU placeholder in the shell, headers and sign-in panel", () => {
    const sidebar = read("components/shell/Sidebar.jsx");
    expect(sidebar).toContain("InstitutionLogo");
    expect(sidebar).not.toMatch(/>\s*NU\s*</);

    [
      "components/shell/TopBar.jsx",
      "components/timetable/PageHeader.jsx",
      "components/print/PrintHeader.jsx",
      "components/auth/LoginBrandPanel.jsx",
    ].forEach((file) => {
      expect(read(file)).toContain("InstitutionLogo");
    });
    expect(fs.existsSync(path.join(SRC, "components/auth/InstitutionCrest.jsx"))).toBe(false);
  });

  it("renders the crest in the public header and the print header", () => {
    const page = renderToStaticMarkup(
      <PageHeader revision={4} publishedAt="2026-12-14T09:00:00Z" count={20} />,
    );
    expect(page).toContain("Northfield University crest");

    const print = renderToStaticMarkup(
      <PrintHeader title="Northfield University" subtitle="Examinations" />,
    );
    expect(print).toContain("Northfield University crest");
  });

  it("ships the logo and favicon assets and links the favicon in the document head", () => {
    expect(fs.existsSync(path.join(ROOT, "public/favicon.svg"))).toBe(true);
    expect(fs.existsSync(path.join(ROOT, "public/logo.svg"))).toBe(true);
    expect(fs.readFileSync(path.join(ROOT, "public/favicon.svg"), "utf8")).toContain("<svg");
    expect(fs.readFileSync(path.join(ROOT, "public/logo.svg"), "utf8")).toContain("NU");

    const root = read("routes/__root.jsx");
    expect(root).toContain('rel: "icon"');
    expect(root).toContain('href: "/favicon.svg"');
  });
});

describe("session loading screen", () => {
  it("shows a minimal check state with the crest", () => {
    const html = renderToStaticMarkup(<SessionLoadingScreen />);
    expect(html).toContain('role="status"');
    expect(html).toContain("Checking your session");
    expect(html).toContain("Northfield University crest");
  });
});

describe("invigilation duties for the Exam Officer", () => {
  it("is a live route, not a planned placeholder", () => {
    const route = read("routes/_site/invigilation.jsx");
    expect(route).toContain('createFileRoute("/_site/invigilation")');
    expect(route).toContain('ROUTE_ACCESS["/invigilation"]');

    const page = read("components/invigilation/InvigilationPage.jsx");
    expect(page).toContain("Invigilation duties");
    expect(page).not.toContain("coming-soon");

    const nav = read("lib/nav.js");
    expect(nav).toContain('to: "/invigilation"');
    expect(nav).toMatch(/id: "invigilation"[\s\S]*?phase: "live"/);
    expect(nav).not.toMatch(/id: "invigilation"[\s\S]*?phase: "upcoming"/);
  });

  it("exports the page component", () => {
    expect(typeof InvigilationPage).toBe("function");
  });

  it("renders each paper with date, time, venue, course, invigilator, role and status", () => {
    const html = renderToStaticMarkup(
      <DutyTable duties={duties} clashes={clashes} canEdit onEdit={() => {}} />,
    );

    expect(html).toContain("CSC 315");
    expect(html).toContain("Database Systems");
    expect(html).toContain("Tue 12 Jan 2027");
    expect(html).toContain("14:00 - 16:30");
    expect(html).toContain("Main Auditorium, Hall A");
    expect(html).toContain("Dr A. Okonkwo");
    expect(html).toContain("Lead invigilator");
    expect(html).toContain("Assistant invigilator");
    expect(html).toContain("Confirmed");
    expect(html).toContain("Pending");
    expect(html).toContain("Unassigned");
    expect(html).toContain("Time clash");
    expect(html).toContain("Assign invigilator for LAW 210");
    expect(html).toContain("Update invigilator for CSC 315");
    expect(html).toContain('data-view="table"');
    expect(html).toContain('data-view="cards"');
    expect(html).toContain("table-fixed");
    expect(html).not.toContain("overflow-x-auto");
    expect(html).not.toContain("min-w-[");
  });

  it("hides assignment controls from invigilators (read-only)", () => {
    const html = renderToStaticMarkup(
      <DutyTable duties={duties} clashes={clashes} canEdit={false} onEdit={() => {}} />,
    );
    expect(html).not.toContain("Assign invigilator for LAW 210");
    expect(html).not.toContain("Update invigilator for CSC 315");
    expect(html).toContain("Dr A. Okonkwo");
  });

  it("renders the summary counts and the clash banner", () => {
    const summary = renderToStaticMarkup(
      <DutySummary counts={{ total: 3, confirmed: 1, pending: 1, unassigned: 1 }} clashCount={1} />,
    );
    expect(summary).toContain("Clashes");
    expect(summary).toContain("Unassigned");

    const banner = renderToStaticMarkup(<DutyClashBanner clashes={clashes} />);
    expect(banner).toContain("1 invigilator time clash");
    expect(banner).toContain("CSC 315");
    expect(banner).toContain("STA 202");
    expect(renderToStaticMarkup(<DutyClashBanner clashes={[]} />)).toBe("");
  });
});