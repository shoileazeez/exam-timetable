import { useCallback, useEffect, useMemo, useState } from "react";
import { Pencil, Plus, Search, TriangleAlert, X } from "lucide-react";
import { toast } from "sonner";
import { AccessPending } from "@/components/auth/AccessDenied";
import ModuleHeader from "@/components/common/ModuleHeader";
import { inputClass, primaryButtonClass } from "@/components/common/FormField";
import OfferingsBreakdownChart from "@/components/charts/OfferingsBreakdownChart";
import FeedbackPanel from "@/components/revisions/FeedbackPanel";
import {
  LEVELS,
  departmentsOf,
  filterOfferings,
  listOfferings,
  missingFromRevision,
} from "@/lib/offerings-api";
import { getWorkingRevision } from "@/lib/revisions-api";
import { formatDuration } from "@/lib/timetable";
import OfferingDialog from "./OfferingDialog";

const TH =
  "px-2.5 py-2.5 text-[10px] font-semibold uppercase leading-tight tracking-[0.1em] text-muted-foreground";
const TERM = "text-[9.5px] font-semibold uppercase tracking-[0.1em] text-muted-foreground";

function DraftBadge({ revision, isMissing }) {
  if (!revision) return <span className="text-[11.5px] text-muted-foreground">-</span>;
  if (isMissing) {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-[3px] border border-status-pending/25 bg-status-pending-soft px-1.5 py-[1px] text-[10px] font-semibold uppercase tracking-[0.08em] text-status-pending">
        <TriangleAlert aria-hidden="true" strokeWidth={1.9} className="h-3 w-3" />
        Missing
      </span>
    );
  }
  return (
    <span className="inline-flex items-center rounded-[3px] border border-status-published/25 bg-status-published-soft px-1.5 py-[1px] text-[10px] font-semibold uppercase tracking-[0.08em] text-status-published">
      In draft
    </span>
  );
}

function EditButton({ offering, onEdit }) {
  return (
    <button
      type="button"
      onClick={() => onEdit(offering)}
      aria-label={`Edit ${offering.code}`}
      className="grid h-7 w-7 shrink-0 place-items-center rounded-[3px] text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-portal-accent/35"
    >
      <Pencil aria-hidden="true" strokeWidth={1.8} className="h-3.5 w-3.5" />
    </button>
  );
}

