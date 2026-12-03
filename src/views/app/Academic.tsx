import { createElement, useEffect, useState } from "react";
import { Link } from "@/lib/router";
import { BookOpen, ChevronRight } from "lucide-react";
import { Alert, Badge, DemoTag, EmptyState, ErrorState, PageHeader, SkeletonList } from "../../components/ui/display";
import { moduleIcon } from "../../components/academic/moduleIcons";
import { academicModules, type AcademicModule } from "../../lib/fixtures";
import { useDemo } from "../../lib/demo";

export default function Academic() {
  const { demoMode } = useDemo();
  const [modules, setModules] = useState<AcademicModule[]>(() => demoMode ? academicModules : []);
  const [loading, setLoading] = useState(!demoMode);
  const [error, setError] = useState<string | null>(null);
  const [retryKey, setRetryKey] = useState(0);

  useEffect(() => {
    if (demoMode) return;
    const controller = new AbortController();
    fetch("/api/v1/academic/modules?limit=100", {
      credentials: "same-origin",
      cache: "no-store",
      signal: controller.signal,
    })
      .then(async (response) => {
        if (!response.ok) throw new Error(response.status === 401 ? "Sesi Anda berakhir. Silakan masuk kembali." : "Daftar modul akademik belum dapat dimuat.");
        const result = await response.json() as { data?: AcademicModule[]; meta?: { pagination?: { total?: number } } };
        if (!Array.isArray(result.data) || typeof result.meta?.pagination?.total !== "number") {
          throw new Error("Respons modul akademik tidak sesuai kontrak API.");
        }
        if (controller.signal.aborted) return;
        setModules(result.data);
        setError(null);
      })
      .catch((cause: unknown) => {
        if (!controller.signal.aborted) setError(cause instanceof Error ? cause.message : "Daftar modul akademik belum dapat dimuat.");
      })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [demoMode, retryKey]);

  const items = demoMode ? academicModules : modules;
  if (!demoMode && loading) return <div className="max-w-[1100px]"><PageHeader title="MyAcademic" description="Pintasan modul akademik kampus." /><SkeletonList rows={6} label="Memuat modul akademik" /></div>;
  if (!demoMode && error) return <div className="max-w-[1100px]"><PageHeader title="MyAcademic" description="Pintasan modul akademik kampus." /><ErrorState title={error} onRetry={() => { setLoading(true); setRetryKey((value) => value + 1); }} /></div>;

  return (
    <>
      <PageHeader title="MyAcademic" description={<>Pintasan modul akademik kampus. {demoMode && <DemoTag />}</>} />
      <div className="max-w-[1100px]">
        <Alert tone="info" title="Pintasan ini hanya teramati sebagai menu">
          Isi setiap modul tidak terlihat di referensi, jadi prototipe menampilkan halaman penjelasan, bukan data.
        </Alert>
        {items.length === 0 ? (
          <EmptyState icon={<BookOpen />} title="Belum ada modul akademik">Belum ada pintasan modul yang tersedia.</EmptyState>
        ) : <ul className="mt-6 grid grid-cols-[repeat(auto-fill,minmax(min(100%,240px),1fr))] gap-3">
          {items.map((m) => {
            const icon = createElement(moduleIcon(m.icon), { className: "size-6" });
            return (
              <li key={m.slug}>
                <Link to={`/app/akademik/${m.slug}`} className="flex h-full min-h-20 items-start gap-3 rounded-lg border border-line bg-surface p-4 hover:bg-subtle/50">
                  <span aria-hidden className="flex size-11 shrink-0 items-center justify-center rounded-md bg-green-soft text-primary">{icon}</span>
                  <span className="min-w-0 flex-1">
                    <span className="block font-semibold">{m.title}</span>
                    <span className="block text-label text-muted">{m.description}</span>
                    <Badge className="mt-2">Belum tersedia</Badge>
                  </span>
                  <ChevronRight aria-hidden className="mt-3 size-5 shrink-0 text-muted" />
                </Link>
              </li>
            );
          })}
        </ul>}
      </div>
    </>
  );
}
