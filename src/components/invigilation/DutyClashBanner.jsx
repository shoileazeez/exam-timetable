import { AlertTriangle } from "lucide-react";

/** Lists every invigilator time clash found in the duty register. */
export default function DutyClashBanner({ clashes = [] }) {
  if (!clashes.length) return null;

  return (
    <section
      role="alert"
      className="rounded-md border border-status-rejected/30 bg-status-rejected-soft px-4 py-3"
    >
      <p className="flex items-center gap-2 text-[12.5px] font-semibold text-status-rejected">
        <AlertTriangle aria-hidden="true" strokeWidth={1.8} className="h-4 w-4 shrink-0" />
        {clashes.length} invigilator time {clashes.length === 1 ? "clash" : "clashes"}
      </p>
      <ul className="mt-1.5 space-y-1">
        {clashes.map((clash, index) => (
          <li
            key={`${clash.dutyIds.join("-")}-${index}`}
            className="text-[12px] leading-5 text-foreground/90"
          >
            {clash.message}
          </li>
        ))}
      </ul>
    </section>
  );
}