import { useCallback } from "react";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import Sidebar from "./Sidebar";

export default function MobileNav({ open, onOpenChange }) {
  const close = useCallback(() => onOpenChange(false), [onOpenChange]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="no-print left-0 top-0 flex h-[100dvh] w-[288px] max-w-[86vw] translate-x-0 translate-y-0 flex-col gap-0 rounded-none border-r border-portal-shell-line bg-portal-shell p-0 text-portal-shell-ink sm:rounded-none">
        <DialogTitle className="sr-only">Portal navigation</DialogTitle>
        <div className="flex min-h-0 flex-1 flex-col">
          <Sidebar onNavigate={close} />
        </div>
      </DialogContent>
    </Dialog>
  );
}