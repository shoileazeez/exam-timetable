import { useCallback, useEffect, useMemo, useState } from "react";
import { Search } from "lucide-react";
import { toast } from "sonner";
import { AccessPending } from "@/components/auth/AccessDenied";
import ModuleHeader from "@/components/common/ModuleHeader";
import { inputClass, primaryButtonClass } from "@/components/common/FormField";
import FeedbackPanel from "@/components/revisions/FeedbackPanel";
import {
  DUTY_STATUS_OPTIONS,
  clashIdsFor,
  filterDuties,
  findInvigilatorClashes,
  listDuties,
  listInvigilators,
  sortDuties,
} from "@/lib/invigilation-api";
import { usePortalAuth } from "@/lib/PortalAuthContext";
import { canManageInvigilation } from "@/lib/roles";
import AssignDutyDialog from "./AssignDutyDialog";
import DutyClashBanner from "./DutyClashBanner";
import DutySummary from "./DutySummary";
import DutyTable from "./DutyTable";

/**
 * Invigilation duties: assigned invigilators for every published paper, with
 * duty role, confirmation status and clash flags. The Examinations Office can
 * assign or update invigilators; invigilators get the read-only view.
 */
export default function InvigilationPage() {
  const { role } = usePortalAuth();
  const canEdit = canManageInvigilation(role);

  const [state, setState] = useState({
    status: "loading",
    duties: [],
    invigilators: [],
    error: null,
  });
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [editing, setEditing] = useState(null);
  const [dialogOpen, setDialogOpen] = useState(false);

  const load = useCallback(async () => {
    setState((current) => ({ ...current, status: "loading", error: null }));
    try {
      const [{ duties }, { invigilators }] = await Promise.all([listDuties(), listInvigilators()]);
      setState({ status: "ready", duties, invigilators, error: null });
    } catch (error) {
      setState({ status: "error", duties: [], invigilators: [], error });
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const clashes = useMemo(() => findInvigilatorClashes(state.duties), [state.duties]);
  const clashIds = useMemo(() => clashIdsFor(clashes), [clashes]);
  const counts = useMemo(
    () => ({
      total: state.duties.length,
      confirmed: state.duties.filter((duty) => duty.status === "confirmed").length,
      pending: state.duties.filter((duty) => duty.status === "pending").length,
      unassigned: state.duties.filter((duty) => duty.status === "unassigned").length,
    }),
    [state.duties],
  );
  const rows = useMemo(
    () => sortDuties(filterDuties(state.duties, { query, status: statusFilter })),
    [state.duties, query, statusFilter],
  );

  const openEdit = (duty) => {
    setEditing(duty);
    setDialogOpen(true);
  };

  const handleSaved = (duties) => {
    setState((current) => ({ ...current, status: "ready", duties, error: null }));
    const saved = editing;
    const involved = findInvigilatorClashes(duties).some((clash) =>
      saved ? clash.dutyIds.includes(saved.id) : true,
    );
    if (involved) {
      toast.warning(`${saved?.code ?? "Duty"} saved with a time clash flagged.`);
    } else {
      toast.success("Invigilation duty updated.");
    }
  };

  return (
    <div className="space-y-5">
      <ModuleHeader
        eyebrow="Planning · Invigilation"
        title="Invigilation duties"
        summary="Invigilators assigned to every published examination paper, with their duty role and confirmation status. Overlapping bookings for the same invigilator are flagged as time clashes."
      />

      {state.status === "loading" ? (
        <AccessPending />
      ) : state.status === "error" ? (
        <div className="space-y-3">
          <FeedbackPanel
            error={
              state.error ?? {
                kind: "network",
                message: "The invigilation duties could not be loaded.",
              }
            }
          />
          <button type="button" onClick={load} className={primaryButtonClass}>
            Try again
          </button>
        </div>
      ) : (
        <>
          <DutySummary counts={counts} clashCount={clashes.length} />
          <DutyClashBanner clashes={clashes} />

          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <div className="relative min-w-0 flex-1">
              <Search
                aria-hidden="true"
                strokeWidth={1.8}
                className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground"
              />
              <input
                type="search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Search course, venue or invigilator"
                aria-label="Search invigilation duties"
                className={`${inputClass} pl-8`}
              />
            </div>
            <select
              aria-label="Filter by duty status"
              value={statusFilter}
              onChange={(event) => setStatusFilter(event.target.value)}
              className={`${inputClass} sm:w-[190px]`}
            >
              <option value="all">All statuses</option>
              {DUTY_STATUS_OPTIONS.map((option) => (
                <option key={option.id} value={option.id}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>

          <p className="numeric text-[11.5px] text-muted-foreground">
            Showing {rows.length} of {state.duties.length}{" "}
            {state.duties.length === 1 ? "paper" : "papers"}
            {clashes.length
              ? ` · ${clashIds.size} ${clashIds.size === 1 ? "duty" : "duties"} with a clash`
              : " · no invigilator clashes"}
            {canEdit ? "" : " · read-only for your role"}
          </p>

          <DutyTable duties={rows} clashes={clashes} canEdit={canEdit} onEdit={openEdit} />
        </>
      )}

      <AssignDutyDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        duty={editing}
        duties={state.duties}
        invigilators={state.invigilators}
        onSaved={handleSaved}
      />
    </div>
  );
}