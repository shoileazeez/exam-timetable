import { useCallback, useEffect, useMemo, useState } from "react";
import { useLocation, useNavigate, useSearch } from "@tanstack/react-router";
import { Loader2, Plus, X } from "lucide-react";
import { AccessPending } from "@/components/auth/AccessDenied";
import ExamLoadChart from "@/components/charts/ExamLoadChart";
import VenueCapacityChart from "@/components/charts/VenueCapacityChart";
import { useCommand } from "@/hooks/useCommand";
import { useRevisionList } from "@/hooks/useRevisions";
import { buildHeatmap, hasClashOrOverCapacity, hasEntryInSlot } from "@/lib/heatmap";
import { usePortalAuth } from "@/lib/PortalAuthContext";
import { createRevision } from "@/lib/revisions-api";
import { STATUS, STATUS_LABELS } from "@/lib/revision-workflow";
import { isEditor } from "@/lib/roles";
import { formatExamDate } from "@/lib/timetable";
import { listVenues } from "@/lib/venues-api";
import ApprovalDiffCard from "./ApprovalDiffCard";
import FeedbackPanel from "./FeedbackPanel";
import LoadHeatmap from "./LoadHeatmap";
import RevisionQueue from "./RevisionQueue";
import WorkflowStepper from "./WorkflowStepper";

const COPY = {
  all: {
    eyebrow: "Planning · Timetable revisions",
    title: "Timetable revisions",
    summary:
      "Every revision in the workflow. The Examinations Office drafts and submits; heads of department and the dean approve or reject.",
    empty: "No revisions yet.",
  },
  approvals: {
    eyebrow: "Governance · Approvals queue",
    title: "Approvals queue",
    summary:
      "Revisions waiting for sign-off. Publishing switches the public timetable immediately; rejecting requires a note for the Examinations Office.",
    empty: "Nothing is waiting for approval.",
  },
};

