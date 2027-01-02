import { createFileRoute } from "@tanstack/react-router";
import RequireRole from "@/components/auth/RequireRole";
import ProfilePage from "@/components/profile/ProfilePage";
import { ROUTE_ACCESS } from "@/lib/access-rules";

export const Route = createFileRoute("/_site/profile")({
  head: () => ({
    meta: [
      { title: "Profile and access | Northfield University" },
      {
        name: "description",
        content: "Your account, current session and the role permissions matrix.",
      },
    ],
  }),
  component: ProfileRoute,
});

function ProfileRoute() {
  return (
    <RequireRole allow={ROUTE_ACCESS["/profile"]}>
      <ProfilePage />
    </RequireRole>
  );
}