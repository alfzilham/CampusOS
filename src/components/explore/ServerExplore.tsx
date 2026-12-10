// Class catalog for the active semester with search, enrol and join-by-code. Enrolment still follows the KRS rules.
import { useMemo, useState, type FormEvent } from "react";
import { Compass, Search as SearchIcon, Users } from "lucide-react";
import { api, ApiError, useApi } from "../../lib/staff-api";
import { useDocumentTitle } from "../../lib/hooks";
import { useAppState } from "../../lib/app-state";
import { Alert, Badge, EmptyState, ErrorState, PageHeader, Pagination, SkeletonList } from "../ui/display";
import { Button } from "../ui/Button";
import { Field, SearchInput, TextInput } from "../ui/forms";
import { DAYS, hhmm } from "../staff/StaffUi";

interface Meeting { weekday: number; startMinute: number; endMinute: number; room: string | null; kind: "kuliah" | "praktikum" }
interface Offering { id: string; code: string; title: string; section: string; sks: number; lecturerName: string | null; room: string | null; capacity: number | null; enrolledCount: number; meetings: Meeting[] }
interface Semester { id: string; label: string; active: boolean }
interface Krs { semesterId: string | null; totalSks: number; maxSks: number; enrollments: { offering: { id: string } }[] }

export function ServerExplore() {
  useDocumentTitle("Jelajah");
  const { user, toast } = useAppState();
  const canJoin = user?.role === "student" || user?.role === "student-assistant";
  const semesters = useApi<Semester[]>("/api/v1/academic/semesters");
  const semester = semesters.data?.find((s) => s.active) ?? semesters.data?.[0];
  const krs = useApi<Krs>(canJoin ? "/api/v1/academic/enrollments" : null);
  const [q, setQ] = useState("");
  const [page, setPage] = useState(1);
  const path = semester ? `/api/v1/academic/offerings?semesterId=${encodeURIComponent(semester.id)}&page=${page}&limit=12${q.trim() ? `&q=${encodeURIComponent(q.trim())}` : ""}` : null;
  const { data, pagination, loading, error, reload } = useApi<Offering[]>(path);
  const enrolled = useMemo(() => new Set(krs.data?.enrollments.map((e) => e.offering.id) ?? []), [krs.data]);
  const [code, setCode] = useState("");
  const [codeError, setCodeError] = useState("");
  const [busy, setBusy] = useState<string | null>(null);
  const [message, setMessage] = useState<{ tone: "error" | "success"; text: string } | null>(null);

  const enroll = async (body: { offeringId: string } | { joinCode: string }, key: string) => {
    setBusy(key); setMessage(null);
    try {
      await api("/api/v1/academic/enrollments", { method: "POST", body });
      toast("Berhasil mengikuti kelas.", "success"); setMessage({ tone: "success", text: "Kelas ditambahkan ke KRS Anda." });
      krs.reload(); reload(); setCode("");
    } catch (e) { setMessage({ tone: "error", text: (e as ApiError).status === 404 ? "Kelas atau kode tidak ditemukan." : (e as ApiError).message }); } finally { setBusy(null); }
  };
  const joinByCode = (event: FormEvent) => {
    event.preventDefault();
    if (code.trim().length < 4) { setCodeError("Kode kelas minimal 4 karakter."); return; }
    setCodeError("");
    void enroll({ joinCode: code.trim() }, "code");
  };

  return (
    <div className="mx-auto max-w-[1280px]">
      <PageHeader title="Jelajah" description={semester ? `Katalog kelas ${semester.label}. Mengikuti kelas mengikuti aturan KRS: masa pengisian, batas SKS dan kapasitas.` : "Katalog kelas semester aktif."} />

      {canJoin && (
        <form noValidate onSubmit={joinByCode} className="mb-6 flex max-w-xl flex-wrap items-end gap-3 rounded-lg border border-line bg-surface p-4">
          <div className="min-w-56 flex-1"><Field id="join-code" label="Punya kode kelas?" hint="Kode dari dosen, misalnya JOIN4F2A." error={codeError}>{(a) => <TextInput id={a.id} aria-describedby={a.describedBy} invalid={a.invalid} maxLength={32} autoCapitalize="characters" value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} />}</Field></div>
          <Button type="submit" disabled={busy === "code"}>{busy === "code" ? "Memproses…" : "Gabung"}</Button>
        </form>
      )}
      {message && <div className="mb-4 max-w-xl"><Alert tone={message.tone} title={message.tone === "success" ? "Berhasil" : "Belum dapat mengikuti kelas"} urgent={message.tone === "error"}>{message.text}</Alert></div>}
      {canJoin && krs.data && <p className="mb-4 text-label text-muted tabular">SKS terambil {krs.data.totalSks} dari {krs.data.maxSks}.</p>}

      <div className="mb-6 md:max-w-[560px]"><SearchInput label="Cari kelas" value={q} onChange={(v) => { setQ(v); setPage(1); }} placeholder="Cari kode atau nama kelas" /></div>

      {semesters.loading || (loading && !data) ? <SkeletonList rows={4} label="Memuat katalog" /> : semesters.error || error ? (
        <ErrorState title="Katalog belum dapat dimuat" onRetry={() => { semesters.reload(); reload(); }}>{(error ?? semesters.error)?.message}</ErrorState>
      ) : !semester ? (
        <EmptyState icon={<Compass />} title="Belum ada semester aktif">Katalog muncul setelah admin menambahkan semester dan kelas.</EmptyState>
      ) : (data ?? []).length === 0 ? (
        <EmptyState icon={q ? <SearchIcon /> : <Compass />} title={q ? `Tidak ada kelas untuk “${q}”` : "Belum ada kelas"} action={q ? <Button variant="secondary" onClick={() => setQ("")}>Hapus pencarian</Button> : undefined}>{q ? "Coba kode atau nama lain." : "Kelas semester ini belum ditambahkan."}</EmptyState>
      ) : (
        <ul className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,300px),1fr))] gap-3" aria-label="Daftar kelas">
          {data!.map((o) => {
            const full = o.capacity !== null && o.enrolledCount >= o.capacity;
            const mine = enrolled.has(o.id);
            return (
              <li key={o.id} className="flex min-w-0 flex-col rounded-lg border border-line bg-surface p-4">
                <div className="mb-2 flex flex-wrap gap-2"><Badge tone="info">{o.code}</Badge><Badge>{o.sks} SKS</Badge>{mine && <Badge tone="success">Terdaftar</Badge>}{full && !mine && <Badge tone="warning">Penuh</Badge>}</div>
                <h2 className="text-h3 font-bold [overflow-wrap:anywhere]">{o.title} <span className="font-normal text-muted">({o.section})</span></h2>
                <p className="mt-0.5 text-label text-muted">{o.lecturerName ?? "Dosen belum ditentukan"}</p>
                <ul className="mt-2 flex flex-col gap-0.5 text-caption text-muted">{o.meetings.map((m, i) => <li key={i} className="tabular">{DAYS[m.weekday]} {hhmm(m.startMinute)}–{hhmm(m.endMinute)}{m.room ? ` · ${m.room}` : ""}{m.kind === "praktikum" ? " · praktikum" : ""}</li>)}</ul>
                <p className="mt-2 flex items-center gap-1.5 text-caption text-muted tabular"><Users aria-hidden className="size-4" />{o.enrolledCount}{o.capacity ? ` / ${o.capacity}` : ""} peserta</p>
                {canJoin && <Button className="mt-4 self-start" variant={mine ? "secondary" : "primary"} disabled={mine || full || busy === o.id} disabledReason={mine ? "Sudah terdaftar" : full ? "Kelas penuh" : undefined} onClick={() => void enroll({ offeringId: o.id }, o.id)}>{mine ? "Sudah terdaftar" : busy === o.id ? "Memproses…" : "Ikuti kelas"}<span className="sr-only"> {o.title}</span></Button>}
              </li>
            );
          })}
        </ul>
      )}
      {pagination && pagination.totalPages > 1 && <div className="mt-6"><Pagination page={pagination.page} pages={pagination.totalPages} onPage={setPage} /></div>}
    </div>
  );
}
