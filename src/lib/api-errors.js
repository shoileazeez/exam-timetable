/**
 * Shared error surface for every API call.
 *
 * Kept in its own module so the mock backend and the workflow rules can throw
 * the same ApiError the HTTP client throws, without importing the client.
 */
export const ERROR_KIND = {
  UNAUTHENTICATED: "unauthenticated",
  FORBIDDEN: "forbidden",
  VALIDATION: "validation",
  NOT_FOUND: "not_found",
  CONFLICT: "conflict",
  SERVER: "server",
  NETWORK: "network",
  UNKNOWN: "unknown",
};

export const STATUS_MESSAGES = {
  400: "Some of the submitted details are not valid.",
  401: "Your session has expired. Sign in again to continue.",
  403: "You do not have permission to view this resource.",
  404: "The requested record could not be found.",
  409: "This revision was changed by someone else. Reload and try again.",
  422: "Some of the submitted details are not valid.",
  500: "The examinations service is temporarily unavailable. Try again shortly.",
};

export class ApiError extends Error {
  constructor(
    message,
    { status = 0, kind = ERROR_KIND.UNKNOWN, code = null, fields = null, warnings = null } = {},
  ) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.kind = kind;
    this.code = code;
    this.fields = fields;
    this.warnings = Array.isArray(warnings) ? warnings : null;
  }
}

export function kindForStatus(status) {
  if (status === 401) return ERROR_KIND.UNAUTHENTICATED;
  if (status === 403) return ERROR_KIND.FORBIDDEN;
  if (status === 404) return ERROR_KIND.NOT_FOUND;
  if (status === 409) return ERROR_KIND.CONFLICT;
  if (status === 400 || status === 422) return ERROR_KIND.VALIDATION;
  if (status >= 500) return ERROR_KIND.SERVER;
  return ERROR_KIND.UNKNOWN;
}

export function errorMessageFrom(payload, status) {
  const envelopeError = payload && typeof payload === "object" ? payload.error : null;
  if (typeof envelopeError === "string" && envelopeError.trim()) return envelopeError;
  if (envelopeError && typeof envelopeError === "object" && envelopeError.message) {
    return String(envelopeError.message);
  }
  return STATUS_MESSAGES[status] ?? "The request could not be completed.";
}

/** Builds the ApiError the envelope describes, keeping fields and warnings. */
export function errorFromStatus(status, payload) {
  const envelopeError = payload && typeof payload === "object" ? payload.error : null;
  const isObject = envelopeError && typeof envelopeError === "object";
  const warnings =
    payload && typeof payload === "object" && Array.isArray(payload.warnings)
      ? payload.warnings
      : null;

  return new ApiError(errorMessageFrom(payload, status), {
    status,
    kind: kindForStatus(status),
    code: isObject ? envelopeError.code ?? null : null,
    fields: isObject ? envelopeError.fields ?? null : null,
    warnings,
  });
}