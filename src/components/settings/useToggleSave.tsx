// Settings toggle flow (WORKFLOW §6): optimistic value → "Menyimpan…" → "Tersimpan", or error + rollback.
import { useRef, useState } from "react";
import { CheckCircle2, CircleAlert, LoaderCircle } from "lucide-react";
import { useDemo, useMockAction } from "../../lib/demo";
import { Switch } from "../ui/forms";

type Phase = "saving" | "saved" | "error";
// Session store: values survive navigation within the demo session, never persisted.
const saved: Record<string, boolean> = {};

export function useToggleSave(defaults: Record<string, boolean>, simulateFail: boolean) {
  const { online } = useDemo();
  const mock = useMockAction();
  const [values, setValues] = useState(() => ({ ...defaults, ...saved }));
  const [status, setStatus] = useState<Record<string, { phase: Phase; text: string }>>({});
  const [live, setLive] = useState("");
  const seq = useRef<Record<string, number>>({});

  const toggle = async (key: string, label: string, next: boolean) => {
    const prev = values[key];
    const n = (seq.current[key] = (seq.current[key] ?? 0) + 1);
    setValues((v) => ({ ...v, [key]: next }));
    setStatus((s) => ({ ...s, [key]: { phase: "saving", text: "Menyimpan…" } }));
    setLive(`${label}: menyimpan…`);
    try {
      await mock(true, { ms: 800, fail: simulateFail });
      if (seq.current[key] !== n) return; // a newer toggle on this row owns the status
      saved[key] = next;
      setStatus((s) => ({ ...s, [key]: { phase: "saved", text: "Tersimpan (demo)" } }));
      setLive(`${label}: tersimpan.`);
    } catch {
      if (seq.current[key] !== n) return;
      setValues((v) => ({ ...v, [key]: prev }));
      const text = online ? "Gagal menyimpan. Pengaturan dikembalikan." : "Anda offline. Pengaturan dikembalikan.";
      setStatus((s) => ({ ...s, [key]: { phase: "error", text } }));
      setLive(`${label}: ${text}`);
    }
  };
  return { values, status, live, toggle };
}

export function SavedSwitch({ id, label, description, ctl, disabled, disabledReason }: {
  id: string; label: string; description?: string; ctl: ReturnType<typeof useToggleSave>; disabled?: boolean; disabledReason?: string;
}) {
  const st = ctl.status[id];
  return (
    <div>
      <Switch checked={!!ctl.values[id]} onChange={(v) => ctl.toggle(id, label, v)} label={label} description={description} disabled={disabled} disabledReason={disabledReason} />
      {st && (
        <p className={`-mt-1 mb-2 flex items-center gap-1.5 text-caption font-semibold ${st.phase === "error" ? "text-danger" : st.phase === "saved" ? "text-primary" : "text-muted"}`}>
          {st.phase === "saving" ? <LoaderCircle aria-hidden className="size-3.5 animate-spin motion-reduce:animate-none" /> : st.phase === "saved" ? <CheckCircle2 aria-hidden className="size-3.5" /> : <CircleAlert aria-hidden className="size-3.5" />}
          {st.text}
        </p>
      )}
    </div>
  );
}
