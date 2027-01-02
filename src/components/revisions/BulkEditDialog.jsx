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
import Field, { inputClass } from "@/components/common/FormField";
import { bulkDeleteEntries, bulkUpdateEntries } from "@/lib/revisions-api";

const COPY = {
  venue: {
    title: "Reassign venue",
    description: "Every selected paper moves to this venue. Venue clashes are checked before saving.",
    submit: "Reassign venue",
  },
  slot: {
    title: "Move date and time",
    description:
      "Every selected paper moves to this date and start time and keeps its duration. Clashes are checked before saving.",
    submit: "Move papers",
  },
  delete: {
    title: "Delete selected papers",
    description: "The selected papers are removed from this draft revision.",
    submit: "Delete papers",
  },
};

const secondary =
  "inline-flex h-9 items-center rounded-[4px] border border-input bg-card px-3 text-[12.5px] font-medium text-foreground transition-colors hover:bg-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-portal-accent/35 focus-visible:ring-offset-2";
const primary =
  "inline-flex h-9 items-center gap-2 rounded-[4px] bg-primary px-3.5 text-[12.5px] font-medium text-primary-foreground transition-colors hover:bg-primary/90 disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-portal-accent/40 focus-visible:ring-offset-2";
const dangerBtn =
  "inline-flex h-9 items-center gap-2 rounded-[4px] border border-status-rejected/30 bg-status-rejected-soft px-3.5 text-[12.5px] font-medium text-status-rejected transition-colors hover:bg-status-rejected/10 disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-status-rejected/35 focus-visible:ring-offset-2";

export default function BulkEditDialog({
  open,
  onOpenChange,
  mode = "venue",
  revisionId,
  entryIds = [],
  venues = [],
  onDone,
  onError,
}) {
  const copy = COPY[mode] ?? COPY.venue;
  const [values, setValues] = useState({ venue: "", date: "", startTime: "09:00" });
  const [fields, setFields] = useState({});
  const [formError, setFormError] = useState(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!open) return;
    setValues({ venue: venues[0]?.name ?? "", date: "", startTime: "09:00" });
    setFields({});
    setFormError(null);
  }, [open, mode, venues]);

  const update = (key) => (event) =>
    setValues((current) => ({ ...current, [key]: event.target.value }));

  const handleSubmit = async (event) => {
    event.preventDefault();
    setBusy(true);
    setFields({});
    setFormError(null);
    try {
      const result =
        mode === "delete"
          ? await bulkDeleteEntries({ revisionId, entryIds })
          : mode === "venue"
            ? await bulkUpdateEntries({ revisionId, entryIds, changes: { venue: values.venue } })
            : await bulkUpdateEntries({
                revisionId,
                entryIds,
                changes: { date: values.date, startTime: values.startTime },
              });
      onDone?.(result.revision, result.warnings ?? [], mode);
      onOpenChange(false);
    } catch (error) {
      if (error?.fields) setFields(error.fields);
      else setFormError(error?.message ?? "The papers could not be updated.");
      onError?.(error);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[92dvh] max-w-lg gap-0 overflow-y-auto p-0">
        <div className="border-b border-portal-rule px-5 py-4">
          <DialogHeader className="space-y-1">
            <DialogTitle className="font-heading text-[18px] font-semibold">{copy.title}</DialogTitle>
            <DialogDescription className="text-[12px] leading-5">
              {entryIds.length} {entryIds.length === 1 ? "paper" : "papers"} selected. {copy.description}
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

          {mode === "venue" ? (
            <Field id="bulk-venue" label="Venue" error={fields.venue}>
              <select
                id="bulk-venue"
                value={values.venue}
                onChange={update("venue")}
                className={inputClass}
              >
                {venues.length === 0 ? <option value="">No venues on the register</option> : null}
                {venues.map((venue) => (
                  <option key={venue.id} value={venue.name}>
                    {venue.name} · {venue.capacity} seats
                  </option>
                ))}
              </select>
            </Field>
          ) : null}

          {mode === "slot" ? (
            <div className="grid gap-3 sm:grid-cols-2">
              <Field id="bulk-date" label="Date" error={fields.date}>
                <input
                  id="bulk-date"
                  type="date"
                  value={values.date}
                  onChange={update("date")}
                  className={inputClass}
                />
              </Field>
              <Field
                id="bulk-start"
                label="Start time"
                error={fields.startTime}
                hint="End time is recalculated from each paper's duration."
              >
                <input
                  id="bulk-start"
                  type="time"
                  value={values.startTime}
                  onChange={update("startTime")}
                  className={inputClass}
                />
              </Field>
            </div>
          ) : null}

          {mode === "delete" ? (
            <p className="text-[12.5px] leading-6 text-muted-foreground">
              This cannot be undone. The papers can be added again from the papers section.
            </p>
          ) : null}

          <DialogFooter className="gap-2 border-t border-portal-rule pt-4">
            <button type="button" onClick={() => onOpenChange(false)} className={secondary}>
              Cancel
            </button>
            <button
              type="submit"
              disabled={busy || (mode === "delete" ? entryIds.length === 0 : false)}
              className={mode === "delete" ? dangerBtn : primary}
            >
              {busy ? (
                <Loader2 aria-hidden="true" strokeWidth={1.9} className="h-3.5 w-3.5 animate-spin" />
              ) : null}
              {copy.submit}
            </button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}