import { createFileRoute } from "@tanstack/react-router";
import PublicTimetablePage from "@/components/timetable/PublicTimetablePage";

export const Route = createFileRoute("/_site/")({
  validateSearch: (search) => ({
    course:
      typeof search.course === "string" && search.course.trim() ? search.course.trim() : undefined,
    my: search.my === 1 || search.my === "1" || search.my === "true" ? 1 : undefined,
  }),
  head: () => ({
    meta: [
      { title: "Examination timetable | Northfield University" },
      {
        name: "description",
        content:
          "Published examination timetable for Semester 1, 2026/2027. Course codes, dates, times, durations and venues.",
      },
    ],
  }),
  component: PublicTimetablePage,
});