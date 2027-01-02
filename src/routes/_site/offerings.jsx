import { createFileRoute } from "@tanstack/react-router";
import RequireRole from "@/components/auth/RequireRole";
import OfferingsPage from "@/components/offerings/OfferingsPage";
import { ROUTE_ACCESS } from "@/lib/access-rules";

export const Route = createFileRoute("/_site/offerings")({
  head: () => ({
    meta: [
      { title: "Course offerings | Northfield University" },
      {
        name: "description",
        content: "The master list of examinable courses, cohort sizes and default invigilators.",
      },
    ],
  }),
  component: OfferingsRoute,
});

function OfferingsRoute() {
  return (
    <RequireRole allow={ROUTE_ACCESS["/offerings"]}>
      <OfferingsPage />
    </RequireRole>
  );
}