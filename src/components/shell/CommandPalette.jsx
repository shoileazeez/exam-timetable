import { useEffect, useMemo, useRef, useState } from "react";
import { useLocation, useNavigate } from "@tanstack/react-router";
import { BookOpen, Building2, Compass, GitBranch, Zap } from "lucide-react";
import {
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import { fetchPublicTimetable } from "@/lib/api-client";
import { emitCommand, requestCommand } from "@/lib/command-bus";
import { buildPaletteItems, groupPaletteItems } from "@/lib/command-palette";
import { usePortalAuth } from "@/lib/PortalAuthContext";
import { listRevisions } from "@/lib/revisions-api";
import { REVISION_VIEWER_ROLES, VENUE_VIEWER_ROLES } from "@/lib/roles";
import { listVenues } from "@/lib/venues-api";

const ICONS = {
  route: Compass,
  course: BookOpen,
  venue: Building2,
  revision: GitBranch,
  command: Zap,
  navigate: Zap,
  draft: Zap,
};

// Search index cached per role so reopening the palette is instant; a fresh
// copy is fetched in the background and replaces it when it arrives.
const indexCache = new Map();

function loadIndex(role) {
  const courses = fetchPublicTimetable()
    .then((result) => result.entries)
    .catch(() => []);
  const venues = VENUE_VIEWER_ROLES.includes(role)
    ? listVenues()
        .then((result) => result.venues)
        .catch(() => [])
    : Promise.resolve([]);
  const revisions = REVISION_VIEWER_ROLES.includes(role)
    ? listRevisions()
        .then((result) => result.revisions)
        .catch(() => [])
    : Promise.resolve([]);

  return Promise.all([courses, venues, revisions]).then(([courseRows, venueRows, revisionRows]) => ({
    courses: courseRows,
    venues: venueRows,
    revisions: revisionRows,
  }));
}

/**
 * Global command palette (Ctrl+K / Cmd+K). Pages, courses, venues, revisions
 * and quick actions are all gated by the same role rules as the navigation.
 */
export default function CommandPalette({ open, onOpenChange }) {
  const navigate = useNavigate();
  const location = useLocation();
  const { role } = usePortalAuth();
  const [data, setData] = useState({ courses: [], venues: [], revisions: [] });
  const [loading, setLoading] = useState(false);

  // Refs keep the keydown listener attached once instead of re-subscribing on
  // every open/close.
  const openRef = useRef(open);
  openRef.current = open;
  const onOpenChangeRef = useRef(onOpenChange);
  onOpenChangeRef.current = onOpenChange;

  useEffect(() => {
    const onKeyDown = (event) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        onOpenChangeRef.current?.(!openRef.current);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  useEffect(() => {
    if (!open) return undefined;
    let active = true;
    const key = role ?? "";
    const cached = indexCache.get(key);
    if (cached) setData(cached);
    setLoading(!cached);

    loadIndex(role).then((next) => {
      indexCache.set(key, next);
      if (!active) return;
      setData(next);
      setLoading(false);
    });

    return () => {
      active = false;
    };
  }, [open, role]);

  const items = useMemo(
    () =>
      buildPaletteItems({
        role,
        pathname: location.pathname,
        courses: data.courses,
        venues: data.venues,
        revisions: data.revisions,
      }),
    [role, location.pathname, data],
  );

  const groups = useMemo(() => groupPaletteItems(items), [items]);

  const run = (item) => {
    onOpenChange(false);
    if (item.kind === "route") {
      navigate({ to: item.to, search: item.search ?? {} });
    } else if (item.kind === "course") {
      navigate({ to: "/", search: { course: item.code } });
    } else if (item.kind === "venue") {
      navigate({ to: "/venues" });
    } else if (item.kind === "revision") {
      navigate({ to: "/revisions/$revisionId", params: { revisionId: item.revisionId } });
    } else if (item.kind === "navigate") {
      navigate({ to: item.to, search: item.search ?? {} });
    } else if (item.kind === "command") {
      emitCommand(item.command);
    } else if (item.kind === "draft") {
      if (location.pathname !== "/revisions") navigate({ to: "/revisions" });
      requestCommand("create-draft");
    }
  };

  return (
    <CommandDialog open={open} onOpenChange={onOpenChange}>
      <CommandInput
        placeholder="Search pages, courses, venues, revisions or actions"
        aria-label="Command palette search"
      />
      <CommandList>
        {loading ? (
          <p className="px-3 py-4 text-center text-[12px] text-muted-foreground">Loading…</p>
        ) : null}
        <CommandEmpty>No matches.</CommandEmpty>
        {groups.map((group) => (
          <CommandGroup key={group.label} heading={group.label}>
            {group.items.map((item) => {
              const Icon = ICONS[item.kind] ?? Compass;
              return (
                <CommandItem
                  key={item.id}
                  value={`${item.label} ${item.hint ?? ""}`}
                  onSelect={() => run(item)}
                >
                  <Icon
                    aria-hidden="true"
                    strokeWidth={1.7}
                    className="h-4 w-4 text-muted-foreground"
                  />
                  <span className="min-w-0 truncate">{item.label}</span>
                  {item.hint ? (
                    <span className="ml-auto hidden shrink-0 text-[11px] text-muted-foreground sm:inline">
                      {item.hint}
                    </span>
                  ) : null}
                </CommandItem>
              );
            })}
          </CommandGroup>
        ))}
      </CommandList>
    </CommandDialog>
  );
}