import InstitutionLogo from "@/components/brand/InstitutionLogo";
import { INSTITUTION } from "@/lib/institution";

function formatPublished(iso) {
  if (!iso) return "Not yet published";
  return new Date(iso).toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });
}

const termClass = "text-[10px] font-semibold uppercase tracking-[0.14em] text-muted-foreground";
const valueClass = "numeric mt-1 text-[13px] text-foreground";

export default function PageHeader({ revision, publishedAt, count }) {
  return (
    <header className="border-b border-portal-rule pb-5">
      <div className="flex flex-wrap items-start justify-between gap-x-10 gap-y-5">
        <div className="min-w-0 max-w-2xl">
          <div className="flex items-start gap-3">
            <InstitutionLogo className="mt-1 h-11 w-11 shrink-0 text-portal-accent" />
            <div className="min-w-0">
              <p className="text-[10.5px] font-semibold uppercase tracking-[0.18em] text-portal-brass">
                Registry · Examinations
              </p>
              <h1 className="mt-2 font-heading text-[26px] font-semibold leading-tight tracking-tight text-foreground sm:text-[31px]">
                Examination timetable
              </h1>
            </div>
          </div>
          <p className="mt-2 text-[13.5px] leading-6 text-muted-foreground">
            {INSTITUTION.period}. Published schedule for students, invigilators and departmental
            staff.
          </p>
        </div>

        <dl className="grid grid-cols-2 gap-x-8 gap-y-4 sm:grid-cols-4 lg:grid-cols-2">
          <div>
            <dt className={termClass}>Revision</dt>
            <dd className="numeric mt-1 font-mono text-[13px] font-medium text-foreground">
              {revision ?? "-"}
            </dd>
          </div>
          <div>
            <dt className={termClass}>Published</dt>
            <dd className={valueClass}>{formatPublished(publishedAt)}</dd>
          </div>
          <div>
            <dt className={termClass}>Papers</dt>
            <dd className={valueClass}>{count}</dd>
          </div>
          <div>
            <dt className={termClass}>Access</dt>
            <dd className={valueClass}>Public</dd>
          </div>
        </dl>
      </div>
    </header>
  );
}