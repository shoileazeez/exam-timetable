import { createFileRoute } from "@tanstack/react-router";
import RequireRole from "@/components/auth/RequireRole";
import RevisionsQueuePage from "@/components/revisions/RevisionsQueuePage";
import { REVISION_VIEWER_ROLES } from "@/lib/roles";

export const Route = createFileRoute("/_site/revisions/")({
  validateSearch: (search) => ({
    clashes:
      search.clashes === 1 || search.clashes === "1" || search.clashes === "true" ? 1 : undefined,
  }),
  head: () => ({
    meta: [
      { title: "Timetable revisions | Northfield University" },
      {
        name: "description",
        content: "Draft, submit and review examination timetable revisions.",
      },
    ],
  }),
  component: RevisionsRoute,
});

function RevisionsRoute() {
  return (
    <RequireRole allow={REVISION_VIEWER_ROLES}>
      <RevisionsQueuePage mode="all" />
    </RequireRole>
  );
}