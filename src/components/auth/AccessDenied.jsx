import { useNavigate } from "@tanstack/react-router";
import { ShieldAlert } from "lucide-react";
import { useState } from "react";
import { logoutNavigation } from "@/lib/auth-routing";
import { usePortalAuth } from "@/lib/PortalAuthContext";
import { roleLabel } from "@/lib/nav";

export function AccessPending() {
  return (
    <div aria-live="polite" className="space-y-4">
      <div className="h-7 w-56 animate-pulse rounded bg-portal-rule/60" />
      <div className="h-40 animate-pulse rounded-md border border-portal-rule bg-card" />
      <p className="text-[12px] text-muted-foreground">Checking your session…</p>
    </div>
  );
}

export default function AccessDenied({ role }) {
  const { signOut } = usePortalAuth();
  const navigate = useNavigate();
  const [busy, setBusy] = useState(false);

  const handleSwitch = async () => {
    setBusy(true);
    await signOut();
    navigate(logoutNavigation());
    setBusy(false);
  };

  return (
    <div className="max-w-2xl rounded-md border border-portal-rule bg-card px-6 py-10">
      <span
        aria-hidden="true"
        className="grid h-11 w-11 place-items-center rounded-full border border-status-rejected/25 bg-status-rejected-soft text-status-rejected"
      >
        <ShieldAlert strokeWidth={1.7} className="h-5 w-5" />
      </span>
      <h1 className="mt-4 font-heading text-[21px] font-semibold text-foreground">
        This section needs a different role
      </h1>
      <p className="mt-2 text-[13px] leading-6 text-muted-foreground">
        You are signed in as {roleLabel(role)}. Planning and governance records are limited to the
        Examinations Office, heads of department and the dean.
      </p>
      <div className="mt-5 flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => navigate({ to: "/" })}
          className="inline-flex h-9 items-center rounded-[4px] border border-input bg-card px-3 text-[12.5px] font-medium text-foreground transition-colors hover:bg-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-portal-accent/35 focus-visible:ring-offset-2"
        >
          Back to the public timetable
        </button>
        <button
          type="button"
          onClick={handleSwitch}
          disabled={busy}
          className="inline-flex h-9 items-center rounded-[4px] bg-primary px-3 text-[12.5px] font-medium text-primary-foreground transition-colors hover:bg-primary/90 disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-portal-accent/40 focus-visible:ring-offset-2"
        >
          Sign in with another account
        </button>
      </div>
    </div>
  );
}