import { createFileRoute, Outlet, useLocation, useNavigate } from "@tanstack/react-router";
import { useEffect } from "react";
import SessionLoadingScreen from "@/components/auth/SessionLoadingScreen";
import PortalShell from "@/components/shell/PortalShell";
import { loginRedirect, shouldRedirectToLogin } from "@/lib/auth-routing";
import { usePortalAuth } from "@/lib/PortalAuthContext";

export const Route = createFileRoute("/_site")({
  component: SiteLayout,
});

// Reads the location only while a redirect is needed, so signed-in pages are
// not subscribed to router location changes.
function RedirectToLogin() {
  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    navigate(loginRedirect({ pathname: location.pathname }));
  }, [location.pathname, navigate]);

  return null;
}

/**
 * Session gate for every portal page: while the session is checked a minimal
 * loader shows, and as soon as the check finishes with no user the visitor is
 * sent straight to /login with replace navigation (so Back never returns into
 * a protected page).
 */
function SiteLayout() {
  const { status, isAuthenticated } = usePortalAuth();

  if (status === "loading") return <SessionLoadingScreen />;
  if (shouldRedirectToLogin({ status, isAuthenticated })) return <RedirectToLogin />;

  return (
    <PortalShell>
      <Outlet />
    </PortalShell>
  );
}