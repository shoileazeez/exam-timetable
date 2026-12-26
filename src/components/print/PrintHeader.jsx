import InstitutionLogo from "@/components/brand/InstitutionLogo";

/**
 * Printable header block: institution crest, title, period, revision status
 * and print timestamp. Hidden on screen unless rendered onScreen inside the
 * preview.
 */
export default function PrintHeader({ title, subtitle, meta = [], onScreen = false }) {
  const items = meta.filter(Boolean);

  return (
    <div
      className={`${onScreen ? "" : "print-only "}print-avoid-break mb-3 border-b border-portal-rule pb-2`}
    >
      <div className="flex items-start gap-2.5">
        <InstitutionLogo className="h-9 w-9 shrink-0 text-foreground" />
        <div className="min-w-0">
          <p className="font-heading text-[15pt] font-semibold leading-tight text-foreground">
            {title}
          </p>
          {subtitle ? <p className="text-[9.5pt] text-foreground/90">{subtitle}</p> : null}
          {items.length ? (
            <p className="numeric mt-1 text-[9pt] text-foreground/80">{items.join(" · ")}</p>
          ) : null}
        </div>
      </div>
    </div>
  );
}