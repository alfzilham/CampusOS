import { useApi } from "../../lib/staff-api";
import { Accordion, Alert, EmptyState, SkeletonList } from "../ui/display";
import { ClipboardX } from "lucide-react";

interface Krs { semesterId: string | null; enrollments: { id: string; offering: { id: string; code: string; title: string; section: string } }[] }
interface Rps { objectives: string; weeks: { week: number; topic: string; method?: string; assessment?: string }[]; references: string[]; updatedAt: string }
interface Contract { body: string; grading: { component: string; weightPercent: number }[]; minAttendancePercent: number; updatedAt: string }

function Doc({ offeringId, kind }: { offeringId: string; kind: "rps" | "contract" }) {
  const { data, loading, error } = useApi<Rps | Contract | null>(`/api/v1/academic/offerings/${offeringId}/${kind}`);
  if (loading) return <SkeletonList rows={2} label="Memuat" />;
  if (error) return <Alert tone="error" title="Belum dapat dimuat">{error.message}</Alert>;
  if (!data) return <p className="text-label text-muted">Dosen belum menerbitkan {kind === "rps" ? "RPS" : "kontrak kuliah"} untuk kelas ini.</p>;

  if (kind === "rps") {
    const rps = data as Rps;
    return (
      <div className="flex flex-col gap-4">
        <section><h3 className="text-h3 font-bold">Capaian pembelajaran</h3><p className="whitespace-pre-line text-label">{rps.objectives}</p></section>
        <div className="overflow-x-auto rounded-lg border border-line">
          <table className="w-full text-left text-label">
            <caption className="sr-only">Rencana per pertemuan</caption>
            <thead className="bg-subtle text-caption text-muted"><tr><th scope="col" className="p-3">Minggu</th><th scope="col" className="p-3">Topik</th><th scope="col" className="p-3">Metode</th><th scope="col" className="p-3">Penilaian</th></tr></thead>
            <tbody>{rps.weeks.map((w) => <tr key={w.week} className="border-t border-line"><td className="p-3 tabular">{w.week}</td><td className="p-3 font-semibold">{w.topic}</td><td className="p-3">{w.method ?? "—"}</td><td className="p-3">{w.assessment ?? "—"}</td></tr>)}</tbody>
          </table>
        </div>
        {rps.references.length > 0 && <section><h3 className="text-h3 font-bold">Referensi</h3><ul className="list-disc pl-5 text-label">{rps.references.map((r) => <li key={r}>{r}</li>)}</ul></section>}
      </div>
    );
  }
  const contract = data as Contract;
  return (
    <div className="flex flex-col gap-4">
      <p className="whitespace-pre-line text-label">{contract.body}</p>
      <section>
        <h3 className="text-h3 font-bold">Komponen penilaian</h3>
        <ul className="text-label">{contract.grading.map((g) => <li key={g.component} className="flex justify-between border-b border-line py-1"><span>{g.component}</span><span className="tabular font-semibold">{g.weightPercent}%</span></li>)}</ul>
      </section>
      <p className="text-label">Kehadiran minimum: <span className="font-semibold">{contract.minAttendancePercent}%</span></p>
    </div>
  );
}

/** Lists the student's current classes and shows each class's RPS or course contract (server mode). */
export function StudentClassDocs({ kind }: { kind: "rps" | "contract" }) {
  const { data, loading, error } = useApi<Krs>("/api/v1/academic/enrollments");
  if (loading) return <SkeletonList rows={3} label="Memuat kelas" />;
  if (error) return <Alert tone="error" title="Kelas belum dapat dimuat">{error.message}</Alert>;
  if (!data || data.enrollments.length === 0) {
    return <EmptyState icon={<ClipboardX />} title="Belum ada kelas">Anda belum terdaftar di kelas semester ini. Isi KRS atau bergabung dengan kode kelas.</EmptyState>;
  }
  return (
    <div className="flex flex-col gap-3">
      {data.enrollments.map((e) => (
        <Accordion key={e.id} title={`${e.offering.code} · ${e.offering.title} (${e.offering.section})`} headingLevel={2}>
          <Doc offeringId={e.offering.id} kind={kind} />
        </Accordion>
      ))}
    </div>
  );
}
