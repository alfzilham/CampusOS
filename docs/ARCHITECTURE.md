# ARCHITECTURE — CampusOS

## Kondisi dan target

**Kondisi saat ini:** Next.js App Router dan React UI; route pages tipis memanggil screen di `src/views/`; data dan tindakan demo berada di `src/lib/fixtures.ts` serta `src/lib/demo.tsx`. Provider membaca state browser, sehingga ini belum layanan autentikasi atau backend.

**Target yang diminta:** Next.js sebagai web dan REST API, PostgreSQL di Neon melalui Prisma, TypeScript dan Zod; MVC-style controller/service/model; web cookie session dan mobile access/refresh Bearer yang memakai layanan identitas sama. Implementasi dikerjakan di issue #2. Sampai keputusan fondasi tercatat dan API diuji, jangan menganggap target ini sudah tersedia.

## Diagram sistem

```mermaid
flowchart LR
  Browser[Next.js web UI] -->|HTTPS /api/v1 + cookie| API[Route handlers tipis]
  Mobile[Flutter Mobile Agent] -->|HTTPS /api/v1 + Bearer| API
  API --> Controller[src/server/controllers]
  Controller --> Service[src/server/services]
  Service --> Model[src/server/models + Zod]
  Model --> Prisma[Prisma Client]
  Prisma --> DB[(PostgreSQL / Neon)]
  Demo[Mode demo eksplisit] --> UI
```

Diagram menunjukkan arsitektur tujuan; saat ini node API, Prisma, dan database belum terpasang.

## MVC dan struktur target

| Lapisan | Path | Tanggung jawab |
|---|---|---|
| Model | `prisma/schema.prisma`, migrations, seed; `src/server/models/` | Persistensi, akses data, Zod schemas. Query dibatasi user/role di setiap operasi. |
| Service | `src/server/services/` | Aturan bisnis dan auth tanpa tipe HTTP/Next.js. |
| Controller | `src/server/controllers/` | Parse input, validasi, panggil service, bentuk respons. |
| Routes | `src/app/api/v1/**/route.ts` | Adapter HTTP tipis: method, status, header, controller. |
| View | `src/views/`, `src/components/`, `src/layouts/` | UI React; tidak mengakses Prisma atau rahasia server. |

Route handlers harus menjadi satu-satunya pintu HTTP. Modul server-only menandai entry point sensitif dengan `server-only`; jangan mengimpor modul server dari client component.

## Alur data dan keamanan

1. Klien mengirim request ke `/api/v1` dengan sesi cookie web atau Bearer token mobile.
2. Route meneruskan ke controller; controller memvalidasi path/query/body dan autentikasi.
3. Service menegakkan aturan bisnis serta role. Model memasukkan `userId`/membership ke query sehingga ownership tidak hanya diperiksa setelah fetch.
4. Respons memakai envelope dan error versioned yang sama; list memakai pagination eksplisit.

Target auth harus berbagi identitas/credential service untuk web dan mobile; web cookie `httpOnly`, `secure` di production dan `sameSite` sesuai alur; cookie mutations perlu CSRF defense. Mobile memerlukan access token pendek dan refresh token yang dapat dicabut/dirotasi. Hash password harus memakai algoritma password modern. Rate-limit login. Nilai expiry, algoritma/token library, session store, refresh rotation, CSRF mechanism, dan rate-limit store dicatat sebagai keputusan fondasi issue #2 setelah review skill keamanan. UI role guard bukan akses kontrol.

## Env, deploy, dan mode demo

Environment tervalidasi server saat startup dengan Zod. `.env.example` berisi nama/placeholder yang berasal dari penggunaan aktual; jangan commit secret. `DATABASE_URL` dan secret hanya ditambahkan saat implementasi menggunakannya. Production deploy target, domain, backup/restore, migrasi saat deploy, observability, dan retensi data: TBD (owner input needed).

Mode demo dipertahankan di balik flag eksplisit dan memakai fixtures tanpa koneksi database. Jangan mengubah fixture menjadi fallback diam-diam saat auth atau database gagal.

## Keputusan yang ada

| Topik | Keputusan/status |
|---|---|
| Web framework | Next.js App Router (sudah dipakai). |
| API | REST `/api/v1` (permintaan pemilik; implementasi dan skema direncanakan issue #2). |
| Persistence | PostgreSQL di Neon dan Prisma (permintaan pemilik; belum diinstal pada kondisi dokumen dibuat). |
| Input validation | Zod (permintaan pemilik; belum diinstal pada kondisi dokumen dibuat). |
| Auth library/token/session store | TBD sampai evaluasi Phase 4; wajib memenuhi cookie + mobile Bearer/refresh. |
| Provider dan integrasi sistem kampus | Belum ada bukti API resmi; TBD (owner input needed). |

Perbarui status dokumen ini dan `docs/openapi.yaml` dalam PR setiap perubahan kontrak.