export default function OfferingsPage() {
  const [state, setState] = useState({ status: "loading", offerings: [], error: null });
  const [revision, setRevision] = useState(null);
  const [feedback, setFeedback] = useState(null);
  const [query, setQuery] = useState("");
  const [department, setDepartment] = useState("");
  const [level, setLevel] = useState("");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState(null);

  const load = useCallback(async () => {
    setState((current) => ({ ...current, status: "loading", error: null }));
    try {
      const [{ offerings }, working] = await Promise.all([
        listOfferings(),
        getWorkingRevision().catch(() => null),
      ]);
      setState({ status: "ready", offerings, error: null });
      setRevision(working);
    } catch (error) {
      setState({ status: "error", offerings: [], error });
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const departments = useMemo(() => departmentsOf(state.offerings), [state.offerings]);
  const visible = useMemo(
    () => filterOfferings(state.offerings, { query, department, level }),
    [state.offerings, query, department, level],
  );
  const missing = useMemo(
    () => missingFromRevision(state.offerings, revision),
    [state.offerings, revision],
  );
  const missingCodes = useMemo(() => new Set(missing.map((item) => item.code)), [missing]);

  const handleSaved = (offerings) => {
    setState({ status: "ready", offerings, error: null });
    setFeedback(null);
    toast.success("Course offerings updated.");
  };

  const openEdit = (offering) => {
    setEditing(offering);
    setDialogOpen(true);
  };

  return (
    <div className="space-y-5">
      <ModuleHeader
        eyebrow="Planning · Course offerings"
        title="Course offerings"
        summary="The master list of examinable courses with cohort size, duration and default invigilator. Courses with no paper in the current draft revision are flagged."
      >
        <button
          type="button"
          onClick={() => {
            setEditing(null);
            setDialogOpen(true);
          }}
          className={primaryButtonClass}
        >
          <Plus aria-hidden="true" strokeWidth={2} className="h-3.5 w-3.5" />
          Add course
        </button>
      </ModuleHeader>

      <FeedbackPanel error={feedback} />

      {state.status === "loading" ? (
        <AccessPending />
      ) : state.status === "error" ? (
        <div className="space-y-3">
          <FeedbackPanel
            error={state.error ?? { kind: "network", message: "The courses could not be loaded." }}
          />
          <button type="button" onClick={load} className={primaryButtonClass}>
            Try again
          </button>
        </div>
      ) : (
        <>
          <div className="no-print flex flex-col gap-2 sm:flex-row sm:items-center">
            <div className="relative w-full sm:max-w-[280px]">
              <Search
                aria-hidden="true"
                strokeWidth={1.7}
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
              />
              <input
                type="search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Search code or title"
                aria-label="Search course offerings"
                className="h-9 w-full rounded-[4px] border border-input bg-card pl-9 pr-9 text-[13px] text-foreground placeholder:text-muted-foreground/80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-portal-accent/35 focus-visible:ring-offset-1 focus-visible:ring-offset-background"
              />
              {query ? (
                <button
                  type="button"
                  onClick={() => setQuery("")}
                  aria-label="Clear course search"
                  className="absolute right-2 top-1/2 grid h-6 w-6 -translate-y-1/2 place-items-center rounded-[3px] text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
                >
                  <X aria-hidden="true" strokeWidth={2} className="h-3.5 w-3.5" />
                </button>
              ) : null}
            </div>

            <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap">
              <select
                value={department}
                onChange={(event) => setDepartment(event.target.value)}
                aria-label="Filter by department"
                className={`${inputClass} w-full sm:w-auto sm:min-w-[170px]`}
              >
                <option value="">All departments</option>
                {departments.map((name) => (
                  <option key={name} value={name}>
                    {name}
                  </option>
                ))}
              </select>

              <select
                value={level}
                onChange={(event) => setLevel(event.target.value)}
                aria-label="Filter by level"
                className={`${inputClass} w-full sm:w-auto sm:min-w-[120px]`}
              >
                <option value="">All levels</option>
                {LEVELS.map((item) => (
                  <option key={item} value={item}>
                    Level {item}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <p className="numeric text-[11.5px] text-muted-foreground">
            {visible.length} of {state.offerings.length} courses
            {revision
              ? ` · ${missing.length} missing from revision ${revision.revision}${revision.status === "draft" ? " (draft)" : ""}`
              : ""}
          </p>

          <OfferingsBreakdownChart offerings={state.offerings} missingCodes={missingCodes} />

          <div
            data-view="table"
            className="hidden overflow-hidden rounded-md border border-portal-rule bg-card xl:block"
          >
            <table className="w-full table-fixed border-collapse text-left align-top text-[12px]">
              <caption className="sr-only">
                Examinable courses with department, level, cohort size, duration and default
                invigilator.
              </caption>
              <colgroup>
                <col className="w-[8%]" />
                <col />
                <col className="w-[14%]" />
                <col className="w-[6%]" />
                <col className="w-[7%]" />
                <col className="w-[8%]" />
                <col className="w-[13%]" />
                <col className="w-[11%]" />
                <col className="w-[44px]" />
              </colgroup>
              <thead>
                <tr className="border-b border-portal-rule bg-secondary/60">
                  <th scope="col" className={TH}>
                    Code
                  </th>
                  <th scope="col" className={TH}>
                    Course title
                  </th>
                  <th scope="col" className={TH}>
                    Department
                  </th>
                  <th scope="col" className={TH}>
                    Level
                  </th>
                  <th scope="col" className={TH}>
                    Cohort
                  </th>
                  <th scope="col" className={TH}>
                    Duration
                  </th>
                  <th scope="col" className={TH}>
                    Default invigilator
                  </th>
                  <th scope="col" className={TH}>
                    Current draft
                  </th>
                  <th scope="col" className="px-2 py-2.5">
                    <span className="sr-only">Actions</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {visible.length === 0 ? (
                  <tr>
                    <td
                      colSpan={9}
                      className="px-4 py-10 text-center text-[12.5px] text-muted-foreground"
                    >
                      No courses match these filters.
                    </td>
                  </tr>
                ) : (
                  visible.map((offering) => {
                    const isMissing = revision && missingCodes.has(offering.code);
                    return (
                      <tr
                        key={offering.id}
                        className="border-b border-portal-rule/60 transition-colors last:border-b-0 hover:bg-secondary/30"
                      >
                        <td className="break-words px-2.5 py-2.5 font-mono text-[11.5px] font-medium text-portal-accent">
                          {offering.code}
                        </td>
                        <td className="break-words px-2.5 py-2.5 text-foreground">
                          {offering.title}
                        </td>
                        <td className="break-words px-2.5 py-2.5 text-foreground/90">
                          {offering.department}
                        </td>
                        <td className="numeric px-2.5 py-2.5 text-foreground/90">
                          {offering.level}
                        </td>
                        <td className="numeric px-2.5 py-2.5 text-foreground/90">
                          {offering.cohortSize}
                        </td>
                        <td className="numeric px-2.5 py-2.5 text-foreground/90">
                          {formatDuration(offering.examDurationMins) || "-"}
                        </td>
                        <td className="break-words px-2.5 py-2.5 text-foreground/90">
                          {offering.defaultInvigilator}
                        </td>
                        <td className="px-2.5 py-2.5">
                          <DraftBadge revision={revision} isMissing={isMissing} />
                        </td>
                        <td className="px-2 py-2.5">
                          <EditButton offering={offering} onEdit={openEdit} />
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

          <ul data-view="cards" className="space-y-2 xl:hidden">
            {visible.length === 0 ? (
              <li className="rounded-md border border-portal-rule bg-card px-4 py-8 text-center text-[12.5px] text-muted-foreground">
                No courses match these filters.
              </li>
            ) : (
              visible.map((offering) => {
                const isMissing = revision && missingCodes.has(offering.code);
                return (
                  <li
                    key={offering.id}
                    className="rounded-md border border-portal-rule bg-card px-3.5 py-3"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="font-mono text-[11.5px] font-medium text-portal-accent">
                          {offering.code}
                        </p>
                        <p className="mt-0.5 break-words text-[12.5px] font-medium leading-snug text-foreground">
                          {offering.title}
                        </p>
                      </div>
                      <EditButton offering={offering} onEdit={openEdit} />
                    </div>

                    <dl className="mt-2 grid grid-cols-2 gap-x-3 gap-y-1.5 text-[11.5px]">
                      <div>
                        <dt className={TERM}>Department</dt>
                        <dd className="break-words text-foreground/90">{offering.department}</dd>
                      </div>
                      <div>
                        <dt className={TERM}>Level</dt>
                        <dd className="numeric text-foreground/90">{offering.level}</dd>
                      </div>
                      <div>
                        <dt className={TERM}>Cohort</dt>
                        <dd className="numeric text-foreground/90">{offering.cohortSize}</dd>
                      </div>
                      <div>
                        <dt className={TERM}>Duration</dt>
                        <dd className="numeric text-foreground/90">
                          {formatDuration(offering.examDurationMins) || "-"}
                        </dd>
                      </div>
                      <div className="col-span-2">
                        <dt className={TERM}>Default invigilator</dt>
                        <dd className="break-words text-foreground/90">
                          {offering.defaultInvigilator}
                        </dd>
                      </div>
                    </dl>

                    <div className="mt-2 flex flex-wrap items-center gap-2 border-t border-portal-rule/60 pt-2">
                      <span className={TERM}>Current draft</span>
                      <DraftBadge revision={revision} isMissing={isMissing} />
                    </div>
                  </li>
                );
              })
            )}
          </ul>
        </>
      )}

      <OfferingDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        offering={editing}
        onSaved={handleSaved}
        onError={setFeedback}
      />
    </div>
  );
}