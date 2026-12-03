// 404 for unknown routes. In-app version renders inside the app shell, so it adds no page wrapper of its own.
import { MapPinOff } from "lucide-react";
import { Link } from "@/lib/router";
import { useDocumentTitle } from "../../lib/hooks";
import { ButtonLink } from "../../components/ui/Button";

export default function NotFound({ inApp }: { inApp?: boolean }) {
  useDocumentTitle("Halaman tidak ditemukan");
  const body = (
    <div className="flex flex-col items-center py-10 text-center">
      <div aria-hidden className="mb-4 flex size-16 items-center justify-center rounded-xl bg-green-soft text-primary"><MapPinOff className="size-8" /></div>
      <p className="text-label font-semibold text-muted tabular">404</p>
      <h1 className="mt-1 text-h1 font-bold">Halaman tidak ditemukan</h1>
      <p className="mt-2 max-w-[44ch] text-body text-muted">
        Alamat ini tidak ada di CampusOS. Mungkin tautannya sudah lama atau ada salah ketik.
      </p>
      <div className="mt-6 flex flex-wrap justify-center gap-2">
        <ButtonLink to={inApp ? "/app" : "/"}>{inApp ? "Kembali ke beranda" : "Ke halaman utama"}</ButtonLink>
        <ButtonLink to="/docs" variant="secondary">Lihat panduan</ButtonLink>
      </div>
      {inApp && <Link to="/app/lainnya" className="mt-4 inline-flex min-h-11 items-center text-label font-semibold text-primary hover:underline">Buka semua menu di Lainnya</Link>}
    </div>
  );
  return inApp ? body : <div className="mx-auto max-w-[760px] px-4 py-10 md:px-6">{body}</div>;
}