export default function RevisionsQueuePage({ mode = "all" }) {
  const copy = COPY[mode] ?? COPY.all;
  const { role } = usePortalAuth();
  const { status, revisions, error, reload } = useRevisionList();
  const [creating, setCreating] = useState(false);
  const [failure, setFailure] = useState(null);
  const [venues, setVenues] = useState([]);
  const [slotSelection, setSlotSelection] = useState(null);
  const navigate = useNavigate();
  const location = useLocation();
  const search = useSearch({ strict: false });
  const clashOnly = Boolean(search?.clashes);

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

  const published = revisions.find((item) => item.status === STATUS.PUBLISHED) ?? null;
  const visible = useMemo(
    () =>
      mode === "approvals"
        ? revisions.filter((item) => item.status === STATUS.PENDING)
        : revisions,
    [mode, revisions],
  );

  const activeRevision = useMemo(() => {
    const drafts = visible.filter((item) => item.status === STATUS.DRAFT);
    const candidates = drafts.length ? drafts : visible;
    return [...candidates].sort((a, b) => b.revision - a.revision)[0] ?? null;
  }, [visible]);

  const activeEntries = useMemo(() => activeRevision?.entries ?? [], [activeRevision]);

  const heatmap = useMemo(() => buildHeatmap(activeEntries, venues), [activeEntries, venues]);

  const filtered = useMemo(
    () =>
      visible.filter((revision) => {
        if (clashOnly && !hasClashOrOverCapacity(revision.entries ?? [], venues)) return false;
        if (!hasEntryInSlot(revision.entries ?? [], slotSelection)) return false;
        return true;
      }),
    [visible, clashOnly, slotSelection, venues],
  );

  const handleCreate = useCallback(async () => {
    setCreating(true);
    setFailure(null);
    try {
      const { revision } = await createRevision();
      navigate({ to: "/revisions/$revisionId", params: { revisionId: revision.id } });
    } catch (createError) {
      setFailure(createError);
    } finally {
      setCreating(false);
    }
  }, [navigate]);

  useCommand(
    "create-draft",
    () => {
      if (isEditor(role) && !creating) handleCreate();
    },
    { consumePending: true },
  );

  const filtersActive = Boolean(slotSelection || clashOnly);

  const clearFilters = () => {
    setSlotSelection(null);
    if (clashOnly) navigate({ to: location.pathname, search: {} });
  };

  return (
    <div className="space-y-5">
      <header className="flex flex-wrap items-start justify-between gap-4 border-b border-portal-rule pb-5">
        <div className="min-w-0 max-w-2xl">
          <p className="text-[10.5px] font-semibold uppercase tracking-[0.18em] text-portal-brass">
            {copy.eyebrow}
          </p>
          <h1 className="mt-2 font-heading text-[26px] font-semibold leading-tight tracking-tight text-foreground sm:text-[30px]">
            {copy.title}
          </h1>
          <p className="mt-2 text-[13px] leading-6 text-muted-foreground">{copy.summary}</p>
        </div>

        {isEditor(role) ? (
          <button
            type="button"
            onClick={handleCreate}
            disabled={creating}
            className="inline-flex h-9 items-center gap-2 rounded-[4px] bg-primary px-3.5 text-[12.5px] font-medium text-primary-foreground transition-colors hover:bg-primary/90 disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-portal-accent/40 focus-visible:ring-offset-2"
          >
            {creating ? (
              <Loader2 aria-hidden="true" strokeWidth={1.9} className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Plus aria-hidden="true" strokeWidth={2} className="h-3.5 w-3.5" />
            )}
            New draft revision
          </button>
        ) : null}
      </header>

      <LoadHeatmap
        heatmap={heatmap}
        selection={slotSelection}
        onSelect={setSlotSelection}
        caption={
          activeRevision
            ? `Revision ${activeRevision.revision} (${STATUS_LABELS[
                activeRevision.status
              ].toLowerCase()}) · ${activeRevision.entries.length} papers`
            : undefined
        }
      />

      {activeRevision ? (
        <div className="grid gap-4 xl:grid-cols-2">
          <ExamLoadChart entries={activeEntries} venues={venues} />
          <VenueCapacityChart venues={venues} entries={activeEntries} />
        </div>
      ) : null}

      <WorkflowStepper className="no-print" />

      <FeedbackPanel error={failure} />

      {status === "loading" ? (
        <AccessPending />
      ) : status === "error" ? (
        <div className="space-y-3">
          <FeedbackPanel
            error={error ?? { kind: "network", message: "The revisions could not be loaded." }}
          />
          <button
            type="button"
            onClick={reload}
            className="inline-flex h-9 items-center rounded-[4px] bg-primary px-3.5 text-[12.5px] font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            Try again
          </button>
        </div>
      ) : (
        <>
          {filtersActive ? (
            <div className="flex flex-wrap items-center gap-2 rounded-[4px] border border-portal-rule bg-card px-3 py-2 text-[11.5px] text-muted-foreground">
              <p className="numeric">
                Showing {filtered.length} of {visible.length}{" "}
                {visible.length === 1 ? "revision" : "revisions"}
                {slotSelection
                  ? ` with papers on ${formatExamDate(slotSelection.date)} at ${slotSelection.slot}`
                  : ""}
                {clashOnly
                  ? `${slotSelection ? " and" : " with"} venue clashes or over-capacity papers`
                  : ""}
              </p>
              <button
                type="button"
                onClick={clearFilters}
                className="inline-flex items-center gap-1 rounded-[3px] text-[11.5px] font-medium text-portal-accent transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-portal-accent/35 focus-visible:ring-offset-1"
              >
                <X aria-hidden="true" strokeWidth={2} className="h-3 w-3" />
                Clear filters
              </button>
            </div>
          ) : null}

          {published ? (
            <p className="numeric text-[11.5px] text-muted-foreground">
              Published revision {published.revision} · {published.entries.length} papers ·{" "}
              {filtered.length} {filtered.length === 1 ? "revision" : "revisions"} in this list
            </p>
          ) : null}

          {mode === "approvals" && filtered.length > 0 ? (
            <section aria-labelledby="pending-comparison" className="space-y-3">
              <h2 id="pending-comparison" className="text-[13px] font-semibold text-foreground">
                Before and after
              </h2>
              <div className="space-y-3">
                {filtered.map((revision) => (
                  <ApprovalDiffCard
                    key={revision.id}
                    revision={revision}
                    published={published}
                  />
                ))}
              </div>
            </section>
          ) : null}

          <RevisionQueue
            revisions={filtered}
            publishedRevision={published}
            emptyMessage={filtersActive ? "No revisions match this filter." : copy.empty}
          />
        </>
      )}
    </div>
  );
}