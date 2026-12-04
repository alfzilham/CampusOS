import { Download, ShieldAlert } from "lucide-react";
import Link from "next/link";
import { Card } from "@/components/ui/display";
import { androidReleaseMetadata } from "@/lib/android-release";

function formatSize(bytes: number) {
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function AndroidDownloadCard() {
  const release = androidReleaseMetadata;
  return (
    <section aria-labelledby="android-download" className="mx-auto w-full max-w-[1200px] px-4 md:px-6">
      <Card className="border-forest/20 bg-surface p-5 md:p-6">
        <div className="grid gap-5 md:grid-cols-[minmax(0,1fr)_minmax(0,0.8fr)] md:items-start">
          <div>
            <p className="text-caption font-bold tracking-wide text-primary uppercase">Android</p>
            <h2 id="android-download" className="mt-1 text-h2 font-bold">CampusOS untuk Android</h2>
            {release.url === null ? (
              <>
                <p className="mt-2 inline-flex rounded-full bg-yellow-soft px-3 py-1 text-label font-semibold text-yellow-ink">Segera hadir</p>
                <p className="mt-3 max-w-[58ch] text-body text-muted">Aplikasi Android belum dirilis. Untuk sekarang, pasang CampusOS sebagai PWA dari browser dan gunakan dengan cara yang sama.</p>
                <Link href="/docs/pasang-aplikasi" className="mt-4 inline-flex min-h-11 items-center rounded-md border border-control px-4 text-label font-semibold text-primary hover:bg-subtle">Petunjuk pemasangan PWA</Link>
              </>
            ) : (
              <>
                <p className="mt-2 text-body text-muted">Versi {release.version} · minimum Android 7.0 (API 24)</p>
                <a href={release.url} download className="mt-4 inline-flex min-h-11 items-center gap-2 rounded-md bg-primary px-4 text-label font-semibold text-white hover:bg-primary/90"><Download aria-hidden className="size-4" />Unduh APK · {formatSize(release.sizeBytes!)}</a>
                <dl className="mt-4 grid gap-2 text-label sm:grid-cols-[auto_1fr]">
                  <dt className="font-semibold">Build minimum</dt><dd>{release.minSupportedBuild}</dd>
                  <dt className="font-semibold">SHA-256</dt><dd className="break-all font-mono text-caption">{release.sha256}</dd>
                  <dt className="font-semibold">Dirilis</dt><dd>{new Intl.DateTimeFormat("id-ID", { dateStyle: "long", timeZone: "UTC" }).format(new Date(release.releasedAt!))}</dd>
                </dl>
              </>
            )}
          </div>
          {release.url !== null && (
            <div>
              <h3 className="text-label font-bold">Sebelum memasang</h3>
              <ol className="mt-2 flex flex-col gap-2 text-label text-muted">
                <li>1. Unduh APK, lalu buka berkasnya.</li>
                <li>2. Jika diminta, izinkan pemasangan dari sumber ini di pengaturan Android.</li>
                <li>3. Tinjau peringatan Google Play Protect sebelum melanjutkan.</li>
                <li>4. Konfirmasi pemasangan dan buka CampusOS.</li>
              </ol>
              <p className="mt-3 flex gap-2 rounded-md bg-yellow-soft p-3 text-caption text-yellow-ink"><ShieldAlert aria-hidden className="size-4 shrink-0" />APK diunduh di luar Play Store dan dapat menampilkan peringatan Play Protect. Pastikan sumber dan hash berkas sesuai.</p>
              {release.notes.length > 0 && <ul className="mt-3 list-disc pl-5 text-caption text-muted">{release.notes.map((note) => <li key={note}>{note}</li>)}</ul>}
            </div>
          )}
        </div>
      </Card>
    </section>
  );
}
