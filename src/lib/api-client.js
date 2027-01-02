/**
 * Shared API client for the examination timetable backend.
 *
 * Porting note: the only Next.js specific change is the env variable name
 * (NEXT_PUBLIC_API_BASE_URL instead of VITE_API_BASE_URL); every call site stays
 * the same because the client always resolves to an absolute base path.
 */
import { INSTITUTION } from "@/lib/institution";
import { mockRevisionStore } from "@/lib/mock-revisions";
import { toPublicRows } from "@/lib/timetable";
import { ApiError, ERROR_KIND, errorFromStatus, kindForStatus } from "@/lib/api-errors";

export { ApiError, ERROR_KIND, errorFromStatus, kindForStatus };

const env = typeof import.meta !== "undefined" && import.meta.env ? import.meta.env : {};

export const API_BASE_URL = String(
  env.VITE_API_BASE_URL || env.NEXT_PUBLIC_API_BASE_URL || "/api",
).replace(/\/+$/, "");

/** Flip to false (or set VITE_USE_MOCK_DATA=false) once the backend routes are live. */
export const USE_MOCK_DATA =
  String(env.VITE_USE_MOCK_DATA ?? env.NEXT_PUBLIC_USE_MOCK_DATA ?? "true") !== "false";

const MUTATING_METHODS = new Set(["POST", "PUT", "PATCH", "DELETE"]);

let csrfToken = null;
let sessionExpiredHandler = null;

export function setCsrfToken(token) {
  csrfToken = token || null;
}

export function getCsrfToken() {
  return csrfToken;
}

/** Registered by the app shell so a 401 can route the user back to sign-in. */
export function setSessionExpiredHandler(handler) {
  sessionExpiredHandler = typeof handler === "function" ? handler : null;
}

export function isMutatingMethod(method = "GET") {
  return MUTATING_METHODS.has(String(method).toUpperCase());
}

/** fetch options for every call: same-origin credentials plus CSRF on mutations. */
export function buildRequestOptions({ method = "GET", body, token, signal } = {}) {
  const upperMethod = String(method).toUpperCase();
  const headers = { Accept: "application/json" };
  const options = { method: upperMethod, credentials: "same-origin", headers };

  if (isMutatingMethod(upperMethod)) {
    const csrf = token ?? csrfToken;
    if (csrf) headers["X-CSRF-Token"] = csrf;
  }

  if (body !== undefined && body !== null) {
    headers["Content-Type"] = "application/json";
    options.body = typeof body === "string" ? body : JSON.stringify(body);
  }

  if (signal) options.signal = signal;

  return options;
}

/** Reads the { ok, data, warnings } / { ok, error } envelope. */
export function readEnvelope(payload, status = 200) {
  if (payload && typeof payload === "object" && payload.ok === false) {
    throw errorFromStatus(status || 400, payload);
  }

  if (payload && typeof payload === "object" && payload.ok === true) {
    return {
      data: payload.data ?? null,
      warnings: Array.isArray(payload.warnings) ? payload.warnings : [],
    };
  }

  return {
    data: payload ?? null,
    warnings: [
      {
        code: "envelope_missing",
        message: "The server response was not in the expected envelope.",
      },
    ],
  };
}

export async function apiRequest(path, { method = "GET", body, signal, token } = {}) {
  const url = `${API_BASE_URL}${String(path).startsWith("/") ? path : `/${path}`}`;

  let response;
  try {
    response = await fetch(url, buildRequestOptions({ method, body, signal, token }));
  } catch (error) {
    if (error && error.name === "AbortError") throw error;
    throw new ApiError(
      "The examinations service could not be reached. Check your connection and try again.",
      { kind: ERROR_KIND.NETWORK },
    );
  }

  let payload = null;
  const text = await response.text();
  if (text) {
    try {
      payload = JSON.parse(text);
    } catch {
      payload = null;
    }
  }

  if (response.status === 401) {
    if (sessionExpiredHandler) sessionExpiredHandler();
    throw errorFromStatus(401, payload);
  }

  if (!response.ok) throw errorFromStatus(response.status, payload);

  return readEnvelope(payload, response.status);
}

export function publicTimetablePdfUrl(revision) {
  const suffix = revision ? `?revision=${encodeURIComponent(revision)}` : "";
  return `${API_BASE_URL}/public-timetable-pdf${suffix}`;
}

/**
 * Public timetable for the published revision only.
 * Mock mode reads the same store the workflow writes to, so approving a
 * revision changes this view and nothing else.
 */
export async function fetchPublicTimetable({ signal } = {}) {
  if (USE_MOCK_DATA) {
    await new Promise((resolve) => setTimeout(resolve, 320));
    const published = mockRevisionStore.latestPublished();
    const revisionNumber = published?.revision ?? null;
    return {
      entries: toPublicRows(published?.entries ?? []),
      revision: revisionNumber,
      publishedAt: published?.publishedAt ?? null,
      period: INSTITUTION.period,
      newerRevisions: revisionNumber ? mockRevisionStore.newerThan(revisionNumber) : [],
      warnings: [],
    };
  }

  const { data, warnings } = await apiRequest("/public-timetable", { signal });
  return {
    entries: toPublicRows(Array.isArray(data?.entries) ? data.entries : []),
    revision: data?.revision ?? null,
    publishedAt: data?.publishedAt ?? null,
    period: data?.period ?? INSTITUTION.period,
    newerRevisions: Array.isArray(data?.newerRevisions) ? data.newerRevisions : [],
    warnings,
  };
}