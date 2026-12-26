import { useEffect, useMemo, useState } from "react";
import { AlertTriangle, Loader2 } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import Field, {
  inputClass,
  primaryButtonClass,
  secondaryButtonClass,
} from "@/components/common/FormField";
import FeedbackPanel from "@/components/revisions/FeedbackPanel";
import {
  DEFAULT_INVIGILATOR_ROLE,
  DUTY_STATUS,
  DUTY_STATUS_OPTIONS,
  INVIGILATOR_ROLES,
  clashesForAssignment,
  updateDuty,
} from "@/lib/invigilation-api";
import { formatExamDate } from "@/lib/timetable";

const BLANK = { invigilator: "", role: DEFAULT_INVIGILATOR_ROLE, status: DUTY_STATUS.UNASSIGNED };

/**
 * Assign or update the invigilator on one duty. A candidate who is already
 * booked for an overlapping paper is flagged live, and the clash stays on the
 * register after saving until it is resolved.
 */
export default function AssignDutyDialog({
  open,
  onOpenChange,
  duty,
  duties = [],
  invigilators = [],
  onSaved,
}) {
  const [values, setValues] = useState(BLANK);
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!open || !duty) return;
    const assigned = Boolean(duty.invigilator);
    setValues({
      invigilator: duty.invigilator ?? "",
      role: duty.invigilatorRole || DEFAULT_INVIGILATOR_ROLE,
      status: assigned
        ? duty.status === DUTY_STATUS.CONFIRMED
          ? DUTY_STATUS.CONFIRMED
          : DUTY_STATUS.PENDING
        : DUTY_STATUS.UNASSIGNED,
    });
    setError(null);
  }, [open, duty]);

  const previewClashes = useMemo(
    () => (duty ? clashesForAssignment(duty, values.invigilator, duties) : []),
    [duty, values.invigilator, duties],
  );

  const handleInvigilator = (event) => {
    const next = event.target.value;
    setValues((current) => ({
      ...current,
      invigilator: next,
      status: next
        ? current.status === DUTY_STATUS.UNASSIGNED
          ? DUTY_STATUS.PENDING
          : current.status
        : DUTY_STATUS.UNASSIGNED,
    }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (!duty) return;
    setBusy(true);
    setError(null);
    try {
      const { duties: nextDuties, warnings } = await updateDuty({
        id: duty.id,
        invigilator: values.invigilator,
        role: values.invigilator ? values.role : "",
        status: values.invigilator ? values.status : DUTY_STATUS.UNASSIGNED,
      });
      onSaved?.(nextDuties, warnings);
      onOpenChange(false);
    } catch (submitError) {
      setError(
        submitError?.fields
          ? submitError
          : {
              kind: "validation",
              message: submitError?.message ?? "The duty could not be updated.",
            },
      );
    } finally {
      setBusy(false);
    }
  };

  const assigned = Boolean(values.invigilator);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[92dvh] max-w-xl gap-0 overflow-y-auto p-0">
        {duty ? (
          <>
            <div className="border-b border-portal-rule px-5 py-4">
              <DialogHeader className="space-y-1">
                <DialogTitle className="font-heading text-[18px] font-semibold">
                  {duty.invigilator ? "Update invigilator" : "Assign invigilator"}
                </DialogTitle>
                <DialogDescription className="text-[12px] leading-5">
                  {duty.code} · {duty.title}
                </DialogDescription>
              </DialogHeader>
              <p className="numeric mt-2 text-[11.5px] text-muted-foreground">
                {formatExamDate(duty.date)} · {duty.startTime} - {duty.endTime} · {duty.venue}
              </p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4 px-5 py-4">
              <FeedbackPanel error={error} />

              <Field id="duty-invigilator" label="Invigilator" error={error?.fields?.invigilator}>
                <select
                  id="duty-invigilator"
                  value={values.invigilator}
                  onChange={handleInvigilator}
                  className={inputClass}
                >
                  <option value="">Unassigned</option>
                  {invigilators.map((person) => (
                    <option key={person.id} value={person.name}>
                      {person.name}
                    </option>
                  ))}
                </select>
              </Field>

              <div className="grid gap-3 sm:grid-cols-2">
                <Field id="duty-role" label="Duty role" error={error?.fields?.role}>
                  <select
                    id="duty-role"
                    value={values.role}
                    onChange={(event) =>
                      setValues((current) => ({ ...current, role: event.target.value }))
                    }
                    disabled={!assigned}
                    className={`${inputClass} disabled:opacity-60`}
                  >
                    {INVIGILATOR_ROLES.map((option) => (
                      <option key={option.id} value={option.id}>
                        {option.label}
                      </option>
                    ))}
                  </select>
                </Field>
                <Field
                  id="duty-status"
                  label="Status"
                  error={error?.fields?.status}
                  hint={
                    assigned
                      ? "Pending means the invigilator has been invited but not yet confirmed."
                      : "Choose an invigilator to set a status."
                  }
                >
                  <select
                    id="duty-status"
                    value={assigned ? values.status : DUTY_STATUS.UNASSIGNED}
                    onChange={(event) =>
                      setValues((current) => ({ ...current, status: event.target.value }))
                    }
                    disabled={!assigned}
                    className={`${inputClass} disabled:opacity-60`}
                  >
                    {assigned ? (
                      DUTY_STATUS_OPTIONS.filter(
                        (option) => option.id !== DUTY_STATUS.UNASSIGNED,
                      ).map((option) => (
                        <option key={option.id} value={option.id}>
                          {option.label}
                        </option>
                      ))
                    ) : (
                      <option value={DUTY_STATUS.UNASSIGNED}>Unassigned</option>
                    )}
                  </select>
                </Field>
              </div>

              {previewClashes.length ? (
                <div
                  role="status"
                  className="rounded-md border border-status-pending/30 bg-status-pending-soft px-3 py-2.5"
                >
                  <p className="flex items-center gap-1.5 text-[11.5px] font-semibold text-status-pending">
                    <AlertTriangle aria-hidden="true" strokeWidth={1.9} className="h-3.5 w-3.5 shrink-0" />
                    This assignment creates a time clash
                  </p>
                  <ul className="mt-1 space-y-1">
                    {previewClashes.map((clash, index) => (
                      <li
                        key={`${clash.dutyIds.join("-")}-${index}`}
                        className="text-[11.5px] leading-5 text-foreground/90"
                      >
                        {clash.message}
                      </li>
                    ))}
                  </ul>
                  <p className="mt-1 text-[11px] leading-4 text-muted-foreground">
                    You can still save. The clash stays flagged on both duties until it is resolved.
                  </p>
                </div>
              ) : null}

              <DialogFooter className="gap-2 border-t border-portal-rule pt-4">
                <button
                  type="button"
                  onClick={() => onOpenChange(false)}
                  className={secondaryButtonClass}
                >
                  Cancel
                </button>
                <button type="submit" disabled={busy} className={primaryButtonClass}>
                  {busy ? (
                    <Loader2 aria-hidden="true" strokeWidth={1.9} className="h-3.5 w-3.5 animate-spin" />
                  ) : null}
                  {duty.invigilator ? "Save assignment" : "Assign invigilator"}
                </button>
              </DialogFooter>
            </form>
          </>
        ) : null}
      </DialogContent>
    </Dialog>
  );
}