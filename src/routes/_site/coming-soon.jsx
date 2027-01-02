import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft, LockKeyhole } from "lucide-react";
import { moduleMeta } from "@/lib/nav";

export const Route = createFileRoute("/_site/coming-soon")({
  validateSearch: (search) => ({
    module: typeof search.module === "string" ? search.module : undefined,
  }),
  head: () => ({
    meta: [{ title: "Planned module | Northfield University" }],
  }),
  component: ComingSoonPage,
});

function ComingSoonPage() {
  const { module } = Route.useSearch();
  const meta = moduleMeta(module ?? "revisions");

  return (
    <div className="max-w-3xl">
      <header className="border-b border-portal-rule pb-5">
        <p className="flex flex-wrap items-center gap-2 text-[10.5px] font-semibold uppercase tracking-[0.16em] text-portal-brass">
          Planned module
          <span className="inline-flex items-center gap-1.5 rounded-full border border-portal-brass/30 bg-portal-brass/[0.07] px-2 py-0.5 text-[10px] tracking-[0.1em]">
            <LockKeyhole aria-hidden="true" strokeWidth={2} className="h-3 w-3" />
            Not built yet
          </span>
        </p>
        <h1 className="mt-3 font-heading text-[26px] font-semibold leading-tight tracking-tight text-foreground sm:text-[30px]">
          {meta.title}
        </h1>
        <p className="mt-2 max-w-2xl text-[13.5px] leading-6 text-muted-foreground">
          {meta.summary}
        </p>
      </header>

      <section className="mt-6 rounded-md border border-portal-rule bg-card">
        <h2 className="border-b border-portal-rule px-5 py-3 text-[12px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">
          Planned scope
        </h2>
        <ul className="divide-y divide-portal-rule/60">
          {meta.includes.map((item) => (
            <li key={item} className="flex items-start gap-3 px-5 py-3 text-[13px] text-foreground">
              <span
                aria-hidden="true"
                className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-portal-brass"
              />
              {item}
            </li>
          ))}
        </ul>
      </section>

      <p className="mt-4 text-[12.5px] leading-6 text-muted-foreground">
        The timetable, academic calendar, course offerings, venues, revisions, approvals and
        audit trail are live. Invigilation duties are next.
      </p>

      <Link
        to="/"
        className="mt-6 inline-flex h-9 items-center gap-2 rounded-[4px] border border-input bg-card px-3 text-[12.5px] font-medium text-foreground transition-colors hover:bg-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-portal-accent/35 focus-visible:ring-offset-2"
      >
        <ArrowLeft aria-hidden="true" strokeWidth={1.8} className="h-3.5 w-3.5" />
        Back to the examination timetable
      </Link>
    </div>
  );
}