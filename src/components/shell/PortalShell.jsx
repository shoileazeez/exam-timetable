import { memo, useCallback, useState } from "react";
import { INSTITUTION } from "@/lib/institution";
import Sidebar from "./Sidebar";
import MobileNav from "./MobileNav";
import TopBar from "./TopBar";
import Breadcrumbs from "./Breadcrumbs";
import CommandPalette from "./CommandPalette";

// The shell re-renders when the mobile nav or palette toggles; these pieces
// only depend on the route and auth, so they stay out of that render.
const SidebarPane = memo(Sidebar);
const BreadcrumbsMemo = memo(Breadcrumbs);

export default function PortalShell({ children }) {
  const [navOpen, setNavOpen] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);

  const openNav = useCallback(() => setNavOpen(true), []);
  const openPalette = useCallback(() => setPaletteOpen(true), []);

  return (
    <div className="min-h-screen overflow-x-clip bg-background">
      <div className="no-print fixed inset-y-0 left-0 z-40 hidden w-[264px] lg:block">
        <SidebarPane />
      </div>

      <MobileNav open={navOpen} onOpenChange={setNavOpen} />

      <div className="flex min-h-screen min-w-0 flex-col lg:pl-[264px]">
        <TopBar onOpenNav={openNav} onOpenPalette={openPalette} />
        <BreadcrumbsMemo />

        <main className="print-reset mx-auto w-full min-w-0 max-w-portal flex-1 overflow-x-clip px-4 pb-20 pt-7 sm:px-6 lg:px-10">
          {children}
        </main>

        <footer className="no-print border-t border-portal-rule/80">
          <div className="mx-auto flex w-full max-w-portal flex-col gap-1.5 px-4 py-5 text-[11.5px] text-muted-foreground sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-10">
            <p>Public register and revision workflow for the Examinations Office.</p>
            <p className="numeric">
              {INSTITUTION.name} · {INSTITUTION.office}
            </p>
          </div>
        </footer>
      </div>

      <CommandPalette open={paletteOpen} onOpenChange={setPaletteOpen} />
    </div>
  );
}