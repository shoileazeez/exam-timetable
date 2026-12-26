import { CheckCircle2, Clock3, UserRoundX } from "lucide-react";
import { DUTY_STATUS, statusLabel } from "@/lib/invigilation-rules";
import { cn } from "@/lib/utils";

const TONES = {
  confirmed: "border-status-published/25 bg-status-published-soft text-status-published",
  pending: "border-status-pending/25 bg-status-pending-soft text-status-pending",
  unassigned: "border-status-draft/25 bg-status-draft-soft text-status-draft",
};

const ICONS = {
  confirmed: CheckCircle2,
  pending: Clock3,
  unassigned: UserRoundX,
};

export default function DutyStatusBadge({ status, className }) {
  const key = TONES[status] ? status : DUTY_STATUS.UNASSIGNED;
  const Icon = ICONS[key];
  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center gap-1.5 rounded-[3px] border px-1.5 py-[1px] text-[10px] font-semibold uppercase tracking-[0.08em]",
        TONES[key],
        className,
      )}
    >
      <Icon aria-hidden="true" strokeWidth={1.9} className="h-3 w-3" />
      {statusLabel(key)}
    </span>
  );
}