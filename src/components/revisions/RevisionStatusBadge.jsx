import { Archive, CheckCircle2, Pencil, Send, XCircle } from "lucide-react";
import { cn } from "@/lib/utils";
import { STATUS_LABELS } from "@/lib/revision-workflow";

const TONES = {
  draft: "border-status-draft/25 bg-status-draft-soft text-status-draft",
  pending_approval: "border-status-pending/25 bg-status-pending-soft text-status-pending",
  published: "border-status-published/25 bg-status-published-soft text-status-published",
  rejected: "border-status-rejected/25 bg-status-rejected-soft text-status-rejected",
  superseded: "border-portal-rule bg-secondary text-muted-foreground",
};

const ICONS = {
  draft: Pencil,
  pending_approval: Send,
  published: CheckCircle2,
  rejected: XCircle,
  superseded: Archive,
};

export default function RevisionStatusBadge({ status, className }) {
  const Icon = ICONS[status] ?? ICONS.draft;
  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center gap-1.5 rounded-[3px] border px-1.5 py-[1px] text-[10px] font-semibold uppercase tracking-[0.08em]",
        TONES[status] ?? TONES.draft,
        className,
      )}
    >
      <Icon aria-hidden="true" strokeWidth={1.9} className="h-3 w-3" />
      {STATUS_LABELS[status] ?? status}
    </span>
  );
}