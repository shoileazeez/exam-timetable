import { useCallback, useEffect, useMemo, useState } from "react";
import { Accessibility, Ban, CheckCircle2, Pencil, Plus, Wrench } from "lucide-react";
import { toast } from "sonner";
import { AccessPending } from "@/components/auth/AccessDenied";
import ModuleHeader from "@/components/common/ModuleHeader";
import { primaryButtonClass } from "@/components/common/FormField";
import VenueCapacityChart from "@/components/charts/VenueCapacityChart";
import FeedbackPanel from "@/components/revisions/FeedbackPanel";
import { getWorkingRevision } from "@/lib/revisions-api";
import { cn } from "@/lib/utils";
import {
  UTILISATION_LABELS,
  accessibilityLabel,
  availabilityLabel,
  listVenues,
  venueUtilisation,
} from "@/lib/venues-api";
import UtilisationBar, { UTILISATION_BADGE } from "./UtilisationBar";
import VenueDialog from "./VenueDialog";

const AVAILABILITY = {
  available: {
    icon: CheckCircle2,
    className: "border-status-published/25 bg-status-published-soft text-status-published",
  },
  maintenance: {
    icon: Wrench,
    className: "border-status-pending/25 bg-status-pending-soft text-status-pending",
  },
  closed: {
    icon: Ban,
    className: "border-status-rejected/25 bg-status-rejected-soft text-status-rejected",
  },
};

const TH =
  "px-2.5 py-2.5 text-[10px] font-semibold uppercase leading-tight tracking-[0.1em] text-muted-foreground";
const TERM = "text-[9.5px] font-semibold uppercase tracking-[0.1em] text-muted-foreground";

function AvailabilityBadge({ status }) {
  const availability = AVAILABILITY[status] ?? AVAILABILITY.available;
  const Icon = availability.icon;
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-[3px] border px-1.5 py-[1px] text-[10px] font-semibold uppercase tracking-[0.08em]",
        availability.className,
      )}
    >
      <Icon aria-hidden="true" strokeWidth={1.9} className="h-3 w-3" />
      {availabilityLabel(status)}
    </span>
  );
}

function LoadBadge({ status }) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-[3px] border px-1.5 py-[1px] text-[10px] font-semibold uppercase tracking-[0.08em]",
        UTILISATION_BADGE[status] ?? UTILISATION_BADGE.ok,
      )}
    >
      {UTILISATION_LABELS[status]}
    </span>
  );
}

function EditButton({ venue, onEdit }) {
  return (
    <button
      type="button"
      onClick={() => onEdit(venue)}
      aria-label={`Edit ${venue.name}`}
      className="grid h-7 w-7 shrink-0 place-items-center rounded-[3px] text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-portal-accent/35"
    >
      <Pencil aria-hidden="true" strokeWidth={1.8} className="h-3.5 w-3.5" />
    </button>
  );
}

