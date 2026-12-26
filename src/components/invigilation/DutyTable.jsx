import { AlertTriangle, Pencil, UserRoundPlus } from "lucide-react";
import { invigilatorRoleLabel } from "@/lib/invigilation-rules";
import { formatExamDate } from "@/lib/timetable";
import { cn } from "@/lib/utils";
import DutyStatusBadge from "./DutyStatusBadge";

const TH =
  "px-2.5 py-2.5 text-[10px] font-semibold uppercase leading-tight tracking-[0.1em] text-muted-foreground";
const TERM = "text-[9.5px] font-semibold uppercase tracking-[0.1em] text-muted-foreground";

function AssignButton({ duty, canEdit, onEdit, className }) {
  if (!canEdit) return null;
  const assigned = Boolean(duty.invigilator);
  return (
    <button
      type="button"
      onClick={() => onEdit(duty)}
      aria-label={`${assigned ? "Update" : "Assign"} invigilator for ${duty.code}`}
      className={cn(
        "inline-flex h-7 items-center gap-1.5 rounded-[3px] border border-input bg-card px-2 text-[11px] font-medium text-foreground transition-colors hover:bg-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-portal-accent/35",
        className,
      )}
    >
      {assigned ? (
        <Pencil aria-hidden="true" strokeWidth={1.8} className="h-3 w-3 shrink-0" />
      ) : (
        <UserRoundPlus aria-hidden="true" strokeWidth={1.8} className="h-3 w-3 shrink-0" />
      )}
      {assigned ? "Update" : "Assign"}
    </button>
  );
}

function InvigilatorCell({ duty, clashes = [] }) {
  return (
    <div className="min-w-0">
      {duty.invigilator ? (
        <>
          <p className="break-words text-[12px] font-medium leading-snug text-foreground">
            {duty.invigilator}
          </p>
          <p className="text-[11px] text-muted-foreground">
            {invigilatorRoleLabel(duty.invigilatorRole)}
          </p>
        </>
      ) : (
        <p className="text-[12px] italic text-muted-foreground">Unassigned</p>
      )}
      {clashes.length ? (
        <p
          className="mt-1 flex items-start gap-1 text-[10.5px] font-medium leading-4 text-status-rejected"
          title={clashes.map((clash) => clash.message).join(" ")}
        >
          <AlertTriangle aria-hidden="true" strokeWidth={1.9} className="mt-[1px] h-3 w-3 shrink-0" />
          Time clash
        </p>
      ) : null}
    </div>
  );
}

/**
 * Duty register: a fixed-layout table from the md breakpoint up and stacked
 * cards below it, so the page never scrolls sideways.
 */
