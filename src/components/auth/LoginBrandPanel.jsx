import { CalendarDays, GitBranch, ScanSearch } from "lucide-react";
import { INSTITUTION } from "@/lib/institution";
import InstitutionLogo from "@/components/brand/InstitutionLogo";
import SessionStatusStrip from "./SessionStatusStrip";

const SUMMARY = [
  {
    icon: CalendarDays,
    title: "Session scheduling",
    detail: "One register of papers, halls, dates and time slots for the whole examination period.",
  },
  {
    icon: ScanSearch,
    title: "Conflict detection",
    detail: "Venue clashes, duplicate papers and over-capacity halls are flagged before publication.",
  },
  {
    icon: GitBranch,
    title: "Multi-tier approval",
    detail: "The Examinations Office drafts, heads of department review, and the dean publishes.",
  },
];

function GridArt() {
  return (
    <svg
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 h-full w-full text-portal-shell-line"
      viewBox="0 0 400 600"
      preserveAspectRatio="xMidYMid slice"
      fill="none"
      stroke="currentColor"
    >
      <defs>
        <pattern id="ettms-login-grid" width="40" height="40" patternUnits="userSpaceOnUse">
          <path d="M40 0H0V40" strokeWidth="0.6" />
        </pattern>
      </defs>
      <rect width="400" height="600" fill="url(#ettms-login-grid)" opacity="0.5" />
      <path d="M40 470V260a160 160 0 0 1 320 0v210" strokeWidth="0.9" opacity="0.6" />
      <path d="M80 470V280a120 120 0 0 1 240 0v190" strokeWidth="0.8" opacity="0.45" />
      <path d="M120 470V300a80 80 0 0 1 160 0v170" strokeWidth="0.8" opacity="0.35" />
      <path d="M0 470h400M0 500h400" strokeWidth="0.9" opacity="0.5" />
      <path
        d="M60 500v70M100 500v70M140 500v70M180 500v70M220 500v70M260 500v70M300 500v70M340 500v70"
        strokeWidth="0.7"
        opacity="0.4"
      />
    </svg>
  );
}

/**
 * Left brand panel on desktop; a compact institutional bar on mobile so the
 * sign-in card stays centered and clean.
 */
export default function LoginBrandPanel() {
  return (
    <>
      <div className="border-b border-portal-shell-line bg-portal-shell text-portal-shell-ink lg:hidden">
        <div className="flex items-center gap-3 px-4 py-3.5 sm:px-6">
          <InstitutionLogo className="h-9 w-9 shrink-0" />
          <div className="min-w-0">
            <p className="truncate text-[13px] font-semibold leading-tight">{INSTITUTION.name}</p>
            <p className="mt-0.5 truncate text-[9.5px] uppercase tracking-[0.14em] text-portal-shell-muted">
              {INSTITUTION.office}
            </p>
          </div>
        </div>
      </div>

      <aside className="relative hidden overflow-hidden bg-portal-shell text-portal-shell-ink lg:flex lg:min-h-screen lg:w-[46%] lg:flex-col lg:justify-between xl:w-[48%]">
        <GridArt />

        <div className="relative z-10 flex flex-col gap-7 p-10 xl:p-14">
          <div className="flex items-center gap-3">
            <InstitutionLogo className="h-12 w-12 shrink-0" />
            <div className="min-w-0">
              <p className="text-[13px] font-semibold leading-tight">{INSTITUTION.name}</p>
              <p className="mt-0.5 text-[9.5px] uppercase tracking-[0.16em] text-portal-shell-muted">
                {INSTITUTION.office}
              </p>
            </div>
          </div>

          <div>
            <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-portal-brass">
              Examination Timetable Management System
            </p>
            <p className="mt-2 max-w-md font-heading text-[28px] font-semibold leading-tight tracking-[-0.01em] xl:text-[32px]">
              One register for scheduling, conflict detection and sign-off.
            </p>
            <p className="mt-3 max-w-md text-[13px] leading-6 text-portal-shell-muted">
              {INSTITUTION.period}. Draft papers, catch venue clashes before they reach students,
              and publish only after departmental and faculty approval.
            </p>
          </div>

          <ul className="grid gap-2.5">
            {SUMMARY.map((item) => {
              const Icon = item.icon;
              return (
                <li
                  key={item.title}
                  className="flex gap-3 rounded-[4px] border border-portal-shell-line bg-portal-shell-raised px-3.5 py-3"
                >
                  <Icon
                    aria-hidden="true"
                    strokeWidth={1.7}
                    className="mt-0.5 h-4 w-4 shrink-0 text-portal-shell-muted"
                  />
                  <div className="min-w-0">
                    <p className="text-[12.5px] font-medium text-portal-shell-ink">{item.title}</p>
                    <p className="mt-0.5 text-[11.5px] leading-5 text-portal-shell-muted">
                      {item.detail}
                    </p>
                  </div>
                </li>
              );
            })}
          </ul>

          <SessionStatusStrip />
        </div>

        <p className="relative z-10 border-t border-portal-shell-line px-10 py-5 text-[11px] text-portal-shell-muted xl:px-14">
          {INSTITUTION.name} · {INSTITUTION.office}
        </p>
      </aside>
    </>
  );
}