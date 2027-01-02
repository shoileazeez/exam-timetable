import { Menu, Search } from "lucide-react";
import InstitutionLogo from "@/components/brand/InstitutionLogo";
import { INSTITUTION } from "@/lib/institution";
import SessionMenu from "./SessionMenu";
import ThemeToggle from "./ThemeToggle";

export default function TopBar({ onOpenNav, onOpenPalette }) {
  return (
    <header className="no-print sticky top-0 z-30 border-b border-portal-rule bg-card">
      <div className="mx-auto flex h-14 w-full max-w-portal items-center gap-3 px-4 sm:px-6 lg:px-10">
        <button
          type="button"
          onClick={onOpenNav}
          aria-label="Open navigation"
          className="grid h-9 w-9 shrink-0 place-items-center rounded-[4px] border border-input text-foreground transition-colors hover:bg-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-portal-accent/35 focus-visible:ring-offset-1 focus-visible:ring-offset-background lg:hidden"
        >
          <Menu aria-hidden="true" strokeWidth={1.8} className="h-4 w-4" />
        </button>

        <InstitutionLogo className="h-8 w-8 shrink-0 text-portal-accent lg:hidden" />

        <div className="min-w-0 flex-1">
          <p className="truncate text-[9.5px] font-semibold uppercase tracking-[0.16em] text-muted-foreground">
            {INSTITUTION.name}
          </p>
          <p className="truncate font-heading text-[14px] font-semibold leading-tight text-foreground">
            {INSTITUTION.office}
          </p>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <span className="numeric hidden max-w-[260px] items-center truncate rounded-full border border-portal-brass/30 bg-portal-brass/[0.07] px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.08em] text-portal-brass lg:inline-flex">
            {INSTITUTION.period}
          </span>
          <button
            type="button"
            onClick={onOpenPalette}
            aria-label="Open command palette"
            className="inline-flex h-9 items-center gap-2 rounded-[4px] border border-input bg-card px-2.5 text-[12px] font-medium text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-portal-accent/35 focus-visible:ring-offset-1 focus-visible:ring-offset-background"
          >
            <Search aria-hidden="true" strokeWidth={1.8} className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Search</span>
            <kbd className="hidden items-center rounded-[3px] border border-portal-rule bg-secondary px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground md:inline-flex">
              Ctrl K
            </kbd>
          </button>
          <ThemeToggle />
          <SessionMenu />
        </div>
      </div>
    </header>
  );
}