export default function VenuesPage() {
  const [state, setState] = useState({ status: "loading", venues: [], error: null });
  const [revision, setRevision] = useState(null);
  const [feedback, setFeedback] = useState(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState(null);

  const load = useCallback(async () => {
    setState((current) => ({ ...current, status: "loading", error: null }));
    try {
      const [{ venues }, working] = await Promise.all([
        listVenues(),
        getWorkingRevision().catch(() => null),
      ]);
      setState({ status: "ready", venues, error: null });
      setRevision(working);
    } catch (error) {
      setState({ status: "error", venues: [], error });
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const entries = useMemo(() => revision?.entries ?? [], [revision]);
  const rows = useMemo(() => venueUtilisation(state.venues, entries), [state.venues, entries]);

  const overCount = rows.filter((row) => row.status === "over").length;

  const handleSaved = (venues) => {
    setState({ status: "ready", venues, error: null });
    setFeedback(null);
    toast.success("Venue register updated.");
  };

  const openEdit = (venue) => {
    setEditing(venue);
    setDialogOpen(true);
  };

  return (
    <div className="space-y-5">
      <ModuleHeader
        eyebrow="Planning · Venues and capacity"
        title="Venues and capacity"
        summary="Examination halls, seating capacity and access. Utilisation is measured against the papers scheduled in each hall, and a paper whose cohort exceeds its hall is flagged as a warning in Timetable Revisions."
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
          Add venue
        </button>
      </ModuleHeader>

      <FeedbackPanel error={feedback} />

      {state.status === "loading" ? (
        <AccessPending />
      ) : state.status === "error" ? (
        <div className="space-y-3">
          <FeedbackPanel
            error={state.error ?? { kind: "network", message: "The venues could not be loaded." }}
          />
          <button type="button" onClick={load} className={primaryButtonClass}>
            Try again
          </button>
        </div>
      ) : (
        <>
          <p className="numeric text-[11.5px] text-muted-foreground">
            {rows.length} venues
            {revision
              ? ` · utilisation from revision ${revision.revision}${revision.status === "draft" ? " (draft)" : ""}`
              : " · no scheduled papers yet"}
            {overCount ? ` · ${overCount} over capacity` : ""}
          </p>

          <VenueCapacityChart
            venues={state.venues}
            entries={entries}
            heading="Capacity vs peak scheduled cohort"
          />

          <div
            data-view="table"
            className="hidden overflow-hidden rounded-md border border-portal-rule bg-card xl:block"
          >
            <table className="w-full table-fixed border-collapse text-left align-top text-[12px]">
              <caption className="sr-only">
                Examination venues with seating capacity, access, availability and peak
                utilisation.
              </caption>
              <colgroup>
                <col />
                <col className="w-[6%]" />
                <col className="w-[13%]" />
                <col className="w-[12%]" />
                <col className="w-[6%]" />
                <col className="w-[6%]" />
                <col className="w-[15%]" />
                <col className="w-[12%]" />
                <col className="w-[44px]" />
              </colgroup>
              <thead>
                <tr className="border-b border-portal-rule bg-secondary/60">
                  <th scope="col" className={TH}>
                    Venue
                  </th>
                  <th scope="col" className={TH}>
                    Seats
                  </th>
                  <th scope="col" className={TH}>
                    Access
                  </th>
                  <th scope="col" className={TH}>
                    Availability
                  </th>
                  <th scope="col" className={TH}>
                    Papers
                  </th>
                  <th scope="col" className={TH}>
                    Peak
                  </th>
                  <th scope="col" className={TH}>
                    Utilisation
                  </th>
                  <th scope="col" className={TH}>
                    Load
                  </th>
                  <th scope="col" className="px-2 py-2.5">
                    <span className="sr-only">Actions</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {rows.map(({ venue, sessions, peak, capacity, status }) => (
                  <tr
                    key={venue.id}
                    className="border-b border-portal-rule/60 transition-colors last:border-b-0 hover:bg-secondary/30"
                  >
                    <td className="break-words px-2.5 py-2.5">
                      <p className="font-medium text-foreground">{venue.name}</p>
                      <p className="text-[11px] text-muted-foreground">{venue.building}</p>
                    </td>
                    <td className="numeric px-2.5 py-2.5 text-foreground/90">{capacity}</td>
                    <td className="px-2.5 py-2.5">
                      <span className="inline-flex items-start gap-1.5 text-[11.5px] leading-snug text-foreground/90">
                        <Accessibility
                          aria-hidden="true"
                          strokeWidth={1.8}
                          className="mt-0.5 h-3.5 w-3.5 shrink-0 text-muted-foreground"
                        />
                        <span className="break-words">{accessibilityLabel(venue.accessibility)}</span>
                      </span>
                    </td>
                    <td className="px-2.5 py-2.5">
                      <AvailabilityBadge status={venue.availabilityStatus} />
                    </td>
                    <td className="numeric px-2.5 py-2.5 text-foreground/90">{sessions}</td>
                    <td className="numeric px-2.5 py-2.5 text-foreground/90">{peak || "-"}</td>
                    <td className="px-2.5 py-2.5">
                      <UtilisationBar peak={peak} capacity={capacity} status={status} />
                    </td>
                    <td className="px-2.5 py-2.5">
                      <LoadBadge status={status} />
                    </td>
                    <td className="px-2 py-2.5">
                      <EditButton venue={venue} onEdit={openEdit} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <ul data-view="cards" className="space-y-2 xl:hidden">
            {rows.map(({ venue, sessions, peak, capacity, status }) => (
              <li key={venue.id} className="rounded-md border border-portal-rule bg-card px-3.5 py-3">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="break-words text-[12.5px] font-medium leading-snug text-foreground">
                      {venue.name}
                    </p>
                    <p className="text-[11px] text-muted-foreground">{venue.building}</p>
                  </div>
                  <EditButton venue={venue} onEdit={openEdit} />
                </div>

                <div className="mt-2 flex flex-wrap items-center gap-2">
                  <AvailabilityBadge status={venue.availabilityStatus} />
                  <span className="inline-flex items-center gap-1.5 text-[11.5px] text-foreground/90">
                    <Accessibility
                      aria-hidden="true"
                      strokeWidth={1.8}
                      className="h-3.5 w-3.5 shrink-0 text-muted-foreground"
                    />
                    {accessibilityLabel(venue.accessibility)}
                  </span>
                </div>

                <dl className="mt-2 grid grid-cols-3 gap-2 text-[11.5px]">
                  <div>
                    <dt className={TERM}>Seats</dt>
                    <dd className="numeric text-foreground/90">{capacity}</dd>
                  </div>
                  <div>
                    <dt className={TERM}>Papers</dt>
                    <dd className="numeric text-foreground/90">{sessions}</dd>
                  </div>
                  <div>
                    <dt className={TERM}>Peak cohort</dt>
                    <dd className="numeric text-foreground/90">{peak || "-"}</dd>
                  </div>
                </dl>

                <div className="mt-2.5 border-t border-portal-rule/60 pt-2">
                  <UtilisationBar peak={peak} capacity={capacity} status={status} />
                  <div className="mt-2">
                    <LoadBadge status={status} />
                  </div>
                </div>
              </li>
            ))}
          </ul>

          <p className="text-[11.5px] leading-5 text-muted-foreground">
            Near capacity at 85% of seats. Over capacity papers appear as warnings on the revision
            they belong to.
          </p>
        </>
      )}

      <VenueDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        venue={editing}
        onSaved={handleSaved}
        onError={setFeedback}
      />
    </div>
  );
}