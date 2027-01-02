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
import { rejectRevision } from "@/lib/revisions-api";
import { MIN_REJECTION_LENGTH } from "@/lib/revision-workflow";

export default function RejectDialog({ open, onOpenChange, revision, onRejected, onError }) {
  const [note, setNote] = useState("");
  const [fieldError, setFieldError] = useState(null);
  const [busy, setBusy] = useState(false);

  const handleReject = async () => {
    setBusy(true);
    setFieldError(null);
    try {
      const { revision: next } = await rejectRevision({ revisionId: revision.id, note });
      onRejected(next);
      onOpenChange(false);
      setNote("");
    } catch (error) {
      if (error?.fields?.note) setFieldError(error.fields.note);
      else onError(error);
      if (error?.fields?.note) onOpenChange(true);
      else onOpenChange(false);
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
              Reject revision {revision?.revision}
            </DialogTitle>
            <DialogDescription className="text-[12.5px] leading-6">
              The note is required and is shown to the Examinations Office with the rejected
              revision.
            </DialogDescription>
          </DialogHeader>
        </div>

        <div className="space-y-1.5 px-5 py-4">
          <label
            htmlFor="rejection-note"
            className="block text-[10.5px] font-semibold uppercase tracking-[0.12em] text-muted-foreground"
          >
            Reason for rejection
          </label>
          <textarea
            id="rejection-note"
            value={note}
            onChange={(event) => setNote(event.target.value)}
            rows={4}
            placeholder="Invigilator cover is not confirmed for two papers…"
            className="w-full rounded-[4px] border border-input bg-card px-2.5 py-2 text-[13px] leading-6 text-foreground placeholder:text-muted-foreground/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-portal-accent/35 focus-visible:ring-offset-1 focus-visible:ring-offset-background"
          />
          <div className="flex items-center justify-between gap-3">
            {fieldError ? (
              <p className="text-[11px] leading-4 text-status-rejected">{fieldError}</p>
            ) : (
              <p className="text-[11px] leading-4 text-muted-foreground">
                At least {MIN_REJECTION_LENGTH} characters.
              </p>
            )}
            <p className="numeric text-[11px] text-muted-foreground">{note.trim().length}</p>
          </div>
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
            onClick={handleReject}
            disabled={busy}
            className="inline-flex h-9 items-center gap-2 rounded-[4px] bg-status-rejected px-3.5 text-[12.5px] font-medium text-white transition-colors hover:bg-status-rejected/90 disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-status-rejected/40 focus-visible:ring-offset-2"
          >
            {busy ? (
              <Loader2 aria-hidden="true" strokeWidth={1.9} className="h-3.5 w-3.5 animate-spin" />
            ) : null}
            Reject revision
          </button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}