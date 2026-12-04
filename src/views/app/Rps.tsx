import { Download } from "lucide-react";
import { Alert, DemoTag, PageHeader } from "../../components/ui/display";
import { Button } from "../../components/ui/Button";
import { TermList } from "../../components/academic/TermList";
import { useDemo } from "../../lib/demo";
import { rpsRows, type DocRow } from "../../lib/fixtures";
import { FeatureGate } from "../../components/FeatureGate";

function RpsContent() {
  const { toast, online, demoMode } = useDemo();
  if (!demoMode) return <><PageHeader title="RPS" description="Katalog RPS belum tersedia untuk akun server." /><Alert tone="info" title="API RPS belum tersedia">Katalog dan berkas contoh hanya ditampilkan dalam mode demo.</Alert></>;
  return (
    <>
      <PageHeader title="RPS" description="Rencana Pembelajaran Semester per mata kuliah." eyebrow={<DemoTag />} />
      <TermList<DocRow>
        rows={rpsRows}
        caption="Daftar RPS"
        noun="mata kuliah"
        searchLabel="Cari kode atau mata kuliah"
        search={(r) => `${r.code} ${r.title}`}
        emptyTitle="Belum ada RPS di semester ini"
        emptyText="Data contoh tidak memuat RPS untuk semester yang dipilih."
        columns={[
          { key: "code", header: "Kode", cell: (r) => <span className="tabular">{r.code}</span> },
          { key: "title", header: "Mata kuliah", primary: true, cell: (r) => r.title },
          { key: "sks", header: "SKS", cell: (r) => <span className="tabular">{r.sks}</span> },
          {
            key: "doc", header: "Dokumen",
            cell: (r) => r.file ? (
              <Button
                variant="secondary" size="sm"
                icon={<Download aria-hidden className="size-4" />}
                disabled={!online} disabledReason="Perlu koneksi internet"
                aria-label={`Unduh format RPS ${r.title}`}
                onClick={() => toast(`${r.file}: berkas contoh tidak benar-benar diunduh (demo)`)}
              >
                Unduh format RPS
              </Button>
            ) : <span className="text-muted">Belum ada berkas</span>,
          },
        ]}
      />
    </>
  );
}

export default function Rps() {
  return <FeatureGate feature="rps"><RpsContent /></FeatureGate>;
}
