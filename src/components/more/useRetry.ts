import { useSearchParams } from "@/lib/router";
import { useDemo } from "../../lib/demo";

/** "Coba lagi" for a demoed error: clears the ?state= override and the demo-panel state, then marks data synced. */
export function useRetry() {
  const [params, setParams] = useSearchParams();
  const { setViewState, markSynced, online } = useDemo();
  return () => {
    if (!online) return;
    if (params.has("state")) { params.delete("state"); setParams(params, { replace: true }); }
    setViewState("normal");
    markSynced();
  };
}
