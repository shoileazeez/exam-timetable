import { useCallback, useEffect, useState } from "react";
import { Plus } from "lucide-react";
import { toast } from "sonner";
import { AccessPending } from "@/components/auth/AccessDenied";
import ModuleHeader from "@/components/common/ModuleHeader";
import { primaryButtonClass } from "@/components/common/FormField";
import FeedbackPanel from "@/components/revisions/FeedbackPanel";
import { listMilestones, todayIso } from "@/lib/calendar-api";
import { INSTITUTION } from "@/lib/institution";
import { usePortalAuth } from "@/lib/PortalAuthContext";
import { canEditCalendar } from "@/lib/roles";
import CalendarTimeline from "./CalendarTimeline";
import MilestoneDialog from "./MilestoneDialog";

export default function CalendarPage() {
  const { role } = usePortalAuth();
  const canEdit = canEditCalendar(role);
  const [state, setState] = useState({ status: "loading", milestones: [], error: null });
  const [feedback, setFeedback] = useState(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState(null);

  const load = useCallback(async () => {
    setState((current) => ({ ...current, status: "loading", error: null }));
    try {
      const { milestones } = await listMilestones();
      setState({ status: "ready", milestones, error: null });
    } catch (error) {
      setState({ status: "error", milestones: [], error });
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const handleSaved = (milestones) => {
    setState({ status: "ready", milestones, error: null });
    setFeedback(null);
    toast.success("Academic calendar updated.");
  };

  const today = todayIso();

  return (
    <div className="space-y-5">
      <ModuleHeader
        eyebrow="Public register · Academic calendar"
        title="Academic calendar"
        summary="Key examination session dates: semester start and end, drafting and approval deadlines, the examination period and publication."
      >
        {canEdit ? (
          <button
            type="button"
            onClick={() => {
              setEditing(null);
              setDialogOpen(true);
            }}
            className={primaryButtonClass}
          >
            <Plus aria-hidden="true" strokeWidth={2} className="h-3.5 w-3.5" />
            Add milestone
          </button>
        ) : null}
      </ModuleHeader>

      <FeedbackPanel error={feedback} />

      {state.status === "loading" ? (
        <AccessPending />
      ) : state.status === "error" ? (
        <div className="space-y-3">
          <FeedbackPanel
            error={state.error ?? { kind: "network", message: "The calendar could not be loaded." }}
          />
          <button type="button" onClick={load} className={primaryButtonClass}>
            Try again
          </button>
        </div>
      ) : (
        <>
          <p className="numeric text-[11.5px] text-muted-foreground">
            {state.milestones.length} milestones · {INSTITUTION.period}
          </p>
          <CalendarTimeline
            milestones={state.milestones}
            today={today}
            onEdit={
              canEdit
                ? (milestone) => {
                    setEditing(milestone);
                    setDialogOpen(true);
                  }
                : null
            }
          />
        </>
      )}

      {canEdit ? (
        <MilestoneDialog
          open={dialogOpen}
          onOpenChange={setDialogOpen}
          milestone={editing}
          onSaved={handleSaved}
          onError={setFeedback}
        />
      ) : null}
    </div>
  );
}