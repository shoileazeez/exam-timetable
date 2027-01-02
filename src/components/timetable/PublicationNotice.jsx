import { Info } from "lucide-react";
import { cn } from "@/lib/utils";

const STATUS = {
  draft: { label: "Draft", className: "border-status-draft/25 bg-status-draft-soft text-status-draft" },
  pending_approval: {
    label: "Pending approval",
    className: "border-status-pending/25 bg-status-pending-soft text-status-pending",
  },
  rejected: {
    label: "Rejected",
    className: "border-status-rejected/25 bg-status-rejected-soft text-status-rejected",
  },
  published: {
    label: "Published",
    className: "border-status-published/25 bg-status-published-soft text-status-published",
  },
};

export function StatusTag({ status }) {
  const entry = STATUS[status] ?? STATUS.draft;
  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center rounded-[3px] border px-1.5 py-[1px] text-[10px] font-semibold uppercase tracking-[0.08em]",
        entry.className,
      )}
    >
      {entry.label}
    </span>
  );
}

function formatUpdated(iso) {
  if (!iso) return "";
  return new Date(iso).toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });
}

export default function PublicationNotice({ newerRevisions = [] }) {
  return (
    <section
      aria-labelledby="publication-notice"
      className="print-flat overflow-hidden rounded-md border border-portal-rule bg-card"
    >
      <div className="flex gap-3 border-b border-portal-rule/70 px-4 py-4 sm:px-5">
        <Info
          aria-hidden="true"
          strokeWidth={1.7}
          className="mt-0.5 h-4 w-4 shrink-0 text-portal-accent"
        />
        <div className="min-w-0 space-y-1">
          <h2 id="publication-notice" className="text-[13px] font-semibold text-foreground">
            Students see the latest published revision
          </h2>
          <p className="text-[12.5px] leading-6 text-muted-foreground">
            Revisions in Draft, Pending approval or Rejected are not shown on this page. A newer
            revision replaces the published schedule only when the Examinations Office publishes
            it.
          </p>
        </div>
      </div>

      {newerRevisions.length > 0 ? (
        <ul className="divide-y divide-portal-rule/60">
          {newerRevisions.map((revision) => (
            <li
              key={revision.revision}
              className="flex flex-wrap items-center gap-x-3 gap-y-1.5 px-4 py-2.5 text-[12.5px] sm:px-5"
            >
              <span className="numeric font-mono text-[12px] font-medium text-foreground">
                Revision {revision.revision}
              </span>
              <StatusTag status={revision.status} />
              <span className="min-w-0 text-muted-foreground">{revision.note}</span>
              <span className="numeric ml-auto whitespace-nowrap text-[11px] text-muted-foreground">
                Updated {formatUpdated(revision.updatedAt)}
              </span>
            </li>
          ))}
        </ul>
      ) : null}
    </section>
  );
}