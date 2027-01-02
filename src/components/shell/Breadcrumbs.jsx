import { Link, useLocation } from "@tanstack/react-router";
import { ChevronRight } from "lucide-react";
import { findNavItem } from "@/lib/nav";

export default function Breadcrumbs() {
  const location = useLocation();
  const match = findNavItem(location.pathname, location.search ?? {});

  return (
    <div className="no-print border-b border-portal-rule/80 bg-background">
      <nav
        aria-label="Breadcrumb"
        className="mx-auto flex w-full max-w-portal items-center gap-1.5 overflow-hidden px-4 py-2.5 text-[11.5px] sm:px-6 lg:px-10"
      >
        <Link
          to="/"
          className="shrink-0 rounded-[2px] text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-portal-accent/35 focus-visible:ring-offset-2"
        >
          Registry
        </Link>
        {match ? (
          <>
            <ChevronRight aria-hidden="true" strokeWidth={2} className="h-3 w-3 shrink-0 text-muted-foreground/60" />
            <span className="shrink-0 text-muted-foreground">{match.section.label}</span>
            <ChevronRight aria-hidden="true" strokeWidth={2} className="h-3 w-3 shrink-0 text-muted-foreground/60" />
            <span aria-current="page" className="truncate font-medium text-foreground">
              {match.item.label}
            </span>
          </>
        ) : null}
      </nav>
    </div>
  );
}