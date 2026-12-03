import { createElement, useEffect, useState } from "react";
import { useParams } from "@/lib/router";
import { ArrowLeft, BookOpen, Construction, SearchX } from "lucide-react";
import { Badge, Card, DemoTag, EmptyState, ErrorState, PageHeader, SkeletonList } from "../../components/ui/display";
import { ButtonLink } from "../../components/ui/Button";
import { moduleIcon } from "../../components/academic/moduleIcons";
import { academicModules, type AcademicModule } from "../../lib/fixtures";
import { useDemo } from "../../lib/demo";

export default function AcademicModule() {
  const { module } = useParams();
  const { demoMode } = useDemo();
  const slug = typeof module === "string" ? module : "";
  const [remote, setRemote] = useState<{ slug: string; status: "loading" | "ready" | "not-found" | "error"; item?: AcademicModule; message?: string }>({ slug: "", status: "loading" });
  const [retryKey, setRetryKey] = useState(0);

  useEffect(() => {
    if (demoMode || !slug) return;
    const controller = new AbortController();
    fetch(`/api/v1/academic/modules/${encodeURIComponent(slug)}`, {
      credentials: "same-origin",
      cache: "no-store",
      signal: controller.signal,
    })
      .then(async (response) => {
        if (response.status === 404) {
          if (!controller.signal.aborted) setRemote({ slug, status: "not-found" });
          return;
        }
        if (!response.ok) throw new Error(response.status === 401 ? "Sesi Anda berakhir. Silakan masuk kembali." : "Modul akademik belum dapat dimuat.");
        const result = await response.json() as { data?: AcademicModule };
        if (!result.data || result.data.slug !== slug || typeof result.data.title !== "string" || typeof result.data.description !== "string" || typeof result.data.icon !== "string") {
          throw new Error("Respons modul akademik tidak sesuai kontrak API.");
        }
        if (!controller.signal.aborted) setRemote({ slug, status: "ready", item: result.data });
      })
      .catch((cause: unknown) => {
        if (!controller.signal.aborted) setRemote({ slug, status: "error", message: cause instanceof Error ? cause.message : "Modul akademik belum dapat dimuat." });
      });
    return () => controller.abort();
  }, [demoMode, slug, retryKey]);

  const m = demoMode
    ? academicModules.find((item) => item.slug === slug)
    : remote.slug === slug && remote.status === "ready" ? remote.item : undefined;
  if (!demoMode && (remote.slug !== slug || remote.status === "loading")) {
    return <div className="max-w-[760px]"><PageHeader title="Memuat modul" /><SkeletonList rows={2} label="Memuat modul akademik" /></div>;
  }
  if (!demoMode && remote.status === "error") {
    return <div className="max-w-[760px]"><PageHeader title="Modul belum dapat dimuat" /><ErrorState title={remote.message ?? "Modul akademik belum dapat dimuat."} onRetry={() => { setRemote({ slug, status: "loading" }); setRetryKey((value) => value + 1); }} /></div>;
  }
  if (!m)
    return (
      <>
        <PageHeader title="Modul tidak ditemukan" />
        <EmptyState icon={<SearchX />} title="Modul ini tidak ada di MyAcademic" action={<ButtonLink to="/app/akademik" variant="secondary">Kembali ke MyAcademic</ButtonLink>}>
          Tautan mungkin salah ketik atau modulnya sudah tidak tersedia.
        </EmptyState>
      </>
    );
  const icon = createElement(moduleIcon(m.icon), { "aria-hidden": true, className: "size-5 text-primary" });
  return (
    <div className="max-w-[760px]">
      <PageHeader
        title={m.title}
        description={<>{m.description} {demoMode && <DemoTag />}</>}
        eyebrow={<span className="inline-flex items-center gap-2">{icon}MyAcademic</span>}
      />
      <Card className="p-5">
        <Badge tone="warning" icon={<Construction aria-hidden className="size-3.5" />}>Belum tersedia di prototipe</Badge>
        <h2 className="mt-4 text-h2 font-bold">Tampilan modul belum tersedia dalam referensi</h2>
        <p className="mt-2 text-body text-muted">
          Menu {m.title} hanya terlihat sebagai pintasan. Menampilkan isinya akan membutuhkan integrasi resmi dengan sistem kampus,
          dan keputusan itu BELUM DIPUTUSKAN. Prototipe tidak menampilkan data {m.title.toLowerCase()} rekaan.
        </p>
        <div className="mt-5 flex flex-wrap gap-2">
          <ButtonLink to="/app/akademik" variant="secondary" icon={<ArrowLeft aria-hidden className="size-4" />}>Kembali ke MyAcademic</ButtonLink>
          <ButtonLink to="/docs/batasan-integrasi" variant="tertiary" icon={<BookOpen aria-hidden className="size-4" />}>Baca batasan integrasi</ButtonLink>
        </div>
      </Card>
    </div>
  );
}
