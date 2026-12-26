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
import Field, {
  inputClass,
  primaryButtonClass,
  secondaryButtonClass,
} from "@/components/common/FormField";
import { MILESTONE_CATEGORIES, saveMilestone } from "@/lib/calendar-api";

const BLANK = { title: "", date: "", endDate: "", category: "deadline", description: "" };

export default function MilestoneDialog({ open, onOpenChange, milestone, onSaved, onError }) {
  const [values, setValues] = useState(BLANK);
  const [fields, setFields] = useState({});
  const [formError, setFormError] = useState(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!open) return;
    setValues(
      milestone
        ? {
            title: milestone.title ?? "",
            date: milestone.date ?? "",
            endDate: milestone.endDate ?? "",
            category: milestone.category ?? "deadline",
            description: milestone.description ?? "",
          }
        : BLANK,
    );
    setFields({});
    setFormError(null);
  }, [open, milestone]);

  const update = (key) => (event) =>
    setValues((current) => ({ ...current, [key]: event.target.value }));

  const handleSubmit = async (event) => {
    event.preventDefault();
    setBusy(true);
    setFields({});
    setFormError(null);
    try {
      const { milestones } = await saveMilestone({
        milestone: { ...values, id: milestone?.id },
      });
      onSaved(milestones);
      onOpenChange(false);
    } catch (error) {
      if (error?.fields) setFields(error.fields);
      else setFormError(error?.message ?? "The milestone could not be saved.");
      onError(error);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[92dvh] max-w-xl gap-0 overflow-y-auto p-0">
        <div className="border-b border-portal-rule px-5 py-4">
          <DialogHeader className="space-y-1">
            <DialogTitle className="font-heading text-[18px] font-semibold">
              {milestone ? "Edit milestone" : "Add a milestone"}
            </DialogTitle>
            <DialogDescription className="text-[12px] leading-5">
              Session dates appear on the public academic calendar for every role.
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

          <Field id="milestone-title" label="Title" error={fields.title}>
            <input
              id="milestone-title"
              value={values.title}
              onChange={update("title")}
              placeholder="Semester 1 examination period"
              className={inputClass}
            />
          </Field>

          <div className="grid gap-3 sm:grid-cols-3">
            <Field id="milestone-date" label="Start date" error={fields.date}>
              <input
                id="milestone-date"
                type="date"
                value={values.date}
                onChange={update("date")}
                className={inputClass}
              />
            </Field>
            <Field id="milestone-end" label="End date" error={fields.endDate} hint="Optional.">
              <input
                id="milestone-end"
                type="date"
                value={values.endDate}
                onChange={update("endDate")}
                className={inputClass}
              />
            </Field>
            <Field id="milestone-category" label="Type" error={fields.category}>
              <select
                id="milestone-category"
                value={values.category}
                onChange={update("category")}
                className={inputClass}
              >
                {MILESTONE_CATEGORIES.map((category) => (
                  <option key={category.id} value={category.id}>
                    {category.label}
                  </option>
                ))}
              </select>
            </Field>
          </div>

          <Field id="milestone-description" label="Note" error={fields.description}>
            <textarea
              id="milestone-description"
              rows={3}
              value={values.description}
              onChange={update("description")}
              placeholder="What happens on this date"
              className="w-full rounded-[4px] border border-input bg-card px-2.5 py-2 text-[13px] text-foreground placeholder:text-muted-foreground/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-portal-accent/35 focus-visible:ring-offset-1 focus-visible:ring-offset-background"
            />
          </Field>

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
              {milestone ? "Save milestone" : "Add milestone"}
            </button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}