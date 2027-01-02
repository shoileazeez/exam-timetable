import { useEffect, useState } from "react";
import { Loader2 } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { saveEntry } from "@/lib/revisions-api";

const BLANK = {
  code: "",
  title: "",
  date: "",
  startTime: "09:00",
  endTime: "11:00",
  venue: "",
  invigilator: "",
  cohort: "",
  notes: "",
};

const inputClass =
  "h-9 w-full rounded-[4px] border border-input bg-card px-2.5 text-[13px] text-foreground placeholder:text-muted-foreground/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-portal-accent/35 focus-visible:ring-offset-1 focus-visible:ring-offset-background";
const labelClass = "block text-[10.5px] font-semibold uppercase tracking-[0.12em] text-muted-foreground";

function Field({ id, label, error, hint, children }) {
  return (
    <div className="space-y-1">
      <label htmlFor={id} className={labelClass}>
        {label}
      </label>
      {children}
      {error ? (
        <p className="text-[11px] leading-4 text-status-rejected">{error}</p>
      ) : hint ? (
        <p className="text-[11px] leading-4 text-muted-foreground">{hint}</p>
      ) : null}
    </div>
  );
}

export default function EntryDialog({ open, onOpenChange, revisionId, entry, onSaved, onError }) {
  const [values, setValues] = useState(BLANK);
  const [fields, setFields] = useState({});
  const [formError, setFormError] = useState(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!open) return;
    setValues(
      entry
        ? {
            code: entry.code ?? "",
            title: entry.title ?? "",
            date: entry.date ?? "",
            startTime: entry.startTime ?? "09:00",
            endTime: entry.endTime ?? "11:00",
            venue: entry.venue ?? "",
            invigilator: entry.invigilator ?? "",
            cohort: entry.cohort ? String(entry.cohort) : "",
            notes: entry.notes ?? "",
          }
        : BLANK,
    );
    setFields({});
    setFormError(null);
  }, [open, entry]);

  const update = (key) => (event) =>
    setValues((current) => ({ ...current, [key]: event.target.value }));

  const handleSubmit = async (event) => {
    event.preventDefault();
    setBusy(true);
    setFields({});
    setFormError(null);
    try {
      const { revision, warnings } = await saveEntry({
        revisionId,
        entry: { ...values, id: entry?.id },
      });
      onSaved(revision, warnings);
      onOpenChange(false);
    } catch (error) {
      if (error?.fields) setFields(error.fields);
      else setFormError(error?.message ?? "The paper could not be saved.");
      onError(error);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[92dvh] max-w-2xl gap-0 overflow-y-auto p-0">
        <div className="border-b border-portal-rule px-5 py-4">
          <DialogHeader className="space-y-1">
            <DialogTitle className="font-heading text-[18px] font-semibold">
              {entry ? `Edit ${entry.code}` : "Add a paper"}
            </DialogTitle>
            <DialogDescription className="text-[12px] leading-5">
              Only the Examinations Office can see these fields. Students see the course code,
              title, date, time, duration and venue once the revision is published.
            </DialogDescription>
          </DialogHeader>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 px-5 py-4">
          {formError ? (
            <p
              role="alert"
              className="rounded-[4px] border border-status-rejected/30 bg-status-rejected-soft px-3 py-2 text-[12px] leading-5 text-status-rejected"
            >
              {formError}
            </p>
          ) : null}

          <div className="grid gap-3 sm:grid-cols-[150px_minmax(0,1fr)]">
            <Field id="entry-code" label="Course code" error={fields.code}>
              <input
                id="entry-code"
                value={values.code}
                onChange={update("code")}
                placeholder="CSC 301"
                className={inputClass}
              />
            </Field>
            <Field id="entry-title" label="Course title" error={fields.title}>
              <input
                id="entry-title"
                value={values.title}
                onChange={update("title")}
                placeholder="Algorithms and Complexity"
                className={inputClass}
              />
            </Field>
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            <Field id="entry-date" label="Date" error={fields.date}>
              <input
                id="entry-date"
                type="date"
                value={values.date}
                onChange={update("date")}
                className={inputClass}
              />
            </Field>
            <Field id="entry-start" label="Start time" error={fields.startTime}>
              <input
                id="entry-start"
                type="time"
                value={values.startTime}
                onChange={update("startTime")}
                className={inputClass}
              />
            </Field>
            <Field id="entry-end" label="End time" error={fields.endTime} hint="Duration is calculated.">
              <input
                id="entry-end"
                type="time"
                value={values.endTime}
                onChange={update("endTime")}
                className={inputClass}
              />
            </Field>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <Field id="entry-venue" label="Venue" error={fields.venue}>
              <input
                id="entry-venue"
                value={values.venue}
                onChange={update("venue")}
                placeholder="Main Auditorium, Hall A"
                className={inputClass}
              />
            </Field>
            <Field id="entry-invigilator" label="Invigilator (internal)">
              <input
                id="entry-invigilator"
                value={values.invigilator}
                onChange={update("invigilator")}
                placeholder="Dr A. Okonkwo"
                className={inputClass}
              />
            </Field>
          </div>

          <div className="grid gap-3 sm:grid-cols-[150px_minmax(0,1fr)]">
            <Field id="entry-cohort" label="Cohort (internal)" error={fields.cohort}>
              <input
                id="entry-cohort"
                type="number"
                min="0"
                value={values.cohort}
                onChange={update("cohort")}
                placeholder="214"
                className={inputClass}
              />
            </Field>
            <Field id="entry-notes" label="Internal notes">
              <input
                id="entry-notes"
                value={values.notes}
                onChange={update("notes")}
                placeholder="Seating plan, permitted materials, special arrangements"
                className={inputClass}
              />
            </Field>
          </div>

          <DialogFooter className="gap-2 border-t border-portal-rule pt-4">
            <button
              type="button"
              onClick={() => onOpenChange(false)}
              className="inline-flex h-9 items-center rounded-[4px] border border-input bg-card px-3 text-[12.5px] font-medium text-foreground transition-colors hover:bg-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-portal-accent/35 focus-visible:ring-offset-2"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={busy}
              className="inline-flex h-9 items-center gap-2 rounded-[4px] bg-primary px-3.5 text-[12.5px] font-medium text-primary-foreground transition-colors hover:bg-primary/90 disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-portal-accent/40 focus-visible:ring-offset-2"
            >
              {busy ? (
                <Loader2 aria-hidden="true" strokeWidth={1.9} className="h-3.5 w-3.5 animate-spin" />
              ) : null}
              {entry ? "Save paper" : "Add paper"}
            </button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}