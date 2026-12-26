export default function ModuleHeader({ eyebrow, title, summary, children }) {
  return (
    <header className="flex flex-wrap items-start justify-between gap-4 border-b border-portal-rule pb-5">
      <div className="min-w-0 max-w-2xl">
        <p className="text-[10.5px] font-semibold uppercase tracking-[0.18em] text-portal-brass">
          {eyebrow}
        </p>
        <h1 className="mt-2 font-heading text-[26px] font-semibold leading-tight tracking-tight text-foreground sm:text-[30px]">
          {title}
        </h1>
        {summary ? (
          <p className="mt-2 text-[13px] leading-6 text-muted-foreground">{summary}</p>
        ) : null}
      </div>
      {children ? <div className="flex flex-wrap items-center gap-2">{children}</div> : null}
    </header>
  );
}