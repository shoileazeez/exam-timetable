const TILE = "rounded-md border border-portal-rule bg-card px-3 py-2.5";
const TERM = "text-[9.5px] font-semibold uppercase tracking-[0.1em] text-muted-foreground";

/** Compact count strip for the invigilation duty register. */
export default function DutySummary({ counts, clashCount = 0 }) {
  const items = [
    { id: "total", label: "Papers", value: counts.total },
    { id: "confirmed", label: "Confirmed", value: counts.confirmed },
    { id: "pending", label: "Pending", value: counts.pending },
    { id: "unassigned", label: "Unassigned", value: counts.unassigned },
    { id: "clashes", label: "Clashes", value: clashCount, alert: clashCount > 0 },
  ];

  return (
    <dl className="grid grid-cols-2 gap-2 sm:grid-cols-5">
      {items.map((item) => (
        <div
          key={item.id}
          className={
            item.alert
              ? "col-span-2 rounded-md border border-status-rejected/30 bg-status-rejected-soft px-3 py-2.5 sm:col-span-1"
              : TILE
          }
        >
          <dt className={item.alert ? `${TERM} text-status-rejected` : TERM}>{item.label}</dt>
          <dd
            className={`numeric mt-0.5 font-mono text-[18px] font-semibold ${
              item.alert ? "text-status-rejected" : "text-foreground"
            }`}
          >
            {item.value}
          </dd>
        </div>
      ))}
    </dl>
  );
}