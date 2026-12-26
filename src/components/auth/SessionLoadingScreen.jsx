import InstitutionLogo from "@/components/brand/InstitutionLogo";
import { INSTITUTION } from "@/lib/institution";

/**
 * Minimal full-screen state shown while the session is verified on load or
 * reload, so the visitor never sees the wrong screen flash before the check.
 */
export default function SessionLoadingScreen() {
  return (
    <div
      role="status"
      aria-live="polite"
      className="flex min-h-screen items-center justify-center bg-background px-6 text-foreground"
    >
      <div className="flex flex-col items-center gap-2.5 text-center">
        <InstitutionLogo className="h-12 w-12 text-portal-accent" />
        <p className="font-heading text-[14px] font-semibold text-foreground">
          {INSTITUTION.name}
        </p>
        <p className="text-[12px] text-muted-foreground">Checking your session…</p>
      </div>
    </div>
  );
}