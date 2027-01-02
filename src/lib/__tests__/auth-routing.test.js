import fs from "node:fs";
import path from "node:path";
import process from "node:process";
import { describe, expect, it } from "vitest";
import { MOCK_PASSWORD, createSessionStore } from "@/lib/auth-api";
import { createMemoryStorage } from "@/lib/browser-storage";
import {
  LOGIN_PATH,
  checkSessionOnLoad,
  loginRedirect,
  logoutNavigation,
  shouldRedirectToLogin,
} from "@/lib/auth-routing";

const SRC = path.resolve(process.cwd(), "src");
const read = (relative) => fs.readFileSync(path.join(SRC, relative), "utf8");

const liveUser = {
  id: "u-officer",
  name: "Ifeoma Balogun",
  email: "officer@northfield.edu",
  role: "officer",
};

describe("session check on load and reload", () => {
  it("shows the checking state, not a redirect, while the session is verified", () => {
    expect(
      shouldRedirectToLogin({ status: "loading", isAuthenticated: false, pathname: "/revisions" }),
    ).toBe(false);
  });

  it("redirects an unauthenticated reload to /login except on /login itself", () => {
    expect(
      shouldRedirectToLogin({ status: "ready", isAuthenticated: false, pathname: "/" }),
    ).toBe(true);
    expect(
      shouldRedirectToLogin({ status: "ready", isAuthenticated: false, pathname: "/revisions" }),
    ).toBe(true);
    expect(
      shouldRedirectToLogin({ status: "ready", isAuthenticated: false, pathname: "/login" }),
    ).toBe(false);
    expect(
      shouldRedirectToLogin({ status: "ready", isAuthenticated: true, pathname: "/revisions" }),
    ).toBe(false);
  });

  it("redirects with replace navigation and remembers the page", () => {
    expect(loginRedirect({ pathname: "/revisions" })).toEqual({
      to: LOGIN_PATH,
      search: { returnTo: "/revisions" },
      replace: true,
    });
    expect(loginRedirect({ pathname: "/login" })).toEqual({ to: LOGIN_PATH, replace: true });
  });

  it("checks /api/me on load even when no session is stored yet", async () => {
    const calls = [];
    const request = async (url, options = {}) => {
      calls.push({ url, method: options.method ?? "GET" });
      return { data: { user: liveUser }, warnings: [] };
    };
    const store = createSessionStore({
      storage: createMemoryStorage(),
      latency: 0,
      mock: false,
      request,
    });

    const { data } = await store.refresh();

    expect(calls).toEqual([{ url: "/me", method: "GET" }]);
    expect(data.user.role).toBe("officer");
    expect(store.current().user.email).toBe("officer@northfield.edu");
  });

  it("clears a stale stored session when /api/me reports no user", async () => {
    const storage = createMemoryStorage();
    const first = createSessionStore({ storage, latency: 0 });
    await first.signIn({ email: "officer@northfield.edu", password: MOCK_PASSWORD });

    const request = async () => ({ data: { user: null }, warnings: [] });
    const store = createSessionStore({ storage, latency: 0, mock: false, request });

    const { data } = await store.refresh();

    expect(data.user).toBeNull();
    expect(store.current()).toBeNull();
  });

  it("redirects an unauthenticated reload but keeps a signed-in reload on the page", async () => {
    const storage = createMemoryStorage();
    const anonymous = createSessionStore({ storage, latency: 0 });
    const { data: anon } = await anonymous.refresh();
    expect(
      shouldRedirectToLogin({
        status: "ready",
        isAuthenticated: Boolean(anon.user),
        pathname: "/revisions",
      }),
    ).toBe(true);

    await anonymous.signIn({ email: "officer@northfield.edu", password: MOCK_PASSWORD });
    const reloaded = createSessionStore({ storage, latency: 0 });
    const { data } = await reloaded.refresh();
    expect(
      shouldRedirectToLogin({
        status: "ready",
        isAuthenticated: Boolean(data.user),
        pathname: "/revisions",
      }),
    ).toBe(false);
  });

  it("clears the loading state and lands on /login when /api/me answers 401", async () => {
    let loading = true;
    let status = "loading";
    let isAuthenticated = false;

    const request = async () => {
      throw Object.assign(new Error("Unauthorized"), { status: 401, kind: "unauthenticated" });
    };
    const store = createSessionStore({
      storage: createMemoryStorage(),
      latency: 0,
      mock: false,
      request,
    });

    const session = await checkSessionOnLoad({
      refresh: () => store.refresh(),
      current: () => store.current(),
      onSettled: (next) => {
        loading = false;
        status = "ready";
        isAuthenticated = Boolean(next?.user);
      },
    });

    expect(session).toBeNull();
    expect(loading).toBe(false);
    expect(status).toBe("ready");
    expect(shouldRedirectToLogin({ status, isAuthenticated, pathname: "/" })).toBe(true);
    expect(loginRedirect({ pathname: "/" })).toEqual({
      to: LOGIN_PATH,
      search: { returnTo: "/" },
      replace: true,
    });
  });

  it("clears the loading state when /api/me answers 404", async () => {
    let loading = true;
    const request = async () => {
      throw Object.assign(new Error("Not found"), { status: 404, kind: "not_found" });
    };
    const store = createSessionStore({
      storage: createMemoryStorage(),
      latency: 0,
      mock: false,
      request,
    });

    const session = await checkSessionOnLoad({
      refresh: () => store.refresh(),
      current: () => store.current(),
      onSettled: () => {
        loading = false;
      },
    });

    expect(session).toBeNull();
    expect(loading).toBe(false);
  });

  it("clears the loading state on a network failure or a thrown check", async () => {
    let loading = true;
    const request = async () => {
      throw Object.assign(new Error("Offline"), { status: 0, kind: "network" });
    };
    const store = createSessionStore({
      storage: createMemoryStorage(),
      latency: 0,
      mock: false,
      request,
    });

    const session = await checkSessionOnLoad({
      refresh: () => store.refresh(),
      current: () => store.current(),
      onSettled: () => {
        loading = false;
      },
    });
    expect(session).toBeNull();
    expect(loading).toBe(false);

    loading = true;
    await checkSessionOnLoad({
      refresh: () => {
        throw new Error("boom");
      },
      current: () => null,
      onSettled: () => {
        loading = false;
      },
    });
    expect(loading).toBe(false);
  });

  it("keeps a stored session when the session check cannot reach the service", async () => {
    const storage = createMemoryStorage();
    const seeded = createSessionStore({ storage, latency: 0 });
    await seeded.signIn({ email: "officer@northfield.edu", password: MOCK_PASSWORD });

    const request = async () => {
      throw Object.assign(new Error("Offline"), { status: 0, kind: "network" });
    };
    const store = createSessionStore({ storage, latency: 0, mock: false, request });

    const session = await checkSessionOnLoad({
      refresh: () => store.refresh(),
      current: () => store.current(),
      onSettled: () => {},
    });

    expect(session.user.role).toBe("officer");
  });

  it("clears the loading state in finally so the loader can never hang", () => {
    const source = read("lib/PortalAuthContext.jsx");
    expect(source).toMatch(/sessionStore\s*\.refresh\(\)/);
    expect(source).toContain("checkSessionOnLoad");
    expect(source).toContain('setStatus("ready")');
    expect(source).not.toContain("if (!restored?.user)");

    const helper = read("lib/auth-routing.js");
    expect(helper).toMatch(/finally\s*{\s*onSettled\?\.\(session\);/);
  });

  it("gates every portal page behind the loading screen and login redirect", () => {
    const source = read("routes/_site.jsx");
    expect(source).toContain("SessionLoadingScreen");
    expect(source).toContain("shouldRedirectToLogin");
    expect(source).toContain("loginRedirect");
    expect(source).toContain("useNavigate");
    expect(source).toContain("navigate(loginRedirect(");
    expect(source).toMatch(/if \(status === "loading"\) return <SessionLoadingScreen \/>/);
    expect(source).toContain("usePortalAuth");
  });

  it("never blocks the sign-in page behind the session check", () => {
    const login = read("routes/login.jsx");
    expect(login).not.toContain("SessionLoadingScreen");
    expect(login).not.toMatch(/status === "loading"/);
    expect(login).toMatch(/status === "ready" && isAuthenticated/);
  });
});

describe("logout redirect", () => {
  it("navigates to /login with replace after the session is cleared", () => {
    expect(logoutNavigation()).toEqual({ to: "/login", replace: true });

    const menu = read("components/shell/SessionMenu.jsx");
    expect(menu).toMatch(/await signOut\(\);[\s\S]*?navigate\(logoutNavigation\(\)\)/);

    const profile = read("components/profile/ProfilePage.jsx");
    expect(profile).toMatch(/await signOut\(\);[\s\S]*?navigate\(logoutNavigation\(\)\)/);

    const denied = read("components/auth/AccessDenied.jsx");
    expect(denied).toMatch(/await signOut\(\);[\s\S]*?navigate\(logoutNavigation\(\)\)/);
  });

  it("clears the session store before the redirect helper is used", async () => {
    const storage = createMemoryStorage();
    const store = createSessionStore({ storage, latency: 0 });
    await store.signIn({ email: "officer@northfield.edu", password: MOCK_PASSWORD });
    expect(store.current()).not.toBeNull();

    await store.signOut();

    expect(store.current()).toBeNull();
    expect(logoutNavigation()).toEqual({ to: "/login", replace: true });
  });
});