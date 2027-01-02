import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  ApiError,
  ERROR_KIND,
  apiRequest,
  buildRequestOptions,
  readEnvelope,
  setCsrfToken,
  setSessionExpiredHandler,
} from "@/lib/api-client";

const jsonResponse = (status, body) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json" },
  });

function stubFetch(handler) {
  const fetchMock = vi.fn(handler);
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}

beforeEach(() => {
  setCsrfToken(null);
  setSessionExpiredHandler(null);
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("buildRequestOptions", () => {
  it("sends same-origin credentials on reads and no CSRF header", () => {
    const options = buildRequestOptions({ method: "GET" });

    expect(options.method).toBe("GET");
    expect(options.credentials).toBe("same-origin");
    expect(options.headers["X-CSRF-Token"]).toBeUndefined();
    expect(options.body).toBeUndefined();
  });

  it("adds X-CSRF-Token and a JSON content type on POST", () => {
    setCsrfToken("csrf-abc");

    const options = buildRequestOptions({ method: "post", body: { venue: "Hall B" } });

    expect(options.method).toBe("POST");
    expect(options.credentials).toBe("same-origin");
    expect(options.headers["X-CSRF-Token"]).toBe("csrf-abc");
    expect(options.headers["Content-Type"]).toBe("application/json");
    expect(options.body).toBe('{"venue":"Hall B"}');
  });

  it("adds X-CSRF-Token on PUT and DELETE", () => {
    const put = buildRequestOptions({ method: "PUT", body: { a: 1 }, token: "t-1" });
    const del = buildRequestOptions({ method: "DELETE", token: "t-2" });

    expect(put.headers["X-CSRF-Token"]).toBe("t-1");
    expect(del.headers["X-CSRF-Token"]).toBe("t-2");
  });
});

describe("readEnvelope", () => {
  it("returns data and warnings from a success envelope", () => {
    const result = readEnvelope({ ok: true, data: { revision: 4 }, warnings: [{ code: "stale" }] });

    expect(result.data).toEqual({ revision: 4 });
    expect(result.warnings).toEqual([{ code: "stale" }]);
  });

  it("throws an ApiError when the envelope reports failure", () => {
    expect(() => readEnvelope({ ok: false, error: "Revision already published" }, 409)).toThrow(
      ApiError,
    );
  });

  it("flags a response that is not wrapped in the envelope", () => {
    const result = readEnvelope({ revision: 4 });

    expect(result.data).toEqual({ revision: 4 });
    expect(result.warnings[0].code).toBe("envelope_missing");
  });
});

describe("apiRequest", () => {
  it("passes same-origin credentials and unwraps the envelope", async () => {
    const fetchMock = stubFetch(async () =>
      jsonResponse(200, { ok: true, data: { revision: 4, entries: [] }, warnings: [] }),
    );

    const result = await apiRequest("/public-timetable");

    expect(result.data).toEqual({ revision: 4, entries: [] });
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(fetchMock.mock.calls[0][1].credentials).toBe("same-origin");
    expect(fetchMock.mock.calls[0][1].headers["X-CSRF-Token"]).toBeUndefined();
  });

  it("resolves the login endpoint to /api/login", async () => {
    const fetchMock = stubFetch(async () =>
      jsonResponse(200, { ok: true, data: { user: null, csrfToken: "t" }, warnings: [] }),
    );

    await apiRequest("/login", {
      method: "POST",
      body: { email: "officer@northfield.edu", password: "northfield" },
    });

    expect(fetchMock.mock.calls[0][0]).toBe("/api/login");
    expect(fetchMock.mock.calls[0][1].method).toBe("POST");
    expect(fetchMock.mock.calls[0][1].credentials).toBe("same-origin");
  });

  it("sends the CSRF token on a mutating request", async () => {
    setCsrfToken("csrf-xyz");
    const fetchMock = stubFetch(async () => jsonResponse(200, { ok: true, data: { id: "r5" } }));

    await apiRequest("/revisions", { method: "POST", body: { note: "draft" } });

    expect(fetchMock.mock.calls[0][1].headers["X-CSRF-Token"]).toBe("csrf-xyz");
  });

  it("calls the session-expiration handler and throws on 401", async () => {
    const onExpired = vi.fn();
    setSessionExpiredHandler(onExpired);
    stubFetch(async () => jsonResponse(401, { ok: false, error: "Session expired" }));

    await expect(apiRequest("/revisions")).rejects.toMatchObject({
      name: "ApiError",
      status: 401,
      kind: ERROR_KIND.UNAUTHENTICATED,
      message: "Session expired",
    });
    expect(onExpired).toHaveBeenCalledTimes(1);
  });

  it("maps 403 to a forbidden error", async () => {
    stubFetch(async () => jsonResponse(403, { ok: false, error: "Not permitted" }));

    await expect(apiRequest("/revisions")).rejects.toMatchObject({
      status: 403,
      kind: ERROR_KIND.FORBIDDEN,
    });
  });

  it("maps 409 to a conflict error", async () => {
    stubFetch(async () =>
      jsonResponse(409, { ok: false, error: { message: "Revision changed", code: "conflict" } }),
    );

    await expect(apiRequest("/revisions", { method: "PUT", body: {} })).rejects.toMatchObject({
      status: 409,
      kind: ERROR_KIND.CONFLICT,
      code: "conflict",
      message: "Revision changed",
    });
  });

  it("maps 422 to a validation error and keeps field details", async () => {
    stubFetch(async () =>
      jsonResponse(422, {
        ok: false,
        error: { message: "Invalid venue", fields: { venue: "Unknown hall" } },
      }),
    );

    await expect(apiRequest("/revisions", { method: "POST", body: {} })).rejects.toMatchObject({
      status: 422,
      kind: ERROR_KIND.VALIDATION,
      fields: { venue: "Unknown hall" },
    });
  });

  it("maps 500 to a server error with a readable message", async () => {
    stubFetch(async () => jsonResponse(500, null));

    await expect(apiRequest("/public-timetable")).rejects.toMatchObject({
      status: 500,
      kind: ERROR_KIND.SERVER,
      message: "The examinations service is temporarily unavailable. Try again shortly.",
    });
  });

  it("maps a network failure to a network error", async () => {
    stubFetch(async () => {
      throw new TypeError("Failed to fetch");
    });

    await expect(apiRequest("/public-timetable")).rejects.toMatchObject({
      kind: ERROR_KIND.NETWORK,
    });
  });
});