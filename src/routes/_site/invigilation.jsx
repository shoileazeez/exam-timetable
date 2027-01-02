import { createFileRoute } from "@tanstack/react-router";
import RequireRole from "@/components/auth/RequireRole";
import InvigilationPage from "@/components/invigilation/InvigilationPage";
import { ROUTE_ACCESS } from "@/lib/access-rules";

export const Route = createFileRoute("/_site/invigilation")({
  head: () => ({
    meta: [
      { title: "Invigilation duties | Northfield University" },
      {
        name: "description",
        content: "Invigilator assignments, cover status and time clashes for each examination paper.",
      },
    ],
  }),
  component: InvigilationRoute,
});

function InvigilationRoute() {
  return (
    <RequireRole allow={ROUTE_ACCESS["/invigilation"]}>
      <InvigilationPage />
    </RequireRole>
  );
}