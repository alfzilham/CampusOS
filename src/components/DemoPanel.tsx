// Prototype tester panel: switch role, network, PWA and page state so every documented state can be demoed
// without a backend (WORKFLOW §7). Clearly labelled as a prototype tool, not part of the product.
import { useEffect, useState } from "react";
import { FlaskConical } from "lucide-react";
import { useDemo, type InstallState, type ViewState } from "../lib/demo";
import { Dialog } from "./ui/overlay";
import { Segmented, Switch } from "./ui/forms";
import { Button } from "./ui/Button";

/** Opens the panel from anywhere (account menu, Lainnya, footer, login) without a floating button over content. */
export const openDemoPanel = () => dispatchEvent(new Event("cos:demo-panel"));

export function DemoPanelButton({ className = "" }: { className?: string }) {
  if (process.env.NEXT_PUBLIC_CAMPUSOS_DEMO_MODE !== "true") return null;
  return (
    <button type="button" onClick={openDemoPanel} className={`inline-flex min-h-11 items-center gap-2 rounded-md border border-dashed border-control px-3 text-label font-semibold text-ink hover:bg-subtle ${className}`}>
      <FlaskConical aria-hidden className="size-5 text-primary" />Panel demo prototipe
    </button>
  );
}

export function DemoPanel() {
  const [open, setOpen] = useState(false);
  const d = useDemo();
  useEffect(() => {
    const on = () => setOpen(true);
    addEventListener("cos:demo-panel", on);
    return () => removeEventListener("cos:demo-panel", on);
  }, []);
  if (!d.demoMode) return null;
  return (
    <>
      <Dialog
        open={open}
        onClose={() => setOpen(false)}
        variant="sheet"
        title="Panel demo prototipe"
        description="Alat penguji untuk menampilkan state. Bukan bagian dari aplikasi; tidak ada data yang dikirim."
        footer={<Button onClick={() => setOpen(false)}>Selesai</Button>}
      >
        <div className="flex flex-col gap-5">
          {d.user && (
            <div className="flex flex-col gap-2">
              <span className="text-label font-semibold">Peran akun demo</span>
              <Segmented label="Peran akun demo" value={d.user.role} onChange={d.setRole} full options={[{ value: "student", label: "Mahasiswa" }, { value: "student-assistant", label: "Mahasiswa + asisten lab" }]} />
            </div>
          )}
          <div className="flex flex-col gap-2">
            <span className="text-label font-semibold">State halaman</span>
            <Segmented<ViewState> label="State halaman" value={d.viewState} onChange={d.setViewState} options={[
              { value: "normal", label: "Normal" }, { value: "loading", label: "Memuat" }, { value: "empty", label: "Kosong" }, { value: "error", label: "Galat" }, { value: "stale", label: "Usang" },
            ]} />
            <p className="text-caption text-muted">Juga bisa lewat URL, misalnya <code>?state=empty</code>.</p>
          </div>
          <div className="divide-y divide-line rounded-lg border border-line px-4">
            <Switch label="Koneksi internet" description={d.online ? "Online (simulasi)" : "Offline (simulasi)"} checked={d.online} onChange={d.setOnline} />
            <Switch label="Pembaruan tersedia" description="Menampilkan banner versi baru" checked={d.updateAvailable} onChange={d.setUpdateAvailable} />
          </div>
          <div className="flex flex-col gap-2">
            <span className="text-label font-semibold">Status pemasangan</span>
            <Segmented<InstallState> label="Status pemasangan" value={d.install} onChange={d.setInstall} options={[
              { value: "browser", label: "Browser" }, { value: "installable", label: "Bisa dipasang" }, { value: "ios", label: "iPhone" }, { value: "standalone", label: "Terpasang" }, { value: "unsupported", label: "Tidak didukung" },
            ]} />
          </div>
        </div>
      </Dialog>
    </>
  );
}