export default function DutyTable({ duties = [], clashes = [], canEdit = false, onEdit }) {
  const clashesByDuty = new Map();
  clashes.forEach((clash) => {
    clash.dutyIds.forEach((id) => {
      const list = clashesByDuty.get(id) ?? [];
      list.push(clash);
      clashesByDuty.set(id, list);
    });
  });

  if (!duties.length) {
    return (
      <p className="rounded-md border border-portal-rule bg-card px-4 py-10 text-center text-[12.5px] text-muted-foreground">
        No invigilation duties match these filters.
      </p>
    );
  }

  return (
    <>
      <div
        data-view="table"
        className="hidden overflow-hidden rounded-md border border-portal-rule bg-card md:block"
      >
        <table className="w-full table-fixed border-collapse text-left align-top text-[12px]">
          <caption className="sr-only">
            Invigilation duties for published examination papers: course, date and time, venue,
            invigilator, role and status.
          </caption>
          <colgroup>
            <col />
            <col className="w-[16%]" />
            <col className="w-[15%]" />
            <col className="w-[18%]" />
            <col className="w-[15%]" />
            <col className="w-[78px]" />
          </colgroup>
          <thead>
            <tr className="border-b border-portal-rule bg-secondary/60">
              <th scope="col" className={TH}>
                Course
              </th>
              <th scope="col" className={TH}>
                Date and time
              </th>
              <th scope="col" className={TH}>
                Venue
              </th>
              <th scope="col" className={TH}>
                Invigilator
              </th>
              <th scope="col" className={TH}>
                Status
              </th>
              <th scope="col" className="px-2.5 py-2.5">
                <span className="sr-only">Actions</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {duties.map((duty) => {
              const dutyClashes = clashesByDuty.get(duty.id) ?? [];
              return (
                <tr
                  key={duty.id}
                  className="border-b border-portal-rule/60 transition-colors last:border-b-0 hover:bg-secondary/30"
                >
                  <td className="px-2.5 py-2.5 align-top">
                    <p className="break-words font-mono text-[11.5px] font-medium text-portal-accent">
                      {duty.code}
                    </p>
                    <p className="break-words text-foreground">{duty.title}</p>
                  </td>
                  <td className="numeric px-2.5 py-2.5 align-top text-foreground/90">
                    <p>{formatExamDate(duty.date)}</p>
                    <p className="text-[11px] text-muted-foreground">
                      {duty.startTime} - {duty.endTime}
                    </p>
                  </td>
                  <td className="break-words px-2.5 py-2.5 align-top text-foreground/90">
                    {duty.venue}
                  </td>
                  <td className="px-2.5 py-2.5 align-top">
                    <InvigilatorCell duty={duty} clashes={dutyClashes} />
                  </td>
                  <td className="px-2.5 py-2.5 align-top">
                    <DutyStatusBadge status={duty.status} />
                  </td>
                  <td className="px-2 py-2.5 align-top">
                    <AssignButton duty={duty} canEdit={canEdit} onEdit={onEdit} />
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <ul data-view="cards" className="space-y-2 md:hidden">
        {duties.map((duty) => {
          const dutyClashes = clashesByDuty.get(duty.id) ?? [];
          return (
            <li key={duty.id} className="rounded-md border border-portal-rule bg-card px-3.5 py-3">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="break-words font-mono text-[11.5px] font-medium text-portal-accent">
                    {duty.code}
                  </p>
                  <p className="break-words text-[12.5px] font-medium leading-snug text-foreground">
                    {duty.title}
                  </p>
                </div>
                <DutyStatusBadge status={duty.status} />
              </div>

              <dl className="mt-2 grid grid-cols-2 gap-2 text-[11.5px]">
                <div>
                  <dt className={TERM}>Date</dt>
                  <dd className="numeric text-foreground/90">{formatExamDate(duty.date)}</dd>
                </div>
                <div>
                  <dt className={TERM}>Time</dt>
                  <dd className="numeric text-foreground/90">
                    {duty.startTime} - {duty.endTime}
                  </dd>
                </div>
                <div className="col-span-2">
                  <dt className={TERM}>Venue</dt>
                  <dd className="break-words text-foreground/90">{duty.venue}</dd>
                </div>
                <div className="col-span-2">
                  <dt className={TERM}>Invigilator</dt>
                  <dd className="break-words text-foreground/90">
                    {duty.invigilator ? (
                      <>
                        {duty.invigilator}
                        <span className="text-muted-foreground">
                          {" "}
                          · {invigilatorRoleLabel(duty.invigilatorRole)}
                        </span>
                      </>
                    ) : (
                      <span className="italic text-muted-foreground">Unassigned</span>
                    )}
                  </dd>
                </div>
              </dl>

              {dutyClashes.length ? (
                <div className="mt-2 rounded-[4px] border border-status-rejected/30 bg-status-rejected-soft px-2.5 py-2">
                  <p className="flex items-center gap-1.5 text-[10.5px] font-semibold uppercase tracking-[0.08em] text-status-rejected">
                    <AlertTriangle aria-hidden="true" strokeWidth={1.9} className="h-3.5 w-3.5 shrink-0" />
                    Time clash
                  </p>
                  <ul className="mt-1 space-y-1">
                    {dutyClashes.map((clash, index) => (
                      <li
                        key={`${clash.dutyIds.join("-")}-${index}`}
                        className="break-words text-[11.5px] leading-5 text-foreground/90"
                      >
                        {clash.message}
                      </li>
                    ))}
                  </ul>
                </div>
              ) : null}

              <AssignButton
                duty={duty}
                canEdit={canEdit}
                onEdit={onEdit}
                className="mt-2.5 w-full justify-center"
              />
            </li>
          );
        })}
      </ul>
    </>
  );
}