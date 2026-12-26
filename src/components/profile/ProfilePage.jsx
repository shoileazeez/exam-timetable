import { useNavigate } from "@tanstack/react-router";
import { Building2, Clock3, LogOut, Mail, ShieldCheck, UserRound } from "lucide-react";
import { useMemo, useState } from "react";
import { AccessPending } from "@/components/auth/AccessDenied";
import ModuleHeader from "@/components/common/ModuleHeader";
import { primaryButtonClass } from "@/components/common/FormField";
import { logoutNavigation } from "@/lib/auth-routing";
import { usePortalAuth } from "@/lib/PortalAuthContext";
import { roleLabel } from "@/lib/roles";
import PermissionMatrix from "./PermissionMatrix";

function formatStamp(iso) {
  if (!iso) return "-";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "-";
  return date.toLocaleString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
    timeZone: "UTC",
  });
}

const termClass = "text-[10px] font-semibold uppercase tracking-[0.14em] text-muted-foreground";
const valueClass = "mt-1 text-[13px] text-foreground";

function DetailRow({ icon: Icon, term, value }) {
  return (
    <div className="flex gap-3 border-b border-portal-rule/60 px-4 py-3 last:border-b-0">
      <Icon
        aria-hidden="true"
        strokeWidth={1.7}
        className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground"
      />
      <div className="min-w-0">
        <dt className={termClass}>{term}</dt>
        <dd className={`${valueClass} break-words`}>{value}</dd>
      </div>
    </div>
  );
}

export default function ProfilePage() {
  const { user, role, signedInAt, status, signOut } = usePortalAuth();
  const navigate = useNavigate();
  const [busy, setBusy] = useState(false);
  const signedInLabel = useMemo(() => formatStamp(signedInAt), [signedInAt]);

  if (status === "loading" || !user) return <AccessPending />;

  const handleSignOut = async () => {
    setBusy(true);
    await signOut();
    navigate(logoutNavigation());
    setBusy(false);
  };

  return (
    <div className="space-y-5">
      <ModuleHeader
        eyebrow="My account · Profile and access"
        title="Profile and access"
        summary="Your account, the current session and what your role can open in the portal."
      />

      <div className="grid gap-5 lg:grid-cols-[320px_minmax(0,1fr)]">
        <section
          aria-labelledby="account"
          className="h-fit overflow-hidden rounded-md border border-portal-rule bg-card"
        >
          <h2
            id="account"
            className="border-b border-portal-rule px-4 py-3 text-[12px] font-semibold uppercase tracking-[0.12em] text-muted-foreground"
          >
            Account
          </h2>
          <dl>
            <DetailRow icon={UserRound} term="Name" value={user.name} />
            <DetailRow icon={Mail} term="Institutional email" value={user.email} />
            <DetailRow icon={ShieldCheck} term="Role" value={roleLabel(role)} />
            <DetailRow icon={Building2} term="Department" value={user.department ?? "-"} />
            <DetailRow
              icon={Clock3}
              term="Signed in at"
              value={<span className="numeric">{signedInLabel}</span>}
            />
          </dl>
          <div className="border-t border-portal-rule px-4 py-3">
            <p className="text-[11.5px] leading-5 text-muted-foreground">
              The session ends when you sign out or the server reports it expired.
            </p>
            <button
              type="button"
              onClick={handleSignOut}
              disabled={busy}
              className={`${primaryButtonClass} mt-3`}
            >
              <LogOut aria-hidden="true" strokeWidth={1.8} className="h-3.5 w-3.5" />
              Sign out
            </button>
          </div>
        </section>

        <section aria-labelledby="permissions" className="min-w-0 space-y-3">
          <div>
            <h2 id="permissions" className="text-[13px] font-semibold text-foreground">
              Role permissions
            </h2>
            <p className="text-[11.5px] text-muted-foreground">
              Read-only summary of what each role can access. Your role is highlighted.
            </p>
          </div>
          <PermissionMatrix role={role} />
        </section>
      </div>
    </div>
  );
}