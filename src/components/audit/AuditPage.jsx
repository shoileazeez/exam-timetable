import { useCallback, useEffect, useMemo, useState } from "react";
import {
  BookOpen,
  Building2,
  CalendarRange,
  CheckCircle2,
  FilePlus,
  LogIn,
  LogOut,
  Pencil,
  RotateCcw,
  Send,
  Trash2,
  X,
  XCircle,
} from "lucide-react";
import { AccessPending } from "@/components/auth/AccessDenied";
import ModuleHeader from "@/components/common/ModuleHeader";
import { inputClass, secondaryButtonClass } from "@/components/common/FormField";
import FeedbackPanel from "@/components/revisions/FeedbackPanel";
import {
  AUDIT_ACTION_OPTIONS,
  actionLabel,
  auditActors,
  filterAuditEntries,
  listAuditEntries,
} from "@/lib/audit-api";
import { roleLabel } from "@/lib/roles";
import { cn } from "@/lib/utils";

const ACTION_ICONS = {
  "auth.login": LogIn,
  "auth.logout": LogOut,
  "revision.created": FilePlus,
  "revision.paper_saved": Pencil,
  "revision.paper_removed": Trash2,
  "revision.submitted": Send,
  "revision.approved": CheckCircle2,
  "revision.rejected": XCircle,
  "revision.reopened": RotateCcw,
  "offering.saved": BookOpen,
  "venue.saved": Building2,
  "calendar.milestone_saved": CalendarRange,
};

const TONES = {
  published: "border-status-published/25 bg-status-published-soft text-status-published",
  rejected: "border-status-rejected/25 bg-status-rejected-soft text-status-rejected",
  pending: "border-status-pending/25 bg-status-pending-soft text-status-pending",
  neutral: "border-portal-rule bg-secondary text-muted-foreground",
};

function toneFor(action) {
  if (action === "revision.approved") return TONES.published;
  if (action === "revision.rejected") return TONES.rejected;
  if (action === "revision.submitted" || action === "revision.reopened") return TONES.pending;
  return TONES.neutral;
}

function formatStamp(iso) {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "-";
  return date.toLocaleString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
    timeZone: "UTC",
  });
}

const TH =
  "px-2.5 py-2.5 text-[10px] font-semibold uppercase leading-tight tracking-[0.1em] text-muted-foreground";

const EMPTY_FILTERS = { actor: "", action: "", from: "", to: "" };

function ActionBadge({ action }) {
  const Icon = ACTION_ICONS[action] ?? Pencil;
  return (
    <span
      className={cn(
        "inline-flex max-w-full items-center gap-1.5 rounded-[3px] border px-1.5 py-[1px] text-[10px] font-semibold uppercase tracking-[0.08em]",
        toneFor(action),
      )}
    >
      <Icon aria-hidden="true" strokeWidth={1.9} className="h-3 w-3 shrink-0" />
      <span className="break-words">{actionLabel(action)}</span>
    </span>
  );
}

