import { Link } from "@tanstack/react-router";
import { ChevronRight } from "lucide-react";
import { revisionChanges } from "@/lib/revision-workflow";
import RevisionStatusBadge from "./RevisionStatusBadge";

function formatUpdated(iso) {
  if (!iso) return "-";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "-";
  return date.toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });
}

const TH =
  "px-3 py-2.5 text-[10px] font-semibold uppercase leading-tight tracking-[0.1em] text-muted-foreground";
const TERM = "text-[9.5px] font-semibold uppercase tracking-[0.1em] text-muted-foreground";

function changesText(revision, changes) {
  return revision.status === "published" ? "Current" : `${changes.count} papers`;
}

function OpenLink({ revisionId }) {
  return (
    <Link
      to="/revisions/$revisionId"
      params={{ revisionId }}
      className="inline-flex items-center gap-1 rounded-[3px] text-[12px] font-medium text-portal-accent transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-portal-accent/35 focus-visible:ring-offset-2"
    >
      Open
      <ChevronRight aria-hidden="true" strokeWidth={2} className="h-3 w-3" />
    </Link>
  );
}

export default function RevisionQueue({ revisions, publishedRevision, emptyMessage }) {
  if (!revisions.length) {
    return (
      <div className="rounded-md border border-portal-rule bg-card px-6 py-12 text-center">
        <p className="font-heading text-[16px] font-semibold text-foreground">{emptyMessage}</p>
      </div>
    );
  }

  return (
    <>
      <div
        data-view="table"
        className="hidden overflow-hidden rounded-md border border-portal-rule bg-card md:block"
      >
        <table className="w-full table-fixed border-collapse text-left align-top text-[12px]">
          <caption className="sr-only">Timetable revisions and their workflow status.</caption>
          <colgroup>
            <col className="w-[70px]" />
            <col className="w-[132px]" />
            <col />
            <col className="w-[62px]" />
            <col className="w-[92px]" />
            <col className="w-[100px]" />
            <col className="w-[64px]" />
          </colgroup>
          <thead>
            <tr className="border-b border-portal-rule bg-secondary/60">
              <th scope="col" className={TH}>
                Revision
              </th>
              <th scope="col" className={TH}>
                Status
              </th>
              <th scope="col" className={TH}>
                Description
              </th>
              <th scope="col" className={TH}>
                Papers
              </th>
              <th scope="col" className={TH}>
                Changes
              </th>
              <th scope="col" className={TH}>
                Updated
              </th>
              <th scope="col" className="px-3 py-2.5">
                <span className="sr-only">Open</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {revisions.map((revision) => {
              const changes = revisionChanges(revision, publishedRevision);
              return (
                <tr
                  key={revision.id}
                  className="border-b border-portal-rule/60 transition-colors last:border-b-0 hover:bg-secondary/40"
                >
                  <td className="numeric px-3 py-2.5 font-mono text-[12px] font-medium text-foreground">
                    {revision.revision}
                  </td>
                  <td className="px-3 py-2.5">
                    <RevisionStatusBadge status={revision.status} />
                  </td>
                  <td className="break-words px-3 py-2.5 text-foreground">{revision.label}</td>
                  <td className="numeric px-3 py-2.5 text-foreground/90">
                    {revision.entries.length}
                  </td>
                  <td className="numeric px-3 py-2.5 text-foreground/90">
                    {changesText(revision, changes)}
                  </td>
                  <td className="numeric px-3 py-2.5 text-foreground/90">
                    {formatUpdated(revision.updatedAt)}
                  </td>
                  <td className="px-3 py-2.5">
                    <OpenLink revisionId={revision.id} />
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <ul data-view="cards" className="space-y-2 md:hidden">
        {revisions.map((revision) => {
          const changes = revisionChanges(revision, publishedRevision);
          return (
            <li key={revision.id} className="rounded-md border border-portal-rule bg-card px-3.5 py-3">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="numeric font-mono text-[11px] font-medium text-muted-foreground">
                    Revision {revision.revision}
                  </p>
                  <p className="mt-0.5 break-words text-[13px] font-medium leading-snug text-foreground">
                    {revision.label}
                  </p>
                </div>
                <RevisionStatusBadge status={revision.status} />
              </div>

              <dl className="mt-2.5 grid grid-cols-3 gap-2 text-[11.5px]">
                <div>
                  <dt className={TERM}>Papers</dt>
                  <dd className="numeric text-foreground/90">{revision.entries.length}</dd>
                </div>
                <div>
                  <dt className={TERM}>Changes</dt>
                  <dd className="numeric text-foreground/90">{changesText(revision, changes)}</dd>
                </div>
                <div>
                  <dt className={TERM}>Updated</dt>
                  <dd className="numeric text-foreground/90">{formatUpdated(revision.updatedAt)}</dd>
                </div>
              </dl>

              <div className="mt-2.5 border-t border-portal-rule/60 pt-2">
                <OpenLink revisionId={revision.id} />
              </div>
            </li>
          );
        })}
      </ul>
    </>
  );
}