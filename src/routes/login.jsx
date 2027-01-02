import { createFileRoute, Link, Navigate, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { ArrowLeft, Eye, EyeOff, Loader2, Lock, Mail } from "lucide-react";
import { MOCK_ACCOUNTS, MOCK_PASSWORD } from "@/lib/auth-api";
import { USE_MOCK_DATA } from "@/lib/api-client";
import { roleLabel } from "@/lib/nav";
import { usePortalAuth } from "@/lib/PortalAuthContext";
import { homePathFor, safeReturnTo } from "@/lib/roles";
import LoginBrandPanel from "@/components/auth/LoginBrandPanel";
import ThemeToggle from "@/components/shell/ThemeToggle";

export const Route = createFileRoute("/login")({
  validateSearch: (search) => ({
    returnTo: typeof search.returnTo === "string" ? search.returnTo : undefined,
  }),
  head: () => ({
    meta: [
      { title: "Sign in | Northfield University" },
      {
        name: "description",
        content: "Sign in to draft, review and publish examination timetable revisions.",
      },
    ],
  }),
  component: SignInPage,
});

const inputClass =
  "h-11 w-full rounded-[4px] border border-input bg-card pl-10 text-[13px] text-foreground placeholder:text-muted-foreground/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-portal-accent/35 focus-visible:ring-offset-1 focus-visible:ring-offset-background";
const labelClass =
  "block text-[10.5px] font-semibold uppercase tracking-[0.12em] text-muted-foreground";

function validateCredentials(email, password) {
  const fields = {};
  const address = String(email ?? "").trim();
  if (!address) fields.email = "Enter your institutional email.";
  else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(address)) {
    fields.email = "Enter a valid institutional email address.";
  }
  if (!String(password ?? "")) fields.password = "Enter your password.";
  return fields;
}

