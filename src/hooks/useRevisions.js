import { useCallback, useEffect, useState } from "react";
import { getRevision, listRevisions } from "@/lib/revisions-api";

export function useRevisionList() {
  const [state, setState] = useState({ status: "loading", revisions: [], error: null });

  const load = useCallback(async () => {
    setState((current) => ({ ...current, status: "loading", error: null }));
    try {
      const { revisions } = await listRevisions();
      setState({ status: "ready", revisions, error: null });
    } catch (error) {
      setState({ status: "error", revisions: [], error });
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  return { ...state, reload: load };
}

export function useRevision(revisionId) {
  const [state, setState] = useState({ status: "loading", revision: null, error: null });

  const load = useCallback(async () => {
    setState((current) => ({ ...current, status: "loading", error: null }));
    try {
      const { revision } = await getRevision(revisionId);
      setState({ status: "ready", revision, error: null });
    } catch (error) {
      setState({
        status: error?.kind === "not_found" ? "missing" : "error",
        revision: null,
        error,
      });
    }
  }, [revisionId]);

  useEffect(() => {
    load();
  }, [load]);

  const apply = useCallback((revision) => {
    setState({ status: "ready", revision, error: null });
  }, []);

  return { ...state, reload: load, apply };
}