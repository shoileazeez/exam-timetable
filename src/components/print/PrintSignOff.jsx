const LINES = [
  "Prepared by (Examinations Office)",
  "Checked by (Head of Department)",
  "Approved by (Dean of Faculty)",
];

/** Optional sign-off footer for internal drafts. */
export default function PrintSignOff({ onScreen = false }) {
  return (
    <section
      aria-label="Sign-off"
      className={`${onScreen ? "" : "print-only "}print-signoff print-avoid-break mt-6 border-t border-portal-rule pt-4`}
    >
      <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
        Sign-off
      </p>
      <div className="mt-3 grid gap-4 sm:grid-cols-3">
        {LINES.map((line) => (
          <div key={line}>
            <p className="text-[10.5px] font-medium text-foreground">{line}</p>
            <p className="mt-5 border-b border-portal-rule pb-0.5 text-[10px] text-muted-foreground">
              Name and signature
            </p>
            <p className="mt-3 w-28 border-b border-portal-rule pb-0.5 text-[10px] text-muted-foreground">
              Date
            </p>
          </div>
        ))}
      </div>
    </section>
  );
}