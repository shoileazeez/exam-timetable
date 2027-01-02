/**
 * Auth routing rules shared by the site gate, the route guards and the
 * sign-out controls. Pure, so the redirect behaviour is unit-testable.
 */
export const LOGIN_PATH = "/login";

/**
 * Whether the visitor must be sent to sign in. Nothing is decided while the
 * session is still being checked ("loading"), and a visitor already on the
 * sign-in page is left alone.
 */
export function shouldRedirectToLogin({ status, isAuthenticated, pathname = "" }) {
  if (status !== "ready" || isAuthenticated) return false;
  return pathname !== LOGIN_PATH;
}

/**
 * Replace navigation to the sign-in page, carrying the page the visitor was
 * on so signing in can return there.
 */
export function loginRedirect({ pathname = "" } = {}) {
  const returnTo = pathname && pathname !== LOGIN_PATH ? pathname : undefined;
  return {
    to: LOGIN_PATH,
    ...(returnTo ? { search: { returnTo } } : {}),
    replace: true,
  };
}

/** Replace navigation to the sign-in page once the session is cleared. */
export function logoutNavigation() {
  return { to: LOGIN_PATH, replace: true };
}

/**
 * Runs the session check for app load and reload. It always settles: a user,
 * a 401, a 404, an unreachable service or a thrown error all reach `onSettled`
 * from `finally`, so the caller's loading state can never stay stuck.
 */
export async function checkSessionOnLoad({ refresh, current, onSettled } = {}) {
  let session = null;
  try {
    const result = await refresh();
    session = result?.data?.user ? (current?.() ?? null) : null;
  } catch {
    // Service unreachable or the check failed: keep the stored session, if any.
    session = current?.() ?? null;
  } finally {
    onSettled?.(session);
  }
  return session;
}