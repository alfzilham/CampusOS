import { Link } from "@/lib/router";
import { ChevronRight } from "lucide-react";
import { Alert, Badge, PageHeader } from "../../components/ui/display";
import { moduleIcon } from "../../components/academic/moduleIcons";
import { academicModules } from "../../lib/fixtures";

export default function Academic() {
  return (
    <>
      <PageHeader title="MyAcademic" description="Pintasan modul akademik kampus." />
      <div className="max-w-[1100px]">
        <Alert tone="info" title="Pintasan ini hanya teramati sebagai menu">
          Isi setiap modul tidak terlihat di referensi, jadi prototipe menampilkan halaman penjelasan, bukan data.
        </Alert>
        <ul className="mt-6 grid grid-cols-[repeat(auto-fill,minmax(min(100%,240px),1fr))] gap-3">
          {academicModules.map((m) => {
            const Icon = moduleIcon(m.icon);
            return (
              <li key={m.slug}>
                <Link to={`/app/akademik/${m.slug}`} className="flex h-full min-h-20 items-start gap-3 rounded-lg border border-line bg-surface p-4 hover:bg-subtle/50">
                  <span aria-hidden className="flex size-11 shrink-0 items-center justify-center rounded-md bg-green-soft text-primary"><Icon className="size-6" /></span>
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
        </ul>
      </div>
    </>
  );
}
