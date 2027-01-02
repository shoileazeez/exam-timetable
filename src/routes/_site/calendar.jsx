import { createFileRoute } from "@tanstack/react-router";
import CalendarPage from "@/components/calendar/CalendarPage";

export const Route = createFileRoute("/_site/calendar")({
  head: () => ({
    meta: [
      { title: "Academic calendar | Northfield University" },
      {
        name: "description",
        content: "Examination session dates, deadlines and publication milestones.",
      },
    ],
  }),
  component: CalendarPage,
});