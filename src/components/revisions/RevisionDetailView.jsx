import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import { ArrowLeft, Plus, Printer, X } from "lucide-react";
import { toast } from "sonner";
import { AccessPending } from "@/components/auth/AccessDenied";
import ViewToggle from "@/components/common/ViewToggle";
import PrintHeader from "@/components/print/PrintHeader";
import PrintPreviewDialog from "@/components/print/PrintPreviewDialog";
import PrintSignOff from "@/components/print/PrintSignOff";
import ScheduleGrid from "@/components/timetable/ScheduleGrid";
import { useCommand } from "@/hooks/useCommand";
import { useRevision } from "@/hooks/useRevisions";
import { buildHeatmap, filterEntriesBySlot } from "@/lib/heatmap";
import { INSTITUTION } from "@/lib/institution";
import { usePortalAuth } from "@/lib/PortalAuthContext";
import { canReschedule } from "@/lib/reschedule-rules";
import { deleteEntry, listRevisions } from "@/lib/revisions-api";
import { isEditor } from "@/lib/roles";
import { STATUS, STATUS_LABELS } from "@/lib/revision-workflow";
import { formatDuration, formatExamDate } from "@/lib/timetable";
import { listVenues } from "@/lib/venues-api";
import BulkActionBar from "./BulkActionBar";
import BulkEditDialog from "./BulkEditDialog";
import ChangeSummary from "./ChangeSummary";
import EntryDialog from "./EntryDialog";
import FeedbackPanel from "./FeedbackPanel";
import LoadHeatmap from "./LoadHeatmap";
import RescheduleGrid from "./RescheduleGrid";
import RevisionActions from "./RevisionActions";
import RevisionEntriesTable from "./RevisionEntriesTable";
import RevisionStatusBadge from "./RevisionStatusBadge";
import WorkflowStepper from "./WorkflowStepper";

