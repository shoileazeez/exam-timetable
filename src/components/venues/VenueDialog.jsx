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
import { ACCESSIBILITY_OPTIONS, AVAILABILITY_STATUS, saveVenue } from "@/lib/venues-api";

const BLANK = {
  name: "",
  building: "",
  capacity: "",
  accessibility: "step_free",
  availabilityStatus: "available",
};

export default function VenueDialog({ open, onOpenChange, venue, onSaved, onError }) {
  const [values, setValues] = useState(BLANK);
  const [fields, setFields] = useState({});
  const [formError, setFormError] = useState(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!open) return;
    setValues(
      venue
        ? {
            name: venue.name ?? "",
            building: venue.building ?? "",
            capacity: venue.capacity ? String(venue.capacity) : "",
            accessibility: venue.accessibility ?? "step_free",
            availabilityStatus: venue.availabilityStatus ?? "available",
          }
        : BLANK,
    );
    setFields({});
    setFormError(null);
  }, [open, venue]);

  const update = (key) => (event) =>
    setValues((current) => ({ ...current, [key]: event.target.value }));

  const handleSubmit = async (event) => {
    event.preventDefault();
    setBusy(true);
    setFields({});
    setFormError(null);
    try {
      const { venues } = await saveVenue({ venue: { ...values, id: venue?.id } });
      onSaved(venues);
      onOpenChange(false);
    } catch (error) {
      if (error?.fields) setFields(error.fields);
      else setFormError(error?.message ?? "The venue could not be saved.");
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
              {venue ? `Edit ${venue.name}` : "Add a venue"}
            </DialogTitle>
            <DialogDescription className="text-[12px] leading-5">
              Capacity is checked against the cohort of every paper scheduled in this hall.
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

          <div className="grid gap-3 sm:grid-cols-2">
            <Field id="venue-name" label="Venue name" error={fields.name}>
              <input
                id="venue-name"
                value={values.name}
                onChange={update("name")}
                placeholder="Hall D"
                className={inputClass}
              />
            </Field>
            <Field id="venue-building" label="Building" error={fields.building}>
              <input
                id="venue-building"
                value={values.building}
                onChange={update("building")}
                placeholder="Examination Halls Block"
                className={inputClass}
              />
            </Field>
          </div>

          <div className="grid gap-3 sm:grid-cols-[150px_minmax(0,1fr)]">
            <Field id="venue-capacity" label="Seats" error={fields.capacity}>
              <input
                id="venue-capacity"
                type="number"
                min="1"
                value={values.capacity}
                onChange={update("capacity")}
                placeholder="200"
                className={inputClass}
              />
            </Field>
            <Field id="venue-availability" label="Availability" error={fields.availabilityStatus}>
              <select
                id="venue-availability"
                value={values.availabilityStatus}
                onChange={update("availabilityStatus")}
                className={inputClass}
              >
                {AVAILABILITY_STATUS.map((option) => (
                  <option key={option.id} value={option.id}>
                    {option.label}
                  </option>
                ))}
              </select>
            </Field>
          </div>

          <Field id="venue-accessibility" label="Accessibility" error={fields.accessibility}>
            <select
              id="venue-accessibility"
              value={values.accessibility}
              onChange={update("accessibility")}
              className={inputClass}
            >
              {ACCESSIBILITY_OPTIONS.map((option) => (
                <option key={option.id} value={option.id}>
                  {option.label}
                </option>
              ))}
            </select>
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
              {venue ? "Save venue" : "Add venue"}
            </button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}