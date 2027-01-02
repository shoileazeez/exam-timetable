import { useState } from "react";
import { CheckCircle2, Loader2, RotateCcw, Send, XCircle } from "lucide-react";
import { reopenRevision, submitRevision } from "@/lib/revisions-api";
import { isApprover, isEditor } from "@/lib/roles";
import { STATUS } from "@/lib/revision-workflow";
import ApproveDialog from "./ApproveDialog";
import RejectDialog from "./RejectDialog";

const secondary =
  "inline-flex h-9 items-center gap-2 rounded-[4px] border border-input bg-card px-3 text-[12.5px] font-medium text-foreground transition-colors hover:bg-secondary disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-portal-accent/35 focus-visible:ring-offset-2";
const primary =
  "inline-flex h-9 items-center gap-2 rounded-[4px] bg-primary px-3.5 text-[12.5px] font-medium text-primary-foreground transition-colors hover:bg-primary/90 disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-portal-accent/40 focus-visible:ring-offset-2";
const danger =
  "inline-flex h-9 items-center gap-2 rounded-[4px] border border-status-rejected/30 bg-status-rejected-soft px-3 text-[12.5px] font-medium text-status-rejected transition-colors hover:bg-status-rejected/10 disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-status-rejected/35 focus-visible:ring-offset-2";

export default function RevisionActions({ revision, role, onChange, onError }) {
  const [busy, setBusy] = useState(null);
  const [approveOpen, setApproveOpen] = useState(false);
  const [rejectOpen, setRejectOpen] = useState(false);

  const run = async (name, action) => {
    setBusy(name);
    try {
      const { revision: next } = await action();
      onChange(next);
    } catch (error) {
      onError(error);
    } finally {
      setBusy(null);
    }
  };

  const editor = isEditor(role);
  const approver = isApprover(role);
  const isDraft = revision.status === STATUS.DRAFT;
  const isPending = revision.status === STATUS.PENDING;
  const isRejected = revision.status === STATUS.REJECTED;

  const canSubmit = editor && isDraft;
  const canReopen = editor && isRejected;
  const canReview = approver && isPending;

  if (!canSubmit && !canReopen && !canReview) return null;

  return (
    <div className="flex flex-wrap items-center gap-2">
      {canSubmit ? (
        <button
          type="button"
          onClick={() => run("submit", () => submitRevision({ revisionId: revision.id }))}
          disabled={Boolean(busy)}
          className={primary}
        >
          {busy === "submit" ? (
            <Loader2 aria-hidden="true" strokeWidth={1.9} className="h-3.5 w-3.5 animate-spin" />
          ) : (
            <Send aria-hidden="true" strokeWidth={1.8} className="h-3.5 w-3.5" />
          )}
          Submit for approval
        </button>
      ) : null}

      {canReopen ? (
        <button
          type="button"
          onClick={() => run("reopen", () => reopenRevision({ revisionId: revision.id }))}
          disabled={Boolean(busy)}
          className={secondary}
        >
          {busy === "reopen" ? (
            <Loader2 aria-hidden="true" strokeWidth={1.9} className="h-3.5 w-3.5 animate-spin" />
          ) : (
            <RotateCcw aria-hidden="true" strokeWidth={1.8} className="h-3.5 w-3.5" />
          )}
          Return to draft
        </button>
      ) : null}

      {canReview ? (
        <>
          <button type="button" onClick={() => setApproveOpen(true)} className={primary}>
            <CheckCircle2 aria-hidden="true" strokeWidth={1.8} className="h-3.5 w-3.5" />
            Approve and publish
          </button>
          <button type="button" onClick={() => setRejectOpen(true)} className={danger}>
            <XCircle aria-hidden="true" strokeWidth={1.8} className="h-3.5 w-3.5" />
            Reject
          </button>
        </>
      ) : null}

      <ApproveDialog
        open={approveOpen}
        onOpenChange={setApproveOpen}
        revision={revision}
        onApproved={onChange}
        onError={onError}
      />
      <RejectDialog
        open={rejectOpen}
        onOpenChange={setRejectOpen}
        revision={revision}
        onRejected={onChange}
        onError={onError}
      />
    </div>
  );
}