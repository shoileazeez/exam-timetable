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
import { LEVELS, saveOffering } from "@/lib/offerings-api";

const BLANK = {
  code: "",
  title: "",
  department: "",
  level: "100",
  cohortSize: "",
  examDurationMins: "120",
  defaultInvigilator: "",
};

export default function OfferingDialog({ open, onOpenChange, offering, onSaved, onError }) {
  const [values, setValues] = useState(BLANK);
  const [fields, setFields] = useState({});
  const [formError, setFormError] = useState(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!open) return;
    setValues(
      offering
        ? {
            code: offering.code ?? "",
            title: offering.title ?? "",
            department: offering.department ?? "",
            level: String(offering.level ?? 100),
            cohortSize: offering.cohortSize ? String(offering.cohortSize) : "",
            examDurationMins: offering.examDurationMins
              ? String(offering.examDurationMins)
              : "120",
            defaultInvigilator: offering.defaultInvigilator ?? "",
          }
        : BLANK,
    );
    setFields({});
    setFormError(null);
  }, [open, offering]);

  const update = (key) => (event) =>
    setValues((current) => ({ ...current, [key]: event.target.value }));

  const handleSubmit = async (event) => {
    event.preventDefault();
    setBusy(true);
    setFields({});
    setFormError(null);
    try {
      const { offerings } = await saveOffering({ offering: { ...values, id: offering?.id } });
      onSaved(offerings);
      onOpenChange(false);
    } catch (error) {
      if (error?.fields) setFields(error.fields);
      else setFormError(error?.message ?? "The course could not be saved.");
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
              {offering ? `Edit ${offering.code}` : "Add a course"}
            </DialogTitle>
            <DialogDescription className="text-[12px] leading-5">
              The master list of examinable courses. Cohort size and duration are used for venue
              planning.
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
            <Field id="offering-code" label="Course code" error={fields.code}>
              <input
                id="offering-code"
                value={values.code}
                onChange={update("code")}
                placeholder="CSC 301"
                className={inputClass}
              />
            </Field>
            <Field id="offering-title" label="Course title" error={fields.title}>
              <input
                id="offering-title"
                value={values.title}
                onChange={update("title")}
                placeholder="Algorithms and Complexity"
                className={inputClass}
              />
            </Field>
          </div>

          <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_120px]">
            <Field id="offering-department" label="Department" error={fields.department}>
              <input
                id="offering-department"
                value={values.department}
                onChange={update("department")}
                placeholder="Computer Science"
                className={inputClass}
              />
            </Field>
            <Field id="offering-level" label="Level" error={fields.level}>
              <select
                id="offering-level"
                value={values.level}
                onChange={update("level")}
                className={inputClass}
              >
                {LEVELS.map((level) => (
                  <option key={level} value={level}>
                    {level}
                  </option>
                ))}
              </select>
            </Field>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <Field id="offering-cohort" label="Cohort size" error={fields.cohortSize}>
              <input
                id="offering-cohort"
                type="number"
                min="1"
                value={values.cohortSize}
                onChange={update("cohortSize")}
                placeholder="214"
                className={inputClass}
              />
            </Field>
            <Field
              id="offering-duration"
              label="Exam duration (mins)"
              error={fields.examDurationMins}
            >
              <input
                id="offering-duration"
                type="number"
                min="30"
                step="15"
                value={values.examDurationMins}
                onChange={update("examDurationMins")}
                placeholder="120"
                className={inputClass}
              />
            </Field>
          </div>

          <Field
            id="offering-invigilator"
            label="Default invigilator"
            error={fields.defaultInvigilator}
          >
            <input
              id="offering-invigilator"
              value={values.defaultInvigilator}
              onChange={update("defaultInvigilator")}
              placeholder="Dr A. Okonkwo"
              className={inputClass}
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
              {offering ? "Save course" : "Add course"}
            </button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}