import { API_BASE_URL, USE_MOCK_DATA } from "@/lib/api-client";
import { INSTITUTION } from "@/lib/institution";
import { formatExamDate } from "@/lib/timetable";

/**
 * PDF export. With the backend live this opens GET /api/public-timetable-pdf.
 * In mock mode it renders the same public rows locally so the button works now.
 */
export async function exportTimetablePdf({ rows = [], revision }) {
  if (!USE_MOCK_DATA) {
    const suffix = revision ? `?revision=${encodeURIComponent(revision)}` : "";
    const opened = window.open(
      `${API_BASE_URL}/public-timetable-pdf${suffix}`,
      "_blank",
      "noopener,noreferrer",
    );
    if (!opened) throw new Error("The PDF could not be opened.");
    return;
  }

  const { jsPDF } = await import("jspdf");
  const doc = new jsPDF({ unit: "pt", format: "a4", orientation: "landscape" });
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 40;
  let y = margin;

  doc.setFont("times", "bold");
  doc.setFontSize(15);
  doc.text(INSTITUTION.name, margin, y);
  y += 15;

  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  doc.setTextColor(80);
  doc.text(INSTITUTION.office, margin, y);
  y += 12;
  doc.text(
    `${INSTITUTION.period}${revision ? `   Revision ${revision}` : ""}`,
    margin,
    y,
  );
  y += 12;
  doc.text(
    `Generated ${new Date().toLocaleString("en-GB", {
      dateStyle: "medium",
      timeStyle: "short",
    })}`,
    margin,
    y,
  );
  y += 16;

  doc.setDrawColor(150);
  doc.line(margin, y, pageWidth - margin, y);
  y += 16;

  const columns = [
    { key: "code", label: "Code", x: margin, width: 70 },
    { key: "title", label: "Course title", x: margin + 78, width: 226 },
    { key: "date", label: "Date", x: margin + 312, width: 100 },
    { key: "time", label: "Time", x: margin + 420, width: 90 },
    { key: "duration", label: "Duration", x: margin + 518, width: 72 },
    { key: "venue", label: "Venue", x: margin + 598, width: 150 },
  ];

  const drawHeaderRow = () => {
    doc.setFont("helvetica", "bold");
    doc.setFontSize(8);
    doc.setTextColor(40);
    columns.forEach((column) => doc.text(column.label.toUpperCase(), column.x, y));
    y += 6;
    doc.setDrawColor(120);
    doc.line(margin, y, pageWidth - margin, y);
    y += 13;
  };

  drawHeaderRow();

  const setBodyFont = () => {
    doc.setFont("helvetica", "normal");
    doc.setFontSize(9);
    doc.setTextColor(30);
  };

  setBodyFont();

  if (rows.length === 0) {
    doc.text("No timetable published yet.", margin, y + 4);
  }

  rows.forEach((row) => {
    if (y > pageHeight - margin - 18) {
      doc.addPage();
      y = margin;
      drawHeaderRow();
      setBodyFont();
    }

    const values = {
      code: row.code,
      title: doc.splitTextToSize(row.title, columns[1].width)[0] ?? "",
      date: formatExamDate(row.date),
      time: row.time,
      duration: row.duration,
      venue: doc.splitTextToSize(row.venue, columns[5].width)[0] ?? "",
    };

    columns.forEach((column) => {
      doc.text(String(values[column.key] ?? ""), column.x, y);
    });

    y += 5;
    doc.setDrawColor(225);
    doc.line(margin, y, pageWidth - margin, y);
    y += 13;
  });

  doc.setFont("helvetica", "normal");
  doc.setFontSize(7.5);
  doc.setTextColor(110);
  doc.text(
    "Public fields only. Draft, pending and rejected revisions are excluded.",
    margin,
    pageHeight - 22,
  );

  doc.save(`examination-timetable${revision ? `-revision-${revision}` : ""}.pdf`);
}