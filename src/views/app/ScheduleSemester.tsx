import { PageHeader } from "../../components/ui/display";
import { ScheduleViewLinks } from "../../components/schedule/schedule";
import { TermList } from "../../components/academic/TermList";
import { courses, events } from "../../lib/fixtures";
import { longDate, time } from "../../lib/format";

// Day and time only where the demo schedule knows them; otherwise say so instead of inventing slots.
const rows = courses.map((c) => {
  const slots = [...new Set(events
    .filter((e) => e.courseId === c.id && e.kind !== "tugas")
    .map((e) => `${longDate(e.startsAt).split(",")[0]} ${time(e.startsAt)}${e.endsAt ? `–${time(e.endsAt)}` : ""}`))];
  return { id: c.id, termId: c.termId, code: c.code, title: c.title, section: c.section, sks: c.sks, slots };
});
type Row = (typeof rows)[number];

export default function ScheduleSemester() {
  return (
    <>
      <PageHeader title="Jadwal semester" description="Daftar mata kuliah per semester dari data contoh SIM Kuliah." />
      <ScheduleViewLinks current="semester" />
      <TermList<Row>
        rows={rows}
        caption="Jadwal kuliah semester"
        noun="mata kuliah"
        searchLabel="Cari kode atau mata kuliah"
        search={(r) => `${r.code} ${r.title}`}
        emptyTitle="Belum ada jadwal di semester ini"
        emptyText="Data contoh tidak memuat mata kuliah untuk semester yang dipilih."
        columns={[
          { key: "code", header: "Kode", cell: (r) => <span className="tabular">{r.code}</span> },
          { key: "title", header: "Mata kuliah", primary: true, cell: (r) => r.title },
          { key: "section", header: "Kelas", cell: (r) => r.section },
          { key: "sks", header: "SKS", cell: (r) => <span className="tabular">{r.sks}</span> },
          {
            key: "slot", header: "Hari & jam",
            cell: (r) => r.slots.length ? <span className="tabular">{r.slots.join(", ")}</span> : <span className="text-muted">Belum ada data</span>,
          },
        ]}
      />
    </>
  );
}
