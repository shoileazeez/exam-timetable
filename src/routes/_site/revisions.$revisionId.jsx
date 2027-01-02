import { createFileRoute } from "@tanstack/react-router";
import RequireRole from "@/components/auth/RequireRole";
import RevisionDetailView from "@/components/revisions/RevisionDetailView";
import { REVISION_VIEWER_ROLES } from "@/lib/roles";

export const Route = createFileRoute("/_site/revisions/$revisionId")({
  head: () => ({
    meta: [{ title: "Revision workspace | Northfield University" }],
  }),
  component: RevisionRoute,
});

function RevisionRoute() {
  const { revisionId } = Route.useParams();

  return (
    <RequireRole allow={REVISION_VIEWER_ROLES}>
      <RevisionDetailView revisionId={revisionId} />
    </RequireRole>
  );
}