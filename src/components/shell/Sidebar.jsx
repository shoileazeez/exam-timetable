import { memo, useMemo } from "react";
import { Link, useLocation } from "@tanstack/react-router";
import InstitutionLogo from "@/components/brand/InstitutionLogo";
import { isNavItemActive, navForRole, roleLabel } from "@/lib/nav";
import { usePortalAuth } from "@/lib/PortalAuthContext";
import SidebarNavItem from "./SidebarNavItem";

function Sidebar({ onNavigate }) {
  const location = useLocation();
  const search = location.search ?? {};
  const { user, role, status } = usePortalAuth();
  const sections = useMemo(() => navForRole(role ?? "student"), [role]);

  return (
    <aside className="flex h-full min-h-0 flex-col bg-portal-shell text-portal-shell-ink">
      <div className="flex items-center gap-3 border-b border-portal-shell-line px-5 py-5">
        <InstitutionLogo className="h-10 w-10 shrink-0 text-white" />
        <span className="min-w-0">
          <span className="block truncate font-heading text-[14.5px] font-semibold leading-tight text-white">
            Northfield University
          </span>
          <span className="mt-1 block truncate text-[10px] uppercase tracking-[0.14em] text-portal-shell-muted">
            Examinations and Records
          </span>
        </span>
      </div>

      <nav aria-label="Portal" className="min-h-0 flex-1 overflow-y-auto px-3 py-5">
        {sections.map((section) => (
          <div key={section.id} className="mb-6 last:mb-0">
            <p className="mb-2 px-2 text-[10px] font-semibold uppercase tracking-[0.16em] text-portal-shell-muted">
              {section.label}
            </p>
            <ul className="space-y-1">
              {section.items.map((item) => (
                <li key={item.id}>
                  <SidebarNavItem
                    item={item}
                    active={isNavItemActive(item, location.pathname, search)}
                    onNavigate={onNavigate}
                  />
                </li>
              ))}
            </ul>
          </div>
        ))}
      </nav>

      <div className="border-t border-portal-shell-line px-5 py-4">
        {status === "loading" ? (
          <p className="text-[11.5px] text-portal-shell-muted">Checking your session…</p>
        ) : user ? (
          <>
            <p className="text-[10px] uppercase tracking-[0.14em] text-portal-shell-muted">
              Signed in as
            </p>
            <p className="mt-1 truncate text-[12.5px] font-medium text-portal-shell-ink">
              {user.name}
            </p>
            <p className="mt-0.5 truncate text-[11px] text-portal-shell-muted">
              {roleLabel(user.role)}
            </p>
          </>
        ) : (
          <>
            <p className="text-[10px] uppercase tracking-[0.14em] text-portal-shell-muted">
              Public visitor
            </p>
            <p className="mt-1.5 text-[11.5px] leading-5 text-portal-shell-ink/70">
              Sign in to draft, review and publish timetable revisions.
            </p>
            <Link
              to="/login"
              onClick={onNavigate}
              className="mt-3 inline-flex h-8 items-center rounded-[4px] border border-portal-shell-line bg-portal-shell-raised px-2.5 text-[12px] font-medium text-portal-shell-ink transition-colors hover:bg-white/[0.06] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/50"
            >
              Sign in
            </Link>
          </>
        )}
      </div>
    </aside>
  );
}

export default memo(Sidebar);