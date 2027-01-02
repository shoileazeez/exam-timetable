import { createFileRoute } from "@tanstack/react-router";
import RequireRole from "@/components/auth/RequireRole";
import VenuesPage from "@/components/venues/VenuesPage";
import { ROUTE_ACCESS } from "@/lib/access-rules";

export const Route = createFileRoute("/_site/venues")({
  head: () => ({
    meta: [
      { title: "Venues and capacity | Northfield University" },
      {
        name: "description",
        content: "Examination halls, seating capacity, access and utilisation.",
      },
    ],
  }),
  component: VenuesRoute,
});

function VenuesRoute() {
  return (
    <RequireRole allow={ROUTE_ACCESS["/venues"]}>
      <VenuesPage />
    </RequireRole>
  );
}