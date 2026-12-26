import { Navigate, useLocation } from "@tanstack/react-router";
import { loginRedirect } from "@/lib/auth-routing";
import { usePortalAuth } from "@/lib/PortalAuthContext";
import { ACCESS, resolveAccess } from "@/lib/roles";
import AccessDenied, { AccessPending } from "./AccessDenied";

/**
 * Reads the current location only when a redirect is actually needed, so the
 * gate does not subscribe every protected page to router location changes.
 */
function SignInRedirect() {
  const location = useLocation();
  return <Navigate {...loginRedirect({ pathname: location.pathname })} />;
}

/**
 * Route guard. No session sends the visitor to sign in and remembers where they
 * were going; a signed-in user without the role sees a 403 panel, not a redirect.
 */
export default function RequireRole({ allow = [], children }) {
  const { role, status } = usePortalAuth();

  if (status === "loading") return <AccessPending />;

  const decision = resolveAccess(role, allow);
  if (decision === ACCESS.SIGN_IN) return <SignInRedirect />;
  if (decision === ACCESS.FORBIDDEN) return <AccessDenied role={role} />;

  return children;
}