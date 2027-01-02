import { describe, expect, it } from "vitest";
import { MOCK_PASSWORD, createSessionStore } from "@/lib/auth-api";
import { createMemoryStorage } from "@/lib/browser-storage";
import { API_BASE_URL, getCsrfToken } from "@/lib/api-client";
import {
  ACCESS,
  APPROVER_ROLES,
  REVISION_VIEWER_ROLES,
  homePathFor,
  resolveAccess,
  safeReturnTo,
} from "@/lib/roles";

const SESSION_KEY = "ettms.session.v1";

function freshStore() {
  return createSessionStore({ storage: createMemoryStorage(), latency: 0 });
}

describe("sign in", () => {
  it("signs an officer in, exposing the role and a CSRF token", async () => {
    const store = freshStore();

    const { data } = await store.signIn({
      email: "officer@northfield.edu",
      password: MOCK_PASSWORD,
    });

    expect(data.user.role).toBe("officer");
    expect(data.csrfToken).toMatch(/^mock-csrf-/);
    expect(store.current().user.email).toBe("officer@northfield.edu");
    expect(getCsrfToken()).toBe(data.csrfToken);
  });

  it("accepts the email regardless of case or padding", async () => {
    const store = freshStore();
    const { data } = await store.signIn({
      email: "  DEAN@northfield.edu ",
      password: MOCK_PASSWORD,
    });
    expect(data.user.role).toBe("dean");
  });

  it("rejects a wrong password with 401 and keeps no session", async () => {
    const store = freshStore();

    await expect(
      store.signIn({ email: "officer@northfield.edu", password: "not-the-password" }),
    ).rejects.toMatchObject({ status: 401, kind: "unauthenticated" });

    expect(store.current()).toBeNull();
  });

  it("rejects an unknown account with 401", async () => {
    const store = freshStore();
    await expect(
      store.signIn({ email: "nobody@northfield.edu", password: MOCK_PASSWORD }),
    ).rejects.toMatchObject({ status: 401 });
  });

  it("reports missing fields as 422 field errors", async () => {
    const store = freshStore();

    await expect(store.signIn({ email: "", password: "" })).rejects.toMatchObject({
      status: 422,
      kind: "validation",
      fields: { email: expect.any(String), password: expect.any(String) },
    });
  });
});

describe("live endpoints", () => {
  const liveUser = {
    id: "u-officer",
    name: "Ifeoma Balogun",
    email: "officer@northfield.edu",
    role: "officer",
  };

  it("posts credentials to /api/login", async () => {
    const calls = [];
    const request = async (path, options) => {
      calls.push({ path, options });
      return { data: { user: liveUser, csrfToken: "live-token" }, warnings: [] };
    };
    const store = createSessionStore({
      storage: createMemoryStorage(),
      latency: 0,
      mock: false,
      request,
    });

    await store.signIn({ email: "officer@northfield.edu", password: "secret" });

    expect(calls[0].path).toBe("/login");
    expect(`${API_BASE_URL}${calls[0].path}`).toBe("/api/login");
    expect(calls[0].options.method).toBe("POST");
  });

  it("verifies the session with GET /api/me and signs out with POST /api/logout", async () => {
    const calls = [];
    const request = async (path, options = {}) => {
      calls.push({ path, method: options.method ?? "GET" });
      if (path === "/login") {
        return { data: { user: liveUser, csrfToken: "live-token" }, warnings: [] };
      }
      if (path === "/me") return { data: { user: liveUser }, warnings: [] };
      return { data: null, warnings: [] };
    };
    const store = createSessionStore({
      storage: createMemoryStorage(),
      latency: 0,
      mock: false,
      request,
    });

    await store.signIn({ email: "officer@northfield.edu", password: "secret" });
    calls.length = 0;

    await store.refresh();
    await store.signOut();

    expect(calls[0]).toEqual({ path: "/me", method: "GET" });
    expect(calls[1]).toEqual({ path: "/logout", method: "POST" });
  });
});

describe("session persistence", () => {
  it("restores a stored session into a new store", async () => {
    const storage = createMemoryStorage();
    const first = createSessionStore({ storage, latency: 0 });
    await first.signIn({ email: "dean@northfield.edu", password: MOCK_PASSWORD });

    const second = createSessionStore({ storage, latency: 0 });

    expect(second.current().user.role).toBe("dean");
    expect(second.current().csrfToken).toBeTruthy();
  });

  it("reports the stored user on refresh and nothing after sign out", async () => {
    const store = freshStore();
    await store.signIn({ email: "hod@northfield.edu", password: MOCK_PASSWORD });

    expect((await store.refresh()).data.user.role).toBe("hod");

    await store.signOut();
    expect((await store.refresh()).data.user).toBeNull();
  });

  it("clears the session, the storage entry and the CSRF token on sign out", async () => {
    const storage = createMemoryStorage();
    const store = createSessionStore({ storage, latency: 0 });
    await store.signIn({ email: "student@northfield.edu", password: MOCK_PASSWORD });

    await store.signOut();

    expect(store.current()).toBeNull();
    expect(storage.get(SESSION_KEY)).toBeNull();
    expect(getCsrfToken()).toBeNull();
  });
});

describe("protected-route gating by role", () => {
  it("sends a signed-out visitor to sign in", () => {
    expect(resolveAccess(null, REVISION_VIEWER_ROLES)).toBe(ACCESS.SIGN_IN);
    expect(resolveAccess(undefined, APPROVER_ROLES)).toBe(ACCESS.SIGN_IN);
  });

  it("forbids a student from the revision workspace", () => {
    expect(resolveAccess("student", REVISION_VIEWER_ROLES)).toBe(ACCESS.FORBIDDEN);
    expect(resolveAccess("student", APPROVER_ROLES)).toBe(ACCESS.FORBIDDEN);
  });

  it("allows the officer and both approver roles", () => {
    REVISION_VIEWER_ROLES.forEach((role) => {
      expect(resolveAccess(role, REVISION_VIEWER_ROLES)).toBe(ACCESS.ALLOW);
    });
    expect(resolveAccess("officer", APPROVER_ROLES)).toBe(ACCESS.FORBIDDEN);
    expect(resolveAccess("hod", APPROVER_ROLES)).toBe(ACCESS.ALLOW);
  });

  it("keeps a public route open to a signed-in visitor", () => {
    expect(resolveAccess("student", [])).toBe(ACCESS.ALLOW);
  });
});

describe("post sign-in destination", () => {
  it("lands each role on the page it can use", () => {
    expect(homePathFor("officer")).toBe("/revisions");
    expect(homePathFor("dean")).toBe("/approvals");
    expect(homePathFor("hod")).toBe("/approvals");
    expect(homePathFor("student")).toBe("/");
  });

  it("only accepts same-origin paths as a return destination", () => {
    expect(safeReturnTo("/revisions")).toBe("/revisions");
    expect(safeReturnTo("/revisions/rev-7")).toBe("/revisions/rev-7");
    expect(safeReturnTo("//evil.example.com")).toBe("/");
    expect(safeReturnTo("https://evil.example.com")).toBe("/");
    expect(safeReturnTo("/login")).toBe("/");
    expect(safeReturnTo(undefined, "/approvals")).toBe("/approvals");
  });
});