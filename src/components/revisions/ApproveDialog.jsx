import { useState } from "react";
import { Loader2 } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { approveRevision } from "@/lib/revisions-api";

export default function ApproveDialog({ open, onOpenChange, revision, onApproved, onError }) {
  const [busy, setBusy] = useState(false);

  const handleApprove = async () => {
    setBusy(true);
    try {
      const { revision: next } = await approveRevision({ revisionId: revision.id });
      onApproved(next);
      onOpenChange(false);
    } catch (error) {
      onError(error);
      onOpenChange(false);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md gap-0 p-0">
        <div className="border-b border-portal-rule px-5 py-4">
          <DialogHeader className="space-y-1">
            <DialogTitle className="font-heading text-[18px] font-semibold">
              Publish revision {revision?.revision}?
            </DialogTitle>
            <DialogDescription className="text-[12.5px] leading-6">
              The public timetable switches to this revision immediately and the currently
              published revision is superseded. Students will see {revision?.entries?.length ?? 0}{" "}
              papers from this revision.
            </DialogDescription>
          </DialogHeader>
        </div>
        <DialogFooter className="gap-2 px-5 py-4">
          <button
            type="button"
            onClick={() => onOpenChange(false)}
            className="inline-flex h-9 items-center rounded-[4px] border border-input bg-card px-3 text-[12.5px] font-medium text-foreground transition-colors hover:bg-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-portal-accent/35 focus-visible:ring-offset-2"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleApprove}
            disabled={busy}
            className="inline-flex h-9 items-center gap-2 rounded-[4px] bg-status-published px-3.5 text-[12.5px] font-medium text-white transition-colors hover:bg-status-published/90 disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-status-published/40 focus-visible:ring-offset-2"
          >
            {busy ? (
              <Loader2 aria-hidden="true" strokeWidth={1.9} className="h-3.5 w-3.5 animate-spin" />
            ) : null}
            Approve and publish
          </button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}