function formatStamp(iso) {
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

function formatPrinted(date) {
  if (!date) return "";
  return date.toLocaleString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

const termClass = "text-[10px] font-semibold uppercase tracking-[0.14em] text-muted-foreground";
const valueClass = "mt-1 text-[12.5px] text-foreground";
const secondaryButton =
  "inline-flex h-9 items-center gap-2 rounded-[4px] border border-input bg-card px-3 text-[12.5px] font-medium text-foreground transition-colors hover:bg-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-portal-accent/35 focus-visible:ring-offset-2";

export default function RevisionDetailView({ revisionId }) {
  const { role } = usePortalAuth();
  const { status, revision, apply } = useRevision(revisionId);
  const [published, setPublished] = useState(null);
  const [feedback, setFeedback] = useState(null);
  const [warnings, setWarnings] = useState([]);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [removingId, setRemovingId] = useState(null);
  const [view, setView] = useState("table");
  const [venues, setVenues] = useState([]);
  const [slotFilter, setSlotFilter] = useState(null);
  const [selectedIds, setSelectedIds] = useState(() => new Set());
  const [bulkMode, setBulkMode] = useState(null);
  const [signOff, setSignOff] = useState(false);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [printedAt, setPrintedAt] = useState("");

  useEffect(() => {
    let active = true;
    listRevisions()
      .then(({ revisions }) => {
        if (active) setPublished(revisions.find((item) => item.status === STATUS.PUBLISHED) ?? null);
      })
      .catch(() => {
        /* the summary simply stays hidden */
      });
    return () => {
      active = false;
    };
  }, [revision?.id, revision?.status]);

  useEffect(() => {
    let active = true;
    listVenues()
      .then(({ venues: rows }) => {
        if (active) setVenues(rows);
      })
      .catch(() => {
        if (active) setVenues([]);
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    setPrintedAt(formatPrinted(new Date()));
  }, [previewOpen, revision?.id]);

  // Keep the bulk selection in step with the draft: drop ids that no longer
  // exist and clear it whenever the revision leaves Draft.
  useEffect(() => {
    if (!revision) return;
    setSelectedIds((current) => {
      if (!current.size) return current;
      if (revision.status !== STATUS.DRAFT) return new Set();
      const available = new Set((revision.entries ?? []).map((entry) => entry.id));
      const next = new Set([...current].filter((id) => available.has(id)));
      return next.size === current.size ? current : next;
    });
  }, [revision]);

  useCommand("toggle-view", () =>
    setView((current) => (current === "table" ? "grid" : "table")),
  );

  if (status === "loading") return <AccessPending />;

  if (status === "missing") {
    return (
      <div className="max-w-2xl rounded-md border border-portal-rule bg-card px-6 py-10">
        <h1 className="font-heading text-[20px] font-semibold text-foreground">
          That revision no longer exists
        </h1>
        <p className="mt-2 text-[13px] leading-6 text-muted-foreground">
          It may have been replaced. Open the revision list to see what is available.
        </p>
        <Link
          to="/revisions"
          className="mt-5 inline-flex h-9 items-center gap-2 rounded-[4px] border border-input bg-card px-3 text-[12.5px] font-medium text-foreground transition-colors hover:bg-secondary"
        >
          <ArrowLeft aria-hidden="true" strokeWidth={1.8} className="h-3.5 w-3.5" />
          All revisions
        </Link>
      </div>
    );
  }

  if (!revision) {
    return (
      <div className="max-w-2xl space-y-4">
        <FeedbackPanel error={{ kind: "network", message: "The revision could not be loaded." }} />
        <Link
          to="/revisions"
          className="inline-flex h-9 items-center gap-2 rounded-[4px] border border-input bg-card px-3 text-[12.5px] font-medium text-foreground transition-colors hover:bg-secondary"
        >
          <ArrowLeft aria-hidden="true" strokeWidth={1.8} className="h-3.5 w-3.5" />
          All revisions
        </Link>
      </div>
    );
  }

  const canEdit = isEditor(role) && revision.status === STATUS.DRAFT;
  const canDrag = canReschedule(role, revision);
  const allEntries = revision.entries ?? [];
  const heatmap = buildHeatmap(allEntries, venues);
  const visibleEntries = filterEntriesBySlot(allEntries, slotFilter);

  const handleChange = (next) => {
    apply(next);
    setFeedback(null);
    setWarnings([]);
    toast.success(`Revision ${next.revision} is now ${STATUS_LABELS[next.status].toLowerCase()}.`);
  };

  const handleSaved = (next, nextWarnings = []) => {
    apply(next);
    setFeedback(null);
    setWarnings(nextWarnings);
    toast.success("Paper saved to the draft.");
  };

  const handleRescheduled = (next, nextWarnings = []) => {
    apply(next);
    setFeedback(null);
    setWarnings(nextWarnings);
    toast.success("Paper rescheduled in the draft.");
  };

  const handleRemove = async (entry) => {
    setRemovingId(entry.id);
    try {
      const { revision: next } = await deleteEntry({ revisionId, entryId: entry.id });
      apply(next);
      setFeedback(null);
      toast.success(`${entry.code} removed from the draft.`);
    } catch (error) {
      setFeedback(error);
    } finally {
      setRemovingId(null);
    }
  };

  const toggleSelect = (id) =>
    setSelectedIds((current) => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  const toggleSelectAll = () =>
    setSelectedIds((current) => {
      const ids = visibleEntries.map((entry) => entry.id);
      const all = ids.length > 0 && ids.every((id) => current.has(id));
      return all ? new Set() : new Set(ids);
    });

  const handleBulkDone = (next, nextWarnings, mode) => {
    apply(next);
    setSelectedIds(new Set());
    setFeedback(null);
    setWarnings(nextWarnings);
    const action =
      mode === "delete"
        ? "removed from"
        : mode === "venue"
          ? "moved to a new venue in"
          : "moved to a new slot in";
    toast.success(`Selected papers ${action} revision ${next.revision}.`);
  };

  return (
    <div className="space-y-5">
      <PrintHeader
        title={INSTITUTION.name}
        subtitle={`${INSTITUTION.office} · ${INSTITUTION.period}`}
        meta={[
          `Revision ${revision.revision}`,
          revision.label,
          STATUS_LABELS[revision.status],
          printedAt ? `Printed ${printedAt}` : null,
        ]}
      />

      <header className="no-print border-b border-portal-rule pb-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0">
            <p className="text-[10.5px] font-semibold uppercase tracking-[0.18em] text-portal-brass">
              Timetable revisions · Revision {revision.revision}
            </p>
            <div className="mt-2 flex flex-wrap items-center gap-2.5">
              <h1 className="font-heading text-[24px] font-semibold leading-tight tracking-tight text-foreground sm:text-[28px]">
                {revision.label}
              </h1>
              <RevisionStatusBadge status={revision.status} />
            </div>
            <p className="mt-1.5 text-[12.5px] text-muted-foreground">
              {revision.entries.length} papers
              {revision.status === STATUS.PUBLISHED ? " · visible to students" : " · not published"}
            </p>
          </div>
          <div className="flex flex-col items-start gap-2 sm:items-end">
            <div className="flex flex-wrap items-center gap-2">
              <button type="button" onClick={() => setPreviewOpen(true)} className={secondaryButton}>
                <Printer aria-hidden="true" strokeWidth={1.8} className="h-3.5 w-3.5" />
                Print preview
              </button>
              <RevisionActions
                revision={revision}
                role={role}
                onChange={handleChange}
                onError={setFeedback}
              />
            </div>
            {revision.status === STATUS.PUBLISHED ? (
              <Link
                to="/"
                className="text-[11.5px] font-medium text-portal-accent transition-colors hover:text-foreground"
              >
                View the published timetable
              </Link>
            ) : null}
          </div>
        </div>

        <dl className="mt-5 grid grid-cols-2 gap-x-8 gap-y-3 sm:grid-cols-4">
          <div>
            <dt className={termClass}>Updated</dt>
            <dd className={`numeric ${valueClass}`}>{formatStamp(revision.updatedAt)}</dd>
          </div>
          <div>
            <dt className={termClass}>Created by</dt>
            <dd className={valueClass}>{revision.createdBy ?? "-"}</dd>
          </div>
          <div>
            <dt className={termClass}>Submitted by</dt>
            <dd className={valueClass}>
              {revision.submittedBy ?? "-"}
              {revision.submittedAt ? (
                <span className="numeric block text-[11px] text-muted-foreground">
                  {formatStamp(revision.submittedAt)}
                </span>
              ) : null}
            </dd>
          </div>
          <div>
            <dt className={termClass}>
              {revision.status === STATUS.REJECTED ? "Rejected by" : "Approved by"}
            </dt>
            <dd className={valueClass}>
              {revision.status === STATUS.REJECTED
                ? revision.rejectedBy ?? "-"
                : revision.approvedBy ?? "-"}
              {revision.status === STATUS.REJECTED && revision.rejectedAt ? (
                <span className="numeric block text-[11px] text-muted-foreground">
                  {formatStamp(revision.rejectedAt)}
                </span>
              ) : null}
            </dd>
          </div>
        </dl>
      </header>

      <WorkflowStepper status={revision.status} className="no-print" />

      {revision.rejectionNote ? (
        <section
          aria-labelledby="rejection-note"
          className="no-print rounded-md border border-status-rejected/30 bg-status-rejected-soft px-4 py-3.5"
        >
          <h2
            id="rejection-note"
            className="text-[10.5px] font-semibold uppercase tracking-[0.12em] text-status-rejected"
          >
            Rejection note
          </h2>
          <p className="mt-1.5 text-[12.5px] leading-6 text-foreground/90">
            {revision.rejectionNote}
          </p>
        </section>
      ) : null}

      <FeedbackPanel error={feedback} warnings={warnings} />

      <ChangeSummary revision={revision} published={published} />

      <LoadHeatmap
        heatmap={heatmap}
        selection={slotFilter}
        onSelect={setSlotFilter}
        heading={`Exam-load heatmap · Revision ${revision.revision}`}
        caption={
          slotFilter
            ? `Filtering the papers below to ${formatExamDate(slotFilter.date)} at ${slotFilter.slot}.`
            : "Exam count and cohort load per day and time slot. Select a cell to filter the papers below."
        }
      />

      <section aria-labelledby="papers" className="space-y-3">
        <div className="no-print flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 id="papers" className="text-[13px] font-semibold text-foreground">
              Papers
            </h2>
            <p className="text-[11.5px] text-muted-foreground">
              Invigilator, cohort and notes stay internal and are never published.
            </p>
          </div>
          <div className="no-print flex flex-wrap items-center gap-2">
            <ViewToggle
              value={view}
              onChange={setView}
              label="Choose how to view the papers"
            />
            {canEdit ? (
              <button
                type="button"
                onClick={() => {
                  setEditing(null);
                  setDialogOpen(true);
                }}
                className="inline-flex h-9 items-center gap-2 rounded-[4px] bg-primary px-3.5 text-[12.5px] font-medium text-primary-foreground transition-colors hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-portal-accent/40 focus-visible:ring-offset-2"
              >
                <Plus aria-hidden="true" strokeWidth={2} className="h-3.5 w-3.5" />
                Add paper
              </button>
            ) : null}
          </div>
        </div>

        {slotFilter ? (
          <div className="no-print flex flex-wrap items-center gap-2 rounded-[4px] border border-portal-rule bg-card px-3 py-2 text-[11.5px] text-muted-foreground">
            <p className="numeric">
              Showing {visibleEntries.length} of {allEntries.length} papers on{" "}
              {formatExamDate(slotFilter.date)} at {slotFilter.slot}
            </p>
            <button
              type="button"
              onClick={() => setSlotFilter(null)}
              className="inline-flex items-center gap-1 rounded-[3px] text-[11.5px] font-medium text-portal-accent transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-portal-accent/35 focus-visible:ring-offset-1"
            >
              <X aria-hidden="true" strokeWidth={2} className="h-3 w-3" />
              Clear filter
            </button>
          </div>
        ) : null}

        {view === "grid" ? (
          canDrag ? (
            <RescheduleGrid
              entries={visibleEntries}
              venues={venues}
              revisionId={revisionId}
              canDrag={canDrag}
              onSaved={handleRescheduled}
              onError={setFeedback}
              emptyMessage={slotFilter ? "No papers in this slot." : "No papers in this revision yet."}
            />
          ) : (
            <ScheduleGrid
              entries={visibleEntries.map((entry) => ({
                key: entry.id,
                code: entry.code,
                title: entry.title,
                date: entry.date,
                startTime: entry.startTime,
                time: `${entry.startTime} - ${entry.endTime}`,
                duration: formatDuration(entry.durationMins),
                venue: entry.venue,
                meta: entry.cohort ? `Cohort ${entry.cohort}` : null,
              }))}
              caption={`Papers in revision ${revision.revision} on a time-slot grid.`}
              emptyMessage={slotFilter ? "No papers in this slot." : "No papers in this revision yet."}
            />
          )
        ) : (
          <RevisionEntriesTable
            revision={{ ...revision, entries: visibleEntries }}
            canEdit={canEdit}
            selectable={canEdit}
            selectedIds={selectedIds}
            onToggleSelect={toggleSelect}
            onToggleAll={toggleSelectAll}
            onEdit={(entry) => {
              setEditing(entry);
              setDialogOpen(true);
            }}
            onRemove={handleRemove}
            removingId={removingId}
          />
        )}
      </section>

      <BulkActionBar
        count={canEdit ? selectedIds.size : 0}
        onAction={(mode) => setBulkMode(mode)}
        onClear={() => setSelectedIds(new Set())}
      />

      <BulkEditDialog
        open={Boolean(bulkMode)}
        onOpenChange={(open) => {
          if (!open) setBulkMode(null);
        }}
        mode={bulkMode ?? "venue"}
        revisionId={revisionId}
        entryIds={[...selectedIds]}
        venues={venues}
        onDone={handleBulkDone}
        onError={setFeedback}
      />

      <EntryDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        revisionId={revisionId}
        entry={editing}
        onSaved={handleSaved}
        onError={setFeedback}
      />

      <PrintPreviewDialog
        open={previewOpen}
        onOpenChange={setPreviewOpen}
        revision={revision}
        signOff={signOff}
        onSignOffChange={setSignOff}
        printedAt={printedAt}
      />

      {signOff && revision.status === STATUS.DRAFT ? <PrintSignOff /> : null}
    </div>
  );
}