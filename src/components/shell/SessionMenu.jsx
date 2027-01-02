import { Link, useNavigate } from "@tanstack/react-router";
import { LogOut } from "lucide-react";
import { useState } from "react";
import { usePortalAuth } from "@/lib/PortalAuthContext";
import { logoutNavigation } from "@/lib/auth-routing";
import { roleLabel } from "@/lib/nav";

function initialsOf(name = "") {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .map((part) => part[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();
}

export default function SessionMenu() {
  const { user, role, status, signOut } = usePortalAuth();
  const navigate = useNavigate();
  const [busy, setBusy] = useState(false);

  if (status === "loading") {
    return <span aria-hidden="true" className="h-9 w-16 animate-pulse rounded-[4px] bg-secondary" />;
  }

  if (!user) {
    return (
      <Link
        to="/login"
        className="inline-flex h-9 items-center rounded-[4px] bg-primary px-3 text-[12.5px] font-medium text-primary-foreground transition-colors hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-portal-accent/40 focus-visible:ring-offset-2 focus-visible:ring-offset-card"
      >
        Sign in
      </Link>
    );
  }

  const handleSignOut = async () => {
    setBusy(true);
    await signOut();
    navigate(logoutNavigation());
    setBusy(false);
  };

  return (
    <div className="flex items-center gap-2">
      <span className="hidden min-w-0 text-right sm:block">
        <span className="block max-w-[160px] truncate text-[12px] font-medium leading-tight text-foreground">
          {user.name}
        </span>
        <span className="block text-[9.5px] uppercase tracking-[0.1em] text-muted-foreground">
          {roleLabel(role)}
        </span>
      </span>
      <span
        aria-hidden="true"
        title={`${user.name} · ${roleLabel(role)}`}
        className="grid h-8 w-8 shrink-0 place-items-center rounded-full border border-portal-rule bg-secondary font-heading text-[11px] font-semibold text-foreground"
      >
        {initialsOf(user.name)}
      </span>
      <button
        type="button"
        onClick={handleSignOut}
        disabled={busy}
        aria-label={`Sign out ${user.name}`}
        title="Sign out"
        className="grid h-8 w-8 shrink-0 place-items-center rounded-[4px] border border-input text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-portal-accent/35 focus-visible:ring-offset-1 focus-visible:ring-offset-card"
      >
        <LogOut aria-hidden="true" strokeWidth={1.8} className="h-3.5 w-3.5" />
      </button>
    </div>
  );
}