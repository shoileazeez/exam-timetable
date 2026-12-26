import { useEffect, useState } from "react";
import { fetchPublicTimetable } from "@/lib/api-client";
import { listMilestones, milestoneStatus, todayIso } from "@/lib/calendar-api";
import { formatExamDate } from "@/lib/timetable";

/**
 * Active exam session strip for the sign-in brand panel. Reads the public
 * academic calendar and the published timetable only.
 */
export default function SessionStatusStrip() {
  const [state, setState] = useState({ status: "loading", milestone: null, revision: null, papers: null });

  useEffect(() => {
    let active = true;

    Promise.all([
      listMilestones()
        .then(({ milestones }) => milestones)
        .catch(() => []),
      fetchPublicTimetable().catch(() => null),
    ]).then(([milestones, timetable]) => {
      if (!active) return;
      const today = todayIso();
      const milestone =
        milestones.find((item) => milestoneStatus(item, today) === "active") ??
        milestones.find((item) => milestoneStatus(item, today) === "upcoming") ??
        null;
      setState({
        status: "ready",
        milestone,
        revision: timetable?.revision ?? null,
        papers: timetable?.entries?.length ?? null,
      });
    });

    return () => {
      active = false;
    };
  }, []);

  return (
    <section
      aria-label="Current session status"
      className="rounded-[4px] border border-portal-shell-line bg-portal-shell-raised px-4 py-3"
    >
      <p className="text-[9.5px] font-semibold uppercase tracking-[0.16em] text-portal-shell-muted">
        Current session
      </p>
      {state.status === "loading" ? (
        <p className="mt-1 text-[12px] text-portal-shell-muted">Checking the academic calendar…</p>
      ) : (
        <>
          <p className="mt-1 flex items-start gap-2 text-[12.5px] font-medium leading-snug text-portal-shell-ink">
            <span
              aria-hidden="true"
              className="mt-1.5 inline-block h-1.5 w-1.5 shrink-0 rounded-full bg-status-published"
            />
            <span className="min-w-0">
              {state.milestone ? state.milestone.title : "No active milestone in the calendar"}
            </span>
          </p>
          {state.milestone ? (
            <p className="numeric mt-0.5 pl-3.5 text-[11px] text-portal-shell-muted">
              {formatExamDate(state.milestone.date)}
              {state.milestone.endDate ? ` – ${formatExamDate(state.milestone.endDate)}` : ""}
            </p>
          ) : null}
          <p className="numeric mt-2 border-t border-portal-shell-line pt-2 text-[11px] text-portal-shell-muted">
            {state.revision
              ? `Published timetable: revision ${state.revision} · ${state.papers} papers`
              : "No timetable published yet"}
          </p>
        </>
      )}
    </section>
  );
}