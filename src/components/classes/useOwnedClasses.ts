import { useEffect, useState } from "react";
import { useAppState } from "../../lib/app-state";
import { fetchOwnedClasses, fetchOwnedTerms, type ApiClassRecord, type ApiClassTerm } from "../../lib/classes-data";

interface RemoteClasses {
  key: string;
  status: "ready" | "error";
  classes: ApiClassRecord[];
  terms: ApiClassTerm[];
}

export function useOwnedClasses(archived: boolean) {
  const { authReady, user } = useAppState();
  const [version, setVersion] = useState(0);
  const [remote, setRemote] = useState<RemoteClasses>({ key: "", status: "error", classes: [], terms: [] });
  const userId = user?.id;
  // Scope cached UI state to the authenticated owner to avoid stale cross-account renders.
  const key = `${userId ?? ""}:${archived}:${version}`;

  useEffect(() => {
    if (!authReady || !userId) return;
    const controller = new AbortController();
    const load = archived
      ? fetchOwnedClasses(true, controller.signal).then((classes) => ({ classes, terms: [] as ApiClassTerm[] }))
      : Promise.all([fetchOwnedClasses(false, controller.signal), fetchOwnedTerms(controller.signal)])
        .then(([classes, terms]) => ({ classes, terms }));

    void load.then((data) => {
      if (!controller.signal.aborted) setRemote({ key, status: "ready", ...data });
    }).catch(() => {
      if (!controller.signal.aborted) setRemote({ key, status: "error", classes: [], terms: [] });
    });
    return () => controller.abort();
  }, [archived, authReady, key, userId]);

  const status = !authReady ? "loading" : !userId ? "error"
    : remote.key === key ? remote.status : "loading";

  return {
    classes: remote.key === key ? remote.classes : [],
    terms: remote.key === key ? remote.terms : [],
    activeTermId: remote.key === key ? remote.terms.find((term) => term.active)?.id ?? "all" : "",
    status,
    refresh: () => setVersion((current) => current + 1),
  };
}
