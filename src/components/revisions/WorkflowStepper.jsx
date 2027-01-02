import { CheckCircle2, Pencil, Send, XCircle } from "lucide-react";
import { cn } from "@/lib/utils";
import { STATUS } from "@/lib/revision-workflow";

const TONES = {
  done: "border-status-published/25 bg-status-published-soft text-status-published",
  current: "border-status-pending/30 bg-status-pending-soft text-status-pending",
  stopped: "border-status-rejected/25 bg-status-rejected-soft text-status-rejected",
  idle: "border-portal-rule bg-card text-muted-foreground",
};

function statesFor(status) {
  if (status === STATUS.PUBLISHED || status === STATUS.SUPERSEDED) return ["done", "done", "done"];
  if (status === STATUS.REJECTED) return ["done", "done", "stopped"];
  if (status === STATUS.PENDING) return ["done", "current", "idle"];
  if (status === STATUS.DRAFT) return ["current", "idle", "idle"];
  return ["idle", "idle", "idle"];
}

/** Compact pipeline: Draft, Pending approval, Published / Rejected. */
export default function WorkflowStepper({ status = null, className }) {
  const rejected = status === STATUS.REJECTED;
  const published = status === STATUS.PUBLISHED || status === STATUS.SUPERSEDED;
  const states = statesFor(status);

  const steps = [
    { id: "draft", label: "Draft", icon: Pencil },
    { id: "pending", label: "Pending approval", icon: Send },
    {
      id: "outcome",
      label: rejected ? "Rejected" : published ? "Published" : "Published / Rejected",
      icon: rejected ? XCircle : CheckCircle2,
    },
  ];

  return (
    <ol
      aria-label="Revision workflow"
      className={cn("flex flex-wrap items-center gap-x-2 gap-y-1.5", className)}
    >
      {steps.map((step, index) => {
        const state = states[index];
        const Icon = step.icon;
        return (
          <li key={step.id} className="flex items-center gap-2">
            {index > 0 ? <span aria-hidden="true" className="h-px w-4 bg-portal-rule sm:w-7" /> : null}
            <span
              aria-current={state === "current" ? "step" : undefined}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-[3px] border px-2 py-1 text-[11px] font-medium",
                TONES[state],
              )}
            >
              <Icon aria-hidden="true" strokeWidth={1.9} className="h-3.5 w-3.5" />
              {step.label}
            </span>
          </li>
        );
      })}
    </ol>
  );
}