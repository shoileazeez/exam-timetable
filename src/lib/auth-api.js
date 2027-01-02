/**
 * Sign-in, sign-out and session persistence.
 *
 * Mock mode authenticates against the prototype accounts below. With
 * USE_MOCK_DATA=false the same calls go to POST /api/login,
 * POST /api/logout and GET /api/me through the shared client.
 */
import { ApiError, ERROR_KIND } from "./api-errors";
import { USE_MOCK_DATA, apiRequest, setCsrfToken } from "./api-client";
import { AUDIT_ACTIONS } from "./audit-rules";
import { browserStorage } from "./browser-storage";
import { mockAuditStore } from "./mock-audit";

export const MOCK_PASSWORD = "northfield";

export const MOCK_ACCOUNTS = [
  {
    id: "u-student",
    name: "Amara Nwankwo",
    email: "student@northfield.edu",
    role: "student",
    department: "Computer Science",
  },
  {
    id: "u-officer",
    name: "Ifeoma Balogun",
    email: "officer@northfield.edu",
    role: "officer",
    department: "Examinations and Records Office",
  },
  {
    id: "u-hod",
    name: "Dr Femi Adeyemi",
    email: "hod@northfield.edu",
    role: "hod",
    department: "Department of Mathematics",
  },
  {
    id: "u-dean",
    name: "Prof. Lorna Mensah",
    email: "dean@northfield.edu",
    role: "dean",
    department: "Faculty of Engineering",
  },
];

const SESSION_KEY = "ettms.session.v1";

function clone(value) {
  return value == null ? null : JSON.parse(JSON.stringify(value));
}

function delay(ms) {
  return ms > 0 ? new Promise((resolve) => setTimeout(resolve, ms)) : Promise.resolve();
}

function createCsrfToken(user) {
  return `mock-csrf-${user.id}-${Math.random().toString(36).slice(2, 10)}`;
}

export function createSessionStore({
  storage = browserStorage,
  latency = 240,
  mock = USE_MOCK_DATA,
  request = apiRequest,
} = {}) {
  let session = null;
  let loaded = false;
  let inflightRefresh = null;

  function load() {
    if (loaded) return session;
    loaded = true;
    const raw = storage?.get?.(SESSION_KEY);
    if (!raw) return null;
    try {
      const parsed = JSON.parse(raw);
      if (parsed?.user?.email && parsed?.user?.role) {
        session = parsed;
        setCsrfToken(parsed.csrfToken ?? null);
      }
    } catch {
      session = null;
    }
    return session;
  }

  function persist() {
    if (session) storage?.set?.(SESSION_KEY, JSON.stringify(session));
    else storage?.remove?.(SESSION_KEY);
  }

  function commit(next) {
    session = next;
    loaded = true;
    setCsrfToken(next?.csrfToken ?? null);
    persist();
    return next;
  }

  async function signIn({ email, password } = {}) {
    const address = String(email ?? "").trim().toLowerCase();
    const secret = String(password ?? "");

    const fields = {};
    if (!address) fields.email = "Enter your institutional email.";
    if (!secret) fields.password = "Enter your password.";
    if (Object.keys(fields).length) {
      throw new ApiError("Enter your institutional email and password.", {
        status: 422,
        kind: ERROR_KIND.VALIDATION,
        fields,
      });
    }

    if (mock) {
      await delay(latency);
      const account = MOCK_ACCOUNTS.find((item) => item.email === address);
      if (!account || secret !== MOCK_PASSWORD) {
        throw new ApiError("Email or password is incorrect.", {
          status: 401,
          kind: ERROR_KIND.UNAUTHENTICATED,
        });
      }
      const next = commit({
        user: clone(account),
        csrfToken: createCsrfToken(account),
        signedInAt: new Date().toISOString(),
      });
      mockAuditStore.record({
        actor: next.user,
        action: AUDIT_ACTIONS.LOGIN,
        summary: "Signed in to the portal.",
      });
      return { data: { user: clone(next.user), csrfToken: next.csrfToken }, warnings: [] };
    }

    const { data, warnings } = await request("/login", {
      method: "POST",
      body: { email: address, password: secret },
    });

    const next = commit({
      user: data?.user ?? null,
      csrfToken: data?.csrfToken ?? null,
      signedInAt: new Date().toISOString(),
    });

    return { data: { user: clone(next.user), csrfToken: next.csrfToken }, warnings };
  }

  /**
   * Re-checks the session on load and reload: GET /api/me in live mode (the
   * backend keeps the session in an HTTP-only cookie, so there may be no
   * stored session yet), or the current mock session state. Concurrent calls
   * share one request, and an unchanged user keeps the same session object so
   * consumers do not re-render.
   */
  async function refresh() {
    const restored = load();
    if (mock) {
      return { data: { user: clone(restored?.user ?? null) }, warnings: [] };
    }
    if (inflightRefresh) return inflightRefresh;

    inflightRefresh = (async () => {
      try {
        const { data, warnings } = await request("/me");
        if (session !== restored) {
          return { data: { user: clone(session?.user ?? null) }, warnings };
        }
        const user = data?.user ?? null;
        if (!user) {
          if (restored) commit(null);
          return { data: { user: null }, warnings };
        }
        if (!restored) {
          const next = commit({
            user,
            csrfToken: data?.csrfToken ?? null,
            signedInAt: new Date().toISOString(),
          });
          return { data: { user: clone(next.user) }, warnings };
        }
        const unchanged = JSON.stringify(user) === JSON.stringify(restored.user);
        const next = unchanged ? restored : commit({ ...restored, user });
        return { data: { user: clone(next.user) }, warnings };
      } catch (error) {
        if (error?.status === 401) {
          commit(null);
          return { data: { user: null }, warnings: [] };
        }
        throw error;
      } finally {
        inflightRefresh = null;
      }
    })();

    return inflightRefresh;
  }

  async function signOut() {
    if (mock) {
      await delay(Math.min(latency, 120));
      const actor = session?.user;
      if (actor) {
        mockAuditStore.record({
          actor,
          action: AUDIT_ACTIONS.LOGOUT,
          summary: "Signed out of the portal.",
        });
      }
    } else {
      try {
        await request("/logout", { method: "POST" });
      } catch {
        /* the local session is cleared regardless */
      }
    }
    commit(null);
    return { data: null, warnings: [] };
  }

  function current() {
    return load();
  }

  function clear() {
    commit(null);
  }

  return { signIn, signOut, refresh, current, clear };
}

export const sessionStore = createSessionStore();