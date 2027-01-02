import { createFileRoute } from "@tanstack/react-router";
import RequireRole from "@/components/auth/RequireRole";
import AuditPage from "@/components/audit/AuditPage";
import { ROUTE_ACCESS } from "@/lib/access-rules";

export const Route = createFileRoute("/_site/audit")({
  head: () => ({
    meta: [
      { title: "Audit trail | Northfield University" },
      {
        name: "description",
        content: "Chronological record of sign-ins, revision changes, approvals and rejections.",
      },
    ],
  }),
  component: AuditRoute,
});

function AuditRoute() {
  return (
    <RequireRole allow={ROUTE_ACCESS["/audit"]}>
      <AuditPage />
    </RequireRole>
  );
}