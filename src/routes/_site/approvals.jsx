import { createFileRoute } from "@tanstack/react-router";
import RequireRole from "@/components/auth/RequireRole";
import RevisionsQueuePage from "@/components/revisions/RevisionsQueuePage";
import { REVISION_VIEWER_ROLES } from "@/lib/roles";

export const Route = createFileRoute("/_site/approvals")({
  head: () => ({
    meta: [
      { title: "Approvals queue | Northfield University" },
      {
        name: "description",
        content: "Revisions awaiting departmental and faculty sign-off.",
      },
    ],
  }),
  component: ApprovalsRoute,
});

function ApprovalsRoute() {
  return (
    <RequireRole allow={REVISION_VIEWER_ROLES}>
      <RevisionsQueuePage mode="approvals" />
    </RequireRole>
  );
}