function SignInPage() {
  const { returnTo } = Route.useSearch();
  const { signIn, isAuthenticated, role, status, expired } = usePortalAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [localErrors, setLocalErrors] = useState({});
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);

  // The sign-in form always renders straight away: /login is never held behind
  // the session check. A signed-in visitor is sent on once that check settles.
  if (status === "ready" && isAuthenticated && !busy) {
    return <Navigate to={safeReturnTo(returnTo, homePathFor(role))} replace />;
  }

  const handleSignIn = async (nextEmail, nextPassword) => {
    setBusy(true);
    setError(null);
    setLocalErrors({});
    try {
      const user = await signIn(nextEmail, nextPassword);
      navigate({ to: safeReturnTo(returnTo, homePathFor(user.role)) });
    } catch (signInError) {
      setError(signInError);
    } finally {
      setBusy(false);
    }
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    const fields = validateCredentials(email, password);
    if (Object.keys(fields).length) {
      setLocalErrors(fields);
      setError(null);
      return;
    }
    setLocalErrors({});
    handleSignIn(email, password);
  };

  const fieldErrors = { ...(error?.fields ?? {}), ...localErrors };
  const generalError = error && !Object.keys(fieldErrors).length ? error.message : null;

  return (
    <div className="flex min-h-screen flex-col bg-background text-foreground lg:flex-row">
      <LoginBrandPanel />

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex items-center justify-between gap-3 px-4 py-4 sm:px-6 lg:px-10">
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 rounded-[3px] text-[12px] font-medium text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-portal-accent/35 focus-visible:ring-offset-2"
          >
            <ArrowLeft aria-hidden="true" strokeWidth={1.8} className="h-3.5 w-3.5" />
            Public timetable
          </Link>
          <ThemeToggle />
        </header>

        <main className="flex flex-1 items-start justify-center px-4 pb-12 pt-2 sm:px-6 lg:items-center lg:px-10 lg:pb-16">
          <section aria-labelledby="signin-form" className="w-full max-w-[420px]">
            <div className="rounded-md border border-portal-rule bg-card">
              <div className="border-b border-portal-rule px-5 py-4">
                <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-portal-brass">
                  Registry · Secure access
                </p>
                <h1
                  id="signin-form"
                  className="mt-1.5 font-heading text-[19px] font-semibold leading-tight text-foreground"
                >
                  Institutional sign in
                </h1>
                <p className="mt-1 text-[12px] leading-5 text-muted-foreground">
                  Use your university email address to enter the portal.
                </p>
              </div>

              <form noValidate onSubmit={handleSubmit} className="space-y-3.5 px-5 py-4">
                {expired ? (
                  <p
                    role="status"
                    className="rounded-[4px] border border-status-pending/25 bg-status-pending-soft px-3 py-2 text-[12px] leading-5 text-status-pending"
                  >
                    Your session expired. Sign in again to continue.
                  </p>
                ) : null}

                {generalError ? (
                  <p
                    role="alert"
                    className="rounded-[4px] border border-status-rejected/30 bg-status-rejected-soft px-3 py-2 text-[12px] leading-5 text-status-rejected"
                  >
                    {generalError}
                  </p>
                ) : null}

                <div className="space-y-1.5">
                  <label htmlFor="signin-email" className={labelClass}>
                    Email
                  </label>
                  <div className="relative">
                    <Mail
                      aria-hidden="true"
                      strokeWidth={1.7}
                      className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
                    />
                    <input
                      id="signin-email"
                      type="email"
                      autoComplete="email"
                      value={email}
                      onChange={(event) => {
                        setEmail(event.target.value);
                        if (localErrors.email) {
                          setLocalErrors((current) => ({ ...current, email: undefined }));
                        }
                      }}
                      placeholder="name@northfield.edu"
                      aria-invalid={Boolean(fieldErrors.email)}
                      aria-describedby={fieldErrors.email ? "signin-email-error" : undefined}
                      className={`${inputClass} pr-3 ${fieldErrors.email ? "border-status-rejected/60" : ""}`}
                    />
                  </div>
                  {fieldErrors.email ? (
                    <p
                      id="signin-email-error"
                      className="text-[11px] leading-4 text-status-rejected"
                    >
                      {fieldErrors.email}
                    </p>
                  ) : null}
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="signin-password" className={labelClass}>
                    Password
                  </label>
                  <div className="relative">
                    <Lock
                      aria-hidden="true"
                      strokeWidth={1.7}
                      className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
                    />
                    <input
                      id="signin-password"
                      type={showPassword ? "text" : "password"}
                      autoComplete="current-password"
                      value={password}
                      onChange={(event) => {
                        setPassword(event.target.value);
                        if (localErrors.password) {
                          setLocalErrors((current) => ({ ...current, password: undefined }));
                        }
                      }}
                      placeholder="Your password"
                      aria-invalid={Boolean(fieldErrors.password)}
                      aria-describedby={fieldErrors.password ? "signin-password-error" : undefined}
                      className={`${inputClass} pr-11 ${fieldErrors.password ? "border-status-rejected/60" : ""}`}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((current) => !current)}
                      aria-label={showPassword ? "Hide password" : "Show password"}
                      aria-pressed={showPassword}
                      title={showPassword ? "Hide password" : "Show password"}
                      className="absolute right-2 top-1/2 grid h-8 w-8 -translate-y-1/2 place-items-center rounded-[3px] text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-portal-accent/35"
                    >
                      {showPassword ? (
                        <EyeOff aria-hidden="true" strokeWidth={1.7} className="h-4 w-4" />
                      ) : (
                        <Eye aria-hidden="true" strokeWidth={1.7} className="h-4 w-4" />
                      )}
                    </button>
                  </div>
                  {fieldErrors.password ? (
                    <p
                      id="signin-password-error"
                      className="text-[11px] leading-4 text-status-rejected"
                    >
                      {fieldErrors.password}
                    </p>
                  ) : null}
                </div>

                <button
                  type="submit"
                  disabled={busy}
                  className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-[4px] bg-primary px-3 text-[13px] font-medium text-primary-foreground transition-colors hover:bg-primary/90 disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-portal-accent/40 focus-visible:ring-offset-2"
                >
                  {busy ? (
                    <Loader2
                      aria-hidden="true"
                      strokeWidth={1.9}
                      className="h-3.5 w-3.5 animate-spin"
                    />
                  ) : null}
                  {busy ? "Signing in" : "Sign in"}
                </button>
              </form>

              <div className="border-t border-portal-rule px-5 py-4">
                <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">
                  Role-scoped access
                </p>
                <ul className="mt-2 space-y-1 text-[11.5px] leading-5 text-muted-foreground">
                  <li>
                    <span className="font-medium text-foreground">Student</span> · read the
                    published timetable only.
                  </li>
                  <li>
                    <span className="font-medium text-foreground">Exams Officer</span> · draft
                    revisions and submit for approval.
                  </li>
                  <li>
                    <span className="font-medium text-foreground">HOD / Dean</span> · approve and
                    publish, or reject with a note.
                  </li>
                </ul>
              </div>

              {USE_MOCK_DATA ? (
                <div className="border-t border-portal-rule px-5 py-4">
                  <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">
                    Prototype accounts
                  </p>
                  <p className="mt-1 text-[11.5px] leading-5 text-muted-foreground">
                    Mock data. The password for every account is{" "}
                    <span className="font-mono text-[11px] text-foreground">{MOCK_PASSWORD}</span>.
                  </p>
                  <ul className="mt-2 divide-y divide-portal-rule/60">
                    {MOCK_ACCOUNTS.map((account) => (
                      <li
                        key={account.id}
                        className="flex items-center justify-between gap-3 py-2"
                      >
                        <span className="min-w-0">
                          <span className="block truncate text-[12px] font-medium text-foreground">
                            {roleLabel(account.role)}
                          </span>
                          <span className="block truncate font-mono text-[10.5px] text-muted-foreground">
                            {account.email}
                          </span>
                        </span>
                        <button
                          type="button"
                          onClick={() => handleSignIn(account.email, MOCK_PASSWORD)}
                          disabled={busy}
                          aria-label={`Sign in as ${roleLabel(account.role)}`}
                          className="inline-flex h-7 shrink-0 items-center rounded-[3px] border border-input bg-card px-2 text-[11.5px] font-medium text-foreground transition-colors hover:bg-secondary disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-portal-accent/35 focus-visible:ring-offset-1"
                        >
                          Sign in
                        </button>
                      </li>
                    ))}
                  </ul>
                </div>
              ) : null}
            </div>

            <p className="mt-3 text-[11px] leading-5 text-muted-foreground">
              Sign-in is scoped to this portal. Contact the Examinations and Records Office if your
              role is wrong.
            </p>
          </section>
        </main>
      </div>
    </div>
  );
}