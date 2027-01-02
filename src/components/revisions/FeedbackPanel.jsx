import { AlertTriangle } from "lucide-react";

const TITLES = {
  conflict: "Conflict with the current revision",
  validation: "Check the details below",
  forbidden: "Your role cannot do this",
  unauthenticated: "Your session has expired",
  not_found: "That revision no longer exists",
  network: "The examinations service is unreachable",
};

const FALLBACK = "The action could not be completed";

const FIELD_LABELS = {
  code: "Course code",
  title: "Course title",
  date: "Date",
  startTime: "Start time",
  endTime: "End time",
  venue: "Venue",
  cohort: "Cohort",
  note: "Rejection note",
  entries: "Papers",
  email: "Email",
  password: "Password",
  invigilator: "Invigilator",
  role: "Duty role",
  status: "Status",
};

/**
 * Shows what the API envelope reported: field errors (422), a conflict (409)
 * and any warnings returned with the response.
 */
export default function FeedbackPanel({ error, warnings = [] }) {
  const fields = error?.fields ? Object.entries(error.fields) : [];
  const clashWarnings = error?.warnings ?? [];
  const extraWarnings = warnings ?? [];

  if (!error && !clashWarnings.length && !extraWarnings.length) return null;

  const warningOnly = !error;
  const title = error ? TITLES[error.kind] ?? FALLBACK : "Warnings";

  return (
    <div
      role="alert"
      className={`no-print rounded-md border px-4 py-3.5 ${
        warningOnly
          ? "border-status-pending/30 bg-status-pending-soft"
          : "border-status-rejected/30 bg-status-rejected-soft"
      }`}
    >
      <p
        className={`flex items-center gap-2 text-[12.5px] font-semibold ${
          warningOnly ? "text-status-pending" : "text-status-rejected"
        }`}
      >
        <AlertTriangle aria-hidden="true" strokeWidth={1.8} className="h-4 w-4 shrink-0" />
        {title}
      </p>

      {error?.message ? (
        <p className="mt-1.5 text-[12.5px] leading-6 text-foreground/90">{error.message}</p>
      ) : null}

      {fields.length ? (
        <ul className="mt-2 space-y-1">
          {fields.map(([field, message]) => (
            <li key={field} className="text-[12px] leading-5 text-foreground/90">
              <span className="font-semibold">{FIELD_LABELS[field] ?? field}:</span> {message}
            </li>
          ))}
        </ul>
      ) : null}

      {[...clashWarnings, ...extraWarnings].length ? (
        <ul className="mt-2 space-y-1">
          {[...clashWarnings, ...extraWarnings].map((warning, index) => (
            <li
              key={`${warning.code ?? "warning"}-${index}`}
              className="text-[12px] leading-5 text-foreground/90"
            >
              {warning.message}
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}