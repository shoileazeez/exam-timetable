import { formatExamDate } from "@/lib/timetable";
import { revisionDiff } from "@/lib/revision-workflow";
import ChangeDiffCards from "./ChangeDiffCards";
import ChangeKpiStrip from "./ChangeKpiStrip";

function EntryLine({ entry, tone }) {
  return (
    <li className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5 py-1 text-[12px] leading-5">
      <span className="font-mono text-[11.5px] font-medium text-foreground">{entry.code}</span>
      <span className="min-w-0 text-muted-foreground">{entry.title}</span>
      <span className="numeric ml-auto whitespace-nowrap text-[11px] text-muted-foreground">
        {tone === "removed" ? "removed" : `${formatExamDate(entry.date)} · ${entry.startTime}`}
      </span>
    </li>
  );
}

function Group({ title, entries, tone }) {
  if (!entries.length) return null;
  return (
    <div>
      <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">
        {title} ({entries.length})
      </p>
      <ul className="mt-1 divide-y divide-portal-rule/50">
        {entries.map((entry) => (
          <EntryLine key={`${tone}-${entry.id}`} entry={entry} tone={tone} />
        ))}
      </ul>
    </div>
  );
}

/** What this revision changes against the revision students currently see. */
export default function ChangeSummary({ revision, published }) {
  if (!published) return null;
  const changes = revisionDiff(revision, published);

  return (
    <section
      aria-labelledby="change-summary"
      className="no-print rounded-md border border-portal-rule bg-card"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-portal-rule px-4 py-3">
        <h2 id="change-summary" className="text-[12.5px] font-semibold text-foreground">
          Against revision {published.revision} (published)
        </h2>
        <p className="numeric text-[11.5px] text-muted-foreground">
          {changes.count} {changes.count === 1 ? "change" : "changes"}
        </p>
      </div>

      {changes.count === 0 ? (
        <p className="px-4 py-4 text-[12.5px] text-muted-foreground">
          No changes against the published revision.
        </p>
      ) : (
        <div className="space-y-4 px-4 py-4">
          <ChangeKpiStrip kpis={changes.kpis} />
          <ChangeDiffCards diff={changes} />
          <div className="grid gap-4 border-t border-portal-rule/60 pt-4 sm:grid-cols-3">
            <Group title="Added" entries={changes.added} tone="added" />
            <Group title="Changed" entries={changes.changedEntries} tone="changed" />
            <Group title="Removed" entries={changes.removed} tone="removed" />
          </div>
        </div>
      )}
    </section>
  );
}