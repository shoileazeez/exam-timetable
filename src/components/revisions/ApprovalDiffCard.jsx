import { Link } from "@tanstack/react-router";
import { ChevronRight } from "lucide-react";
import { revisionDiff } from "@/lib/revision-workflow";
import ChangeDiffCards from "./ChangeDiffCards";
import ChangeKpiStrip from "./ChangeKpiStrip";
import RevisionStatusBadge from "./RevisionStatusBadge";

/** One pending revision on the approvals queue with its before/after comparison. */
export default function ApprovalDiffCard({ revision, published }) {
  const diff = revisionDiff(revision, published);

  return (
    <article className="rounded-md border border-portal-rule bg-card">
      <header className="flex flex-wrap items-center justify-between gap-2 border-b border-portal-rule px-4 py-3">
        <div className="min-w-0">
          <p className="numeric text-[10px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
            Revision {revision.revision}
          </p>
          <h3 className="mt-0.5 font-heading text-[15px] font-semibold leading-tight text-foreground">
            {revision.label}
          </h3>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <RevisionStatusBadge status={revision.status} />
          <Link
            to="/revisions/$revisionId"
            params={{ revisionId: revision.id }}
            className="inline-flex items-center gap-1 rounded-[3px] text-[12px] font-medium text-portal-accent transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-portal-accent/35 focus-visible:ring-offset-2"
          >
            Review
            <ChevronRight aria-hidden="true" strokeWidth={2} className="h-3 w-3" />
          </Link>
        </div>
      </header>

      <div className="space-y-3 px-4 py-3.5">
        <ChangeKpiStrip kpis={diff.kpis} />
        {diff.count === 0 ? (
          <p className="text-[12px] text-muted-foreground">
            No changes against the published revision.
          </p>
        ) : (
          <ChangeDiffCards diff={diff} />
        )}
      </div>
    </article>
  );
}