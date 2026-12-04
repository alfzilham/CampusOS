import { useState } from "react";
import { Info } from "lucide-react";
import { Alert, DemoTag, EmptyState, PageHeader } from "../../components/ui/display";
import { Button } from "../../components/ui/Button";
import { Dialog } from "../../components/ui/overlay";
import { TermList } from "../../components/academic/TermList";
import { contractRows, type DocRow } from "../../lib/fixtures";
import { useDemo } from "../../lib/demo";
import { FeatureGate } from "../../components/FeatureGate";

// Only course metadata was visible in the reference (REF20); contract fields stay as placeholders.
const fields = ["Dosen pengampu", "Deskripsi mata kuliah", "Capaian pembelajaran", "Komponen penilaian", "Rencana pertemuan"];

function ContractContent() {
  const [row, setRow] = useState<DocRow | null>(null);
  const { demoMode } = useDemo();
  if (!demoMode) return <><PageHeader title="Kontrak kuliah" description="Informasi kontrak belum tersedia untuk akun server." /><EmptyState icon={<Info />} title="API kontrak kuliah belum tersedia">Metadata dan rincian kontrak contoh hanya ditampilkan dalam mode demo.</EmptyState></>;
  return (
    <>
      <PageHeader title="Kontrak kuliah" description="Daftar mata kuliah yang memiliki kontrak kuliah per semester." eyebrow={<DemoTag />} />
      <TermList<DocRow>
        rows={contractRows}
        caption="Daftar kontrak kuliah"
        noun="mata kuliah"
        searchLabel="Cari kode atau mata kuliah"
        search={(r) => `${r.code} ${r.title}`}
        emptyTitle="Belum ada kontrak kuliah di semester ini"
        emptyText="Data contoh tidak memuat kontrak kuliah untuk semester yang dipilih."
        columns={[
          { key: "code", header: "Kode", cell: (r) => <span className="tabular">{r.code}</span> },
          { key: "title", header: "Mata kuliah", primary: true, cell: (r) => r.title },
          { key: "sks", header: "SKS", cell: (r) => <span className="tabular">{r.sks}</span> },
        ]}
        rowAction={(r) => (
          <Button variant="secondary" size="sm" icon={<Info aria-hidden className="size-4" />} onClick={() => setRow(r)} aria-label={`Lihat rincian kontrak ${r.title}`}>
            Lihat rincian
          </Button>
        )}
      />
      <Dialog
        open={!!row}
        onClose={() => setRow(null)}
        variant="sheet"
        title={row ? `${row.code} · ${row.title}` : ""}
        description={row ? `${row.sks} SKS` : undefined}
        footer={<Button variant="secondary" onClick={() => setRow(null)}>Tutup</Button>}
      >
        <Alert tone="info" title="Rincian kontrak belum tersedia">
          Rincian kontrak kuliah tidak terlihat di referensi, jadi prototipe tidak menampilkan isinya.
        </Alert>
        <dl className="mt-4 divide-y divide-line">
          {fields.map((f) => (
            <div key={f} className="flex flex-wrap justify-between gap-x-4 gap-y-1 py-3 text-label">
              <dt className="font-semibold">{f}</dt>
              <dd className="text-muted">Belum tersedia</dd>
            </div>
          ))}
        </dl>
      </Dialog>
    </>
  );
}

export default function Contract() {
  return <FeatureGate feature="contract"><ContractContent /></FeatureGate>;
}
