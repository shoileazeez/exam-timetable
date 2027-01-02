import { Link, useLocation } from "@tanstack/react-router";
import { cn } from "@/lib/utils";

export default function SidebarNavItem({ item, active, onNavigate }) {
  const Icon = item.icon;

  return (
    <Link
      to={item.to}
      search={item.search}
      onClick={onNavigate}
      aria-current={active ? "page" : undefined}
      className={cn(
        "group relative flex items-center gap-2.5 rounded-[4px] px-2.5 py-2 text-[13px] leading-5 transition-colors duration-150",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/50",
        active
          ? "bg-white/[0.07] text-white"
          : "text-portal-shell-ink/75 hover:bg-white/[0.04] hover:text-white",
      )}
    >
      {active ? (
        <span
          aria-hidden="true"
          className="absolute inset-y-1.5 left-0 w-[2px] rounded-full bg-portal-shell-ink"
        />
      ) : null}
      <Icon
        aria-hidden="true"
        strokeWidth={1.6}
        className={cn(
          "h-4 w-4 shrink-0",
          active ? "text-portal-shell-ink" : "text-portal-shell-muted group-hover:text-portal-shell-ink",
        )}
      />
      <span className="min-w-0 flex-1 truncate">{item.label}</span>
      {item.phase === "upcoming" ? (
        <span className="shrink-0 rounded-[3px] border border-portal-shell-line px-1.5 py-[1px] text-[9px] font-semibold uppercase tracking-[0.09em] text-portal-shell-muted">
          Planned
        </span>
      ) : null}
    </Link>
  );
}

/** Kept here so the active-route check lives next to the link it styles. */
export function useNavSearch() {
  const location = useLocation();
  return location.search ?? {};
}