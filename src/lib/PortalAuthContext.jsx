import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { sessionStore } from "@/lib/auth-api";
import { setSessionExpiredHandler } from "@/lib/api-client";
import { checkSessionOnLoad } from "@/lib/auth-routing";

const PortalAuthContext = createContext(null);

export function PortalAuthProvider({ children }) {
  const [session, setSession] = useState(null);
  const [status, setStatus] = useState("loading");
  const [expired, setExpired] = useState(false);
  const sessionRef = useRef(null);

  // On load and reload the session is verified before the portal renders:
  // GET /api/me in live mode, or the current mock session state. The check
  // always settles (401, 404, a network failure or a thrown error included)
  // and its `finally` clears the loading state, so the gate can never hang.
  useEffect(() => {
    let active = true;
    const restored = sessionStore.current();
    sessionRef.current = restored;
    setSession(restored);

    checkSessionOnLoad({
      refresh: () => sessionStore.refresh(),
      current: () => sessionStore.current(),
      onSettled: (next) => {
        if (!active) return;
        sessionRef.current = next;
        setSession(next);
        setStatus("ready");
      },
    });

    return () => {
      active = false;
    };
  }, []);

  // A 401 from any call ends the session and sends the user back to sign-in.
  useEffect(() => {
    setSessionExpiredHandler(() => {
      if (!sessionRef.current) return;
      sessionStore.clear();
      sessionRef.current = null;
      setSession(null);
      setExpired(true);
    });
    return () => setSessionExpiredHandler(null);
  }, []);

  const signIn = useCallback(async (email, password) => {
    const { data } = await sessionStore.signIn({ email, password });
    sessionRef.current = { user: data.user, csrfToken: data.csrfToken };
    setSession(sessionRef.current);
    setExpired(false);
    return data.user;
  }, []);

  const signOut = useCallback(async () => {
    await sessionStore.signOut();
    sessionRef.current = null;
    setSession(null);
    setExpired(false);
  }, []);

  const clearExpired = useCallback(() => setExpired(false), []);

  const value = useMemo(
    () => ({
      user: session?.user ?? null,
      role: session?.user?.role ?? null,
      signedInAt: session?.signedInAt ?? null,
      isAuthenticated: Boolean(session?.user),
      status,
      expired,
      clearExpired,
      signIn,
      signOut,
    }),
    [session, status, expired, clearExpired, signIn, signOut],
  );

  return <PortalAuthContext.Provider value={value}>{children}</PortalAuthContext.Provider>;
}

export function usePortalAuth() {
  const value = useContext(PortalAuthContext);
  if (!value) throw new Error("usePortalAuth must be used inside PortalAuthProvider");
  return value;
}