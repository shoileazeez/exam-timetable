import { cn } from "@/lib/utils";
import { UTILISATION_LABELS } from "@/lib/venues-api";

const BAR = {
  ok: "bg-status-published",
  near: "bg-status-pending",
  over: "bg-status-rejected",
};

export const UTILISATION_BADGE = {
  ok: "border-status-published/25 bg-status-published-soft text-status-published",
  near: "border-status-pending/25 bg-status-pending-soft text-status-pending",
  over: "border-status-rejected/25 bg-status-rejected-soft text-status-rejected",
};

/** Horizontal capacity bar: fills to the peak cohort, caps at 100% and turns red past capacity. */
export default function UtilisationBar({ peak, capacity, status }) {
  const percent = capacity ? Math.round((peak / capacity) * 100) : 0;
  const width = Math.min(100, Math.max(0, percent));

  return (
    <div className="w-full space-y-1.5">
      <div className="flex items-center justify-between gap-2">
        <span className="numeric text-[11.5px] font-medium text-foreground">
          {peak} / {capacity}
        </span>
        <span
          className={cn(
            "numeric text-[11px]",
            status === "over" ? "font-semibold text-status-rejected" : "text-muted-foreground",
          )}
        >
          {percent}%
        </span>
      </div>
      <div
        role="img"
        aria-label={`${peak} of ${capacity} seats used, ${UTILISATION_LABELS[status] ?? ""}`}
        className="h-1.5 w-full overflow-hidden rounded-full bg-secondary"
      >
        <span
          className={cn("block h-full rounded-full", BAR[status] ?? BAR.ok)}
          style={{ width: `${width}%` }}
        />
      </div>
    </div>
  );
}