import { Printer } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import RevisionEntriesTable from "@/components/revisions/RevisionEntriesTable";
import { INSTITUTION } from "@/lib/institution";
import { STATUS, STATUS_LABELS } from "@/lib/revision-workflow";
import PrintHeader from "./PrintHeader";
import PrintSignOff from "./PrintSignOff";

/** On-screen preview of the official print template for an internal revision. */
export default function PrintPreviewDialog({
  open,
  onOpenChange,
  revision,
  signOff = false,
  onSignOffChange,
  printedAt,
}) {
  if (!revision) return null;
  const canSignOff = revision.status === STATUS.DRAFT;

  const handlePrint = () => {
    onOpenChange(false);
    if (typeof window !== "undefined") window.setTimeout(() => window.print(), 0);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[92dvh] max-w-4xl gap-0 overflow-hidden p-0">
        <div className="no-print border-b border-portal-rule px-5 py-4">
          <DialogHeader className="space-y-1">
            <DialogTitle className="font-heading text-[18px] font-semibold">
              Print preview
            </DialogTitle>
            <DialogDescription className="text-[12px] leading-5">
              Official print template for revision {revision.revision}. The public timetable
              printout stays limited to the six public fields.
            </DialogDescription>
          </DialogHeader>
        </div>

        <div className="no-print flex flex-wrap items-center justify-between gap-2 border-b border-portal-rule px-5 py-3">
          {canSignOff ? (
            <label className="inline-flex items-center gap-2 text-[12px] text-foreground">
              <input
                type="checkbox"
                checked={Boolean(signOff)}
                onChange={(event) => onSignOffChange?.(event.target.checked)}
                className="h-3.5 w-3.5 accent-portal-accent"
              />
              Include sign-off footer
            </label>
          ) : (
            <span className="text-[11.5px] text-muted-foreground">
              Sign-off footer is available on draft revisions.
            </span>
          )}
          <button
            type="button"
            onClick={handlePrint}
            className="inline-flex h-9 items-center gap-2 rounded-[4px] bg-primary px-3.5 text-[12.5px] font-medium text-primary-foreground transition-colors hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-portal-accent/40 focus-visible:ring-offset-2"
          >
            <Printer aria-hidden="true" strokeWidth={1.8} className="h-3.5 w-3.5" />
            Print
          </button>
        </div>

        <div className="max-h-[64dvh] overflow-y-auto bg-secondary/50 p-4 sm:p-6">
          <div className="mx-auto w-full max-w-3xl rounded-[4px] border border-portal-rule bg-card px-5 py-5 shadow-sm sm:px-7 sm:py-6">
            <PrintHeader
              onScreen
              title={INSTITUTION.name}
              subtitle={`${INSTITUTION.office} · ${INSTITUTION.period}`}
              meta={[
                `Revision ${revision.revision}`,
                revision.label,
                STATUS_LABELS[revision.status],
                printedAt ? `Printed ${printedAt}` : null,
              ]}
            />
            <RevisionEntriesTable revision={revision} canEdit={false} compact />
            {signOff && canSignOff ? <PrintSignOff onScreen /> : null}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}