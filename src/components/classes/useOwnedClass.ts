import { useEffect, useState } from "react";
import { ApiRequestError } from "../../lib/api";
import { fetchOwnedClass, fetchOwnedClassTasks, type ApiClassRecord, type ApiClassTask } from "../../lib/classes-data";
import { useDemo } from "../../lib/demo";

interface RemoteClass {
  key: string;
  status: "ready" | "error" | "missing";
  course?: ApiClassRecord;
  tasks: ApiClassTask[];
}

export function useOwnedClass(id: string, includeTasks = false) {
  const { demoMode, authReady, user } = useDemo();
  const [version, setVersion] = useState(0);
  const [remote, setRemote] = useState<RemoteClass>({ key: "", status: "error", tasks: [] });
  const userId = user?.id;
  // Scope cached UI state to the authenticated owner to avoid stale cross-account renders.
  const key = `${userId ?? ""}:${id}:${includeTasks}:${version}`;

  useEffect(() => {
    if (demoMode || !authReady || !userId || !id) return;
    const controller = new AbortController();
    void (async () => {
      try {
        const course = await fetchOwnedClass(id, controller.signal);
        const tasks = includeTasks ? await fetchOwnedClassTasks(course.courseId, controller.signal) : [];
        if (!controller.signal.aborted) setRemote({ key, status: "ready", course, tasks });
      } catch (error) {
        if (controller.signal.aborted) return;
        const status = error instanceof ApiRequestError && error.status === 404 ? "missing" : "error";
        setRemote({ key, status, tasks: [] });
      }
    })();
    return () => controller.abort();
  }, [authReady, demoMode, id, includeTasks, key, userId]);

  const status = demoMode ? "idle" : !authReady ? "loading" : !userId ? "error"
    : remote.key === key ? remote.status : "loading";

  return {
    course: remote.key === key ? remote.course : undefined,
    tasks: remote.key === key ? remote.tasks : [],
    status,
    refresh: () => setVersion((current) => current + 1),
  };
}
