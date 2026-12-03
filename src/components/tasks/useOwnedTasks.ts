import { useEffect, useState } from "react";
import { ApiRequestError } from "../../lib/api";
import { fetchOwnedClasses, type ApiClassRecord } from "../../lib/classes-data";
import { fetchOwnedTask, fetchOwnedTasks } from "../../lib/tasks-data";
import type { StoredTask } from "./taskStore";
import { useDemo } from "../../lib/demo";

interface TaskListSnapshot {
  key: string;
  status: "ready" | "error";
  tasks: StoredTask[];
  classes: ApiClassRecord[];
  error: string;
}

interface TaskSnapshot {
  key: string;
  status: "ready" | "error" | "missing";
  task?: StoredTask;
  course?: ApiClassRecord;
  error: string;
}

function errorMessage(error: unknown) {
  if (error instanceof ApiRequestError && error.status === 401) return "Sesi Anda berakhir. Silakan masuk kembali.";
  if (error instanceof ApiRequestError && error.status === 403) return "Akun Anda tidak memiliki izin untuk membaca tugas.";
  return "Tugas belum dapat dimuat. Coba lagi.";
}

export function useOwnedTasks() {
  const { demoMode, authReady, user } = useDemo();
  const [version, setVersion] = useState(0);
  const [remote, setRemote] = useState<TaskListSnapshot>({ key: "", status: "error", tasks: [], classes: [], error: "" });
  const userId = user?.id;
  const key = `${userId ?? ""}:${version}`;

  useEffect(() => {
    if (demoMode || !authReady || !userId) return;
    const controller = new AbortController();
    void Promise.allSettled([fetchOwnedTasks(controller.signal), fetchOwnedClasses(false, controller.signal)])
      .then(([taskResult, classResult]) => {
        if (controller.signal.aborted) return;
        if (taskResult.status === "rejected") {
          setRemote({ key, status: "error", tasks: [], classes: [], error: errorMessage(taskResult.reason) });
          return;
        }
        setRemote({
          key,
          status: "ready",
          tasks: taskResult.value,
          classes: classResult.status === "fulfilled" ? classResult.value : [],
          error: "",
        });
      });
    return () => controller.abort();
  }, [authReady, demoMode, key, userId]);

  const status = demoMode ? "idle" : !authReady ? "loading" : !userId ? "error"
    : remote.key === key ? remote.status : "loading";

  return {
    tasks: remote.key === key ? remote.tasks : [],
    classes: remote.key === key ? remote.classes : [],
    error: remote.key === key ? remote.error : "",
    status,
    refresh: () => setVersion((current) => current + 1),
  };
}

export function useOwnedTask(id: string) {
  const { demoMode, authReady, user } = useDemo();
  const [version, setVersion] = useState(0);
  const [remote, setRemote] = useState<TaskSnapshot>({ key: "", status: "error", error: "" });
  const userId = user?.id;
  const key = `${userId ?? ""}:${id}:${version}`;

  useEffect(() => {
    if (demoMode || !authReady || !userId || !id) return;
    const controller = new AbortController();
    void Promise.allSettled([
      fetchOwnedTask(id, controller.signal),
      fetchOwnedClasses(false, controller.signal),
    ]).then(([taskResult, classResult]) => {
      if (controller.signal.aborted) return;
      if (taskResult.status === "rejected") {
        const missing = taskResult.reason instanceof ApiRequestError && taskResult.reason.status === 404;
        setRemote({ key, status: missing ? "missing" : "error", error: missing ? "Tugas tidak ditemukan." : errorMessage(taskResult.reason) });
        return;
      }
      const task = taskResult.value;
      const course = classResult.status === "fulfilled"
        ? classResult.value.find((item) => item.courseId === task.courseId)
        : undefined;
      setRemote({ key, status: "ready", task, course, error: "" });
    });
    return () => controller.abort();
  }, [authReady, demoMode, id, key, userId]);

  const status = demoMode ? "idle" : !authReady ? "loading" : !userId ? "error"
    : remote.key === key ? remote.status : "loading";

  return {
    task: remote.key === key ? remote.task : undefined,
    course: remote.key === key ? remote.course : undefined,
    error: remote.key === key ? remote.error : "",
    status,
    refresh: () => setVersion((current) => current + 1),
  };
}
