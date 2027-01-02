import { useCallback, useEffect, useMemo, useState } from "react";
import { useSearch } from "@tanstack/react-router";
import { toast } from "sonner";
import PrintHeader from "@/components/print/PrintHeader";
import ScheduleDensityStrip from "@/components/charts/ScheduleDensityStrip";
import { useCommand } from "@/hooks/useCommand";
import { fetchPublicTimetable } from "@/lib/api-client";
import { INSTITUTION } from "@/lib/institution";
import {
  ICS_FILENAME,
  buildIcs,
  downloadIcs,
  examKey,
  myExamsStore,
  nextExam,
  pinnedRows,
} from "@/lib/my-exams";
import {
  countDistinctDates,
  filterByCourseCode,
  isEmptyTimetable,
  sortByDate,
} from "@/lib/timetable";
import NextExamStrip from "./NextExamStrip";
import PageHeader from "./PageHeader";
import PublicationNotice from "./PublicationNotice";
import TimetableToolbar from "./TimetableToolbar";
import PublicTimetableTable from "./PublicTimetableTable";
import PublicTimetableGrid from "./PublicTimetableGrid";
import {
  NoMatchState,
  PinnedEmptyState,
  TimetableEmptyState,
  TimetableErrorState,
  TimetableSkeleton,
} from "./TimetableStates";
import { exportTimetablePdf } from "./exportPdf";

export default function PublicTimetablePage() {
  const search = useSearch({ strict: false });
  const [status, setStatus] = useState("loading");
  const [errorMessage, setErrorMessage] = useState("");
  const [entries, setEntries] = useState([]);
  const [revision, setRevision] = useState(null);
  const [publishedAt, setPublishedAt] = useState(null);
  const [newerRevisions, setNewerRevisions] = useState([]);
  const [query, setQuery] = useState("");
  const [direction, setDirection] = useState("asc");
  const [view, setView] = useState("table");
  const [exporting, setExporting] = useState(false);
  const [pinned, setPinned] = useState([]);
  const [showMine, setShowMine] = useState(false);

  const load = useCallback(async () => {
    setStatus("loading");
    try {
      const result = await fetchPublicTimetable();
      setEntries(result.entries);
      setRevision(result.revision);
      setPublishedAt(result.publishedAt);
      setNewerRevisions(result.newerRevisions);
      setStatus("ready");
    } catch (error) {
      setErrorMessage(error?.message ?? "The examinations service is temporarily unavailable.");
      setStatus("error");
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  // Pins live in this browser only; read after mount so the server HTML matches.
  useEffect(() => {
    setPinned(myExamsStore.list());
  }, []);

  useEffect(() => {
    if (typeof search?.course === "string" && search.course) setQuery(search.course);
  }, [search?.course]);

  useEffect(() => {
    if (search?.my) setShowMine(true);
  }, [search?.my]);

  useCommand("toggle-view", () =>
    setView((current) => (current === "table" ? "grid" : "table")),
  );
  useCommand("toggle-my-exams", () => setShowMine((current) => !current));

  const pinnedSet = useMemo(() => new Set(pinned), [pinned]);
  const pinnedAll = useMemo(() => pinnedRows(entries, pinned), [entries, pinned]);
  const next = useMemo(() => nextExam(pinnedAll), [pinnedAll]);

  const visibleRows = useMemo(() => {
    const pool = showMine ? pinnedRows(entries, pinned) : entries;
    return sortByDate(filterByCourseCode(pool, query), direction);
  }, [entries, pinned, showMine, query, direction]);

  const handleTogglePin = (key) => {
    const row = entries.find((item) => examKey(item) === key);
    const wasPinned = pinnedSet.has(key);
    const nextKeys = myExamsStore.toggle(key);
    setPinned(nextKeys);
    const code = row?.code ?? "Paper";
    toast.success(
      wasPinned ? `${code} removed from My Exams.` : `${code} added to My Exams.`,
    );
  };

  const handleExportIcs = () => {
    if (!pinnedAll.length) return;
    downloadIcs(ICS_FILENAME, buildIcs(pinnedAll, { now: new Date() }));
    toast.success(
      `${pinnedAll.length} pinned ${pinnedAll.length === 1 ? "exam" : "exams"} exported to a calendar file.`,
    );
  };

  const handleExport = async () => {
    setExporting(true);
    try {
      await exportTimetablePdf({ rows: visibleRows, revision });
    } catch {
      toast.error("The PDF could not be generated. The print option gives the same layout.");
    } finally {
      setExporting(false);
    }
  };

  const handlePrint = () => window.print();

  const ready = status === "ready";
  const pinnedCount = pinnedAll.length;
  const showPinnedEmpty =
    ready && !isEmptyTimetable(entries) && showMine && pinnedCount === 0;
  const showNoMatch =
    ready && !isEmptyTimetable(entries) && visibleRows.length === 0 && !showPinnedEmpty;

  return (
    <div className="space-y-6">
      <PrintHeader
        title={INSTITUTION.name}
        subtitle={`${INSTITUTION.office} · ${INSTITUTION.period}`}
        meta={[revision ? `Revision ${revision}` : null, "Published examination timetable"]}
      />

      <PageHeader revision={revision} publishedAt={publishedAt} count={entries.length} />

      <ScheduleDensityStrip rows={entries} />

      <PublicationNotice newerRevisions={newerRevisions} />

      <NextExamStrip next={next} pinnedCount={pinnedCount} />

      <section aria-label="Published papers" className="space-y-4">
        <TimetableToolbar
          query={query}
          onQueryChange={setQuery}
          direction={direction}
          onToggleDirection={() => setDirection((current) => (current === "asc" ? "desc" : "asc"))}
          view={view}
          onViewChange={setView}
          onPrint={handlePrint}
          onExport={handleExport}
          exporting={exporting}
          exportDisabled={!ready || visibleRows.length === 0}
          myExamsCount={pinnedCount}
          showMine={showMine}
          onToggleMine={() => setShowMine((current) => !current)}
          onExportIcs={handleExportIcs}
          icsDisabled={!ready || pinnedCount === 0}
        />

        {status === "loading" ? <TimetableSkeleton /> : null}

        {status === "error" ? (
          <TimetableErrorState message={errorMessage} onRetry={load} />
        ) : null}

        {ready && isEmptyTimetable(entries) ? <TimetableEmptyState /> : null}

        {showPinnedEmpty ? <PinnedEmptyState /> : null}

        {showNoMatch ? <NoMatchState query={query} onClear={() => setQuery("")} /> : null}

        {ready && visibleRows.length > 0 ? (
          <>
            <div className="flex flex-wrap items-center justify-between gap-2 text-[11.5px] text-muted-foreground">
              <p className="numeric">
                {visibleRows.length} of {entries.length} papers
                {query ? ` matching ${query.trim().toUpperCase()}` : ""}
                {showMine ? ` · My Exams (${pinnedCount} pinned)` : ""}
              </p>
              <p className="numeric">
                {countDistinctDates(visibleRows)} examination{" "}
                {countDistinctDates(visibleRows) === 1 ? "day" : "days"}
              </p>
            </div>
            {view === "grid" ? (
              <PublicTimetableGrid
                rows={visibleRows}
                pinnedKeys={pinned}
                onTogglePin={handleTogglePin}
              />
            ) : (
              <PublicTimetableTable
                rows={visibleRows}
                pinnedKeys={pinned}
                onTogglePin={handleTogglePin}
              />
            )}
          </>
        ) : null}
      </section>
    </div>
  );
}