export default function AuditPage() {
  const [state, setState] = useState({ status: "loading", entries: [], error: null });
  const [filters, setFilters] = useState(EMPTY_FILTERS);

  const load = useCallback(async () => {
    setState((current) => ({ ...current, status: "loading", error: null }));
    try {
      const { entries } = await listAuditEntries();
      setState({ status: "ready", entries, error: null });
    } catch (error) {
      setState({ status: "error", entries: [], error });
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const actors = useMemo(() => auditActors(state.entries), [state.entries]);
  const visible = useMemo(
    () => filterAuditEntries(state.entries, filters),
    [state.entries, filters],
  );
  const filtered = Object.values(filters).some(Boolean);

  const update = (key) => (event) =>
    setFilters((current) => ({ ...current, [key]: event.target.value }));

  return (
    <div className="space-y-5">
      <ModuleHeader
        eyebrow="Governance · Audit trail"
        title="Audit trail"
        summary="A chronological record of sign-ins, revision changes, approvals and rejections, and updates to courses, venues and the academic calendar. Read-only."
      />

      {state.status === "loading" ? (
        <AccessPending />
      ) : state.status === "error" ? (
        <div className="space-y-3">
          <FeedbackPanel
            error={state.error ?? { kind: "network", message: "The audit trail could not be loaded." }}
          />
          <button type="button" onClick={load} className={secondaryButtonClass}>
            Try again
          </button>
        </div>
      ) : (
        <>
          <div className="no-print flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center">
            <select
              value={filters.actor}
              onChange={update("actor")}
              aria-label="Filter by actor"
              className={`${inputClass} w-full sm:w-auto sm:min-w-[180px]`}
            >
              <option value="">All actors</option>
              {actors.map((name) => (
                <option key={name} value={name}>
                  {name}
                </option>
              ))}
            </select>

            <select
              value={filters.action}
              onChange={update("action")}
              aria-label="Filter by action"
              className={`${inputClass} w-full sm:w-auto sm:min-w-[190px]`}
            >
              <option value="">All actions</option>
              {AUDIT_ACTION_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>

            <div className="flex flex-wrap items-center gap-2">
              <label htmlFor="audit-from" className="text-[11px] text-muted-foreground">
                From
              </label>
              <input
                id="audit-from"
                type="date"
                value={filters.from}
                onChange={update("from")}
                className={`${inputClass} w-auto max-w-full`}
              />
              <label htmlFor="audit-to" className="text-[11px] text-muted-foreground">
                To
              </label>
              <input
                id="audit-to"
                type="date"
                value={filters.to}
                onChange={update("to")}
                className={`${inputClass} w-auto max-w-full`}
              />
            </div>

            {filtered ? (
              <button
                type="button"
                onClick={() => setFilters(EMPTY_FILTERS)}
                className={secondaryButtonClass}
              >
                <X aria-hidden="true" strokeWidth={1.9} className="h-3.5 w-3.5" />
                Clear filters
              </button>
            ) : null}
          </div>

          <p className="numeric text-[11.5px] text-muted-foreground">
            {visible.length} of {state.entries.length} entries · newest first · times in UTC
          </p>

          <div
            data-view="table"
            className="hidden overflow-hidden rounded-md border border-portal-rule bg-card md:block"
          >
            <table className="w-full table-fixed border-collapse text-left align-top text-[12px]">
              <caption className="sr-only">Chronological audit log of portal actions.</caption>
              <colgroup>
                <col className="w-[17%]" />
                <col className="w-[21%]" />
                <col className="w-[22%]" />
                <col />
              </colgroup>
              <thead>
                <tr className="border-b border-portal-rule bg-secondary/60">
                  <th scope="col" className={TH}>
                    When
                  </th>
                  <th scope="col" className={TH}>
                    Actor
                  </th>
                  <th scope="col" className={TH}>
                    Action
                  </th>
                  <th scope="col" className={TH}>
                    Detail
                  </th>
                </tr>
              </thead>
              <tbody>
                {visible.length === 0 ? (
                  <tr>
                    <td
                      colSpan={4}
                      className="px-4 py-10 text-center text-[12.5px] text-muted-foreground"
                    >
                      No audit entries match these filters.
                    </td>
                  </tr>
                ) : (
                  visible.map((entry) => (
                    <tr
                      key={entry.id}
                      className="border-b border-portal-rule/60 transition-colors last:border-b-0 hover:bg-secondary/30"
                    >
                      <td className="numeric px-2.5 py-2.5 text-[11.5px] text-foreground/90">
                        {formatStamp(entry.timestamp)}
                      </td>
                      <td className="break-words px-2.5 py-2.5">
                        <p className="font-medium text-foreground">{entry.actor?.name}</p>
                        <p className="text-[11px] text-muted-foreground">
                          {roleLabel(entry.actor?.role)}
                        </p>
                      </td>
                      <td className="px-2.5 py-2.5">
                        <ActionBadge action={entry.action} />
                      </td>
                      <td className="break-words px-2.5 py-2.5 text-[11.5px] leading-5 text-foreground/90">
                        {entry.summary}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          <ul data-view="cards" className="space-y-2 md:hidden">
            {visible.length === 0 ? (
              <li className="rounded-md border border-portal-rule bg-card px-4 py-8 text-center text-[12.5px] text-muted-foreground">
                No audit entries match these filters.
              </li>
            ) : (
              visible.map((entry) => (
                <li key={entry.id} className="rounded-md border border-portal-rule bg-card px-3.5 py-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <ActionBadge action={entry.action} />
                    <span className="numeric font-mono text-[10.5px] text-muted-foreground">
                      {formatStamp(entry.timestamp)}
                    </span>
                  </div>
                  <p className="mt-2 text-[12.5px] font-medium text-foreground">
                    {entry.actor?.name}
                  </p>
                  <p className="text-[11px] text-muted-foreground">
                    {roleLabel(entry.actor?.role)}
                  </p>
                  <p className="mt-1.5 break-words text-[12px] leading-5 text-foreground/90">
                    {entry.summary}
                  </p>
                </li>
              ))
            )}
          </ul>
        </>
      )}
    </div>
  );
}