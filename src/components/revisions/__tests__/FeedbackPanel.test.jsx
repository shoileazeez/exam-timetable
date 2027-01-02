import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import FeedbackPanel from "@/components/revisions/FeedbackPanel";
import { ApiError } from "@/lib/api-errors";

describe("FeedbackPanel", () => {
  it("renders nothing when there is nothing to report", () => {
    expect(renderToStaticMarkup(<FeedbackPanel />)).toBe("");
  });

  it("shows a 409 venue clash with its warning list", () => {
    const error = new ApiError(
      "Main Auditorium, Hall A is booked for both CSC 101 and CSC 102 on 2027-01-11, 09:00-12:00.",
      {
        status: 409,
        kind: "conflict",
        code: "venue_clash",
        warnings: [
          {
            code: "venue_clash",
            message:
              "Main Auditorium, Hall A is booked for both CSC 101 and CSC 102 on 2027-01-11, 09:00-12:00.",
          },
        ],
      },
    );

    const html = renderToStaticMarkup(<FeedbackPanel error={error} />);

    expect(html).toContain("Conflict with the current revision");
    expect(html).toContain("Main Auditorium, Hall A is booked for both CSC 101 and CSC 102");
  });

  it("shows 422 field errors with a readable label per field", () => {
    const error = new ApiError("Some paper details are not valid.", {
      status: 422,
      kind: "validation",
      fields: {
        code: "Use a course code such as CSC 301.",
        venue: "Enter the examination venue.",
        note: "Write at least 10 characters.",
      },
    });

    const html = renderToStaticMarkup(<FeedbackPanel error={error} />);

    expect(html).toContain("Check the details below");
    expect(html).toContain("Course code:");
    expect(html).toContain("Use a course code such as CSC 301.");
    expect(html).toContain("Venue:");
    expect(html).toContain("Rejection note:");
  });

  it("shows a 403 role refusal", () => {
    const error = new ApiError("Only an approver can publish a revision.", {
      status: 403,
      kind: "forbidden",
    });

    expect(renderToStaticMarkup(<FeedbackPanel error={error} />)).toContain(
      "Your role cannot do this",
    );
  });

  it("shows non-blocking warnings returned with a successful save", () => {
    const html = renderToStaticMarkup(
      <FeedbackPanel warnings={[{ code: "duplicate_paper", message: "CSC 101 appears twice." }]} />,
    );

    expect(html).toContain("CSC 101 appears twice.");
  });
});