# AgroB Blog & CMS

Website blog untuk Agrob beserta panel admin (CMS) untuk mengelola seluruh kontennya.

## Arsitektur

- **Frontend** (`src/`) - SPA React 18 + Vite + React Router + Tailwind CSS.
  - Publik: `/` (home dari CMS), `/blog`, `/blog/:slug`, halaman dinamis `/:slug`, 404.
  - Admin: `/admin` (setup, login, dashboard, website settings, navigation, hero,
    articles, pages, faq, footer, media, settings).
- **API** (`api/src/`) - Hono yang dideploy sebagai Neon Function `agrobcms`
  (entry: `api/src/index.ts`).
  - Publik: `/api/public/*`, health: `/api/health`.
  - Admin: `/api/admin/*` - butuh bearer token Neon Auth dan user harus terdaftar
    di tabel `admin_users`.
  - Media: upload/hapus file ke Neon Object Storage.
- **Database** - PostgreSQL di Neon + Drizzle ORM. Schema: `api/src/db/schema.ts`,
  migrasi SQL: `api/drizzle/`.
- **Auth** - Neon Auth (better-auth). Admin pertama dibuat lewat `/admin/setup`
  (bootstrap sekali; setelah itu halaman setup terkunci).
- **Media** - Neon Object Storage: bucket `media` (public read) dan `uploads`
  (private).
- **Shared** (`shared/`) - kontrak/tipe yang dipakai frontend dan API.
- **Deploy frontend** - Cloudflare Workers static assets (`wrangler.jsonc`, SPA fallback).

## Local development

Prasyarat: Node.js, Neon CLI yang sudah login, dan project Neon ter-link.

```powershell
neon env pull          # isi .env.local dari branch yang di-pin (.neon)
neon dev --env .env.local   # jalankan API (semua function di neon.ts) di lokal
npm run dev            # Vite dev server di http://localhost:5173
```

Alternatif: tanpa `neon dev`, arahkan `VITE_API_BASE_URL` ke URL function yang
sudah dideploy, lalu cukup `npm run dev`.

## Environment variables

Contoh lengkap ada di `.env.example`. Copy ke `.env.local` (jangan di-commit).

| Variable | Keterangan |
| --- | --- |
| `DATABASE_URL`, `DATABASE_URL_UNPOOLED` | Koneksi Postgres (pooled / langsung). Diisi `neon env pull`. |
| `NEON_AUTH_BASE_URL`, `NEON_AUTH_JWKS_URL` | Neon Auth (diisi otomatis). |
| `AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY`, `AWS_ENDPOINT_URL_S3`, `AWS_REGION` | Object Storage S3-compatible (diisi otomatis). |
| `ALLOWED_ORIGINS` | Origin frontend yang diizinkan CORS, pisahkan dengan koma. |
| `MEDIA_BUCKET` | Bucket default untuk media (`media`). |
| `VITE_API_BASE_URL` | Base URL API untuk frontend (build-time). |
| `VITE_NEON_AUTH_URL` | URL Neon Auth untuk frontend (build-time). |
| `TEST_DATABASE_URL` | Hanya untuk test integrasi (pakai `DATABASE_URL_UNPOOLED`). |

Variabel `VITE_*` di-bake saat build - set ulang untuk setiap environment.

## Migrasi & seed

```powershell
npm run db:generate   # buat migrasi dari perubahan schema
npm run db:migrate    # terapkan migrasi (DATABASE_URL_UNPOOLED)
npm run db:seed       # isi data awal (aman dijalankan ulang)
```

## Test

```powershell
npm run lint
npm run typecheck
npm run test      # butuh TEST_DATABASE_URL untuk test integrasi
npm run build
```

Test integrasi di-skip bila `TEST_DATABASE_URL` kosong. Suite dijalankan serial
(`fileParallelism: false`) karena test integrasi berbagi satu database.

## Deploy

**API (Neon Function)**

```powershell
neon checkout dev        # atau production
neon deploy --env .env.local
neon functions get agrobcms   # catat invocation URL
```

`neon deploy` menerapkan `neon.ts` (function `agrobcms`, bucket media) dan menarik
variabel Neon ke `.env.local`.

**Auth domain** - daftarkan setiap origin frontend agar login tidak kena
"invalid domain":

```powershell
neon neon-auth domain add http://localhost:5173
neon neon-auth domain add https://agrob-blog.yandlaawe.workers.dev   # production
```

**Frontend (Cloudflare Workers static assets)**

- Build: `npm run build` (output `dist`) dengan `VITE_API_BASE_URL` (URL function
  produksi) dan `VITE_NEON_AUTH_URL` di `.env.local` saat build.
- Deploy: `npx wrangler deploy` (butuh Node 22+ dan login Cloudflare).
- `wrangler.jsonc` mengarahkan `dist` dan memakai
  `not_found_handling: single-page-application` untuk routing client-side.
- Daftarkan origin hasil deploy sebagai trusted domain Neon Auth dan di
  `ALLOWED_ORIGINS` pada function (`neon deploy --env .env.local`).

**CI/CD (GitHub Actions)** - `.github/workflows/deploy.yml`

Push ke `main` dan pull request menjalankan lint, typecheck, test, build, serta
pemeriksaan dependensi. Deploy otomatis ke Cloudflare dilakukan oleh **Workers
Builds** (integrasi Git di dashboard Cloudflare); job `deploy` di Actions hanya
berjalan lewat `workflow_dispatch` sebagai fallback manual dan membutuhkan:

- Secrets: `CLOUDFLARE_API_TOKEN` (token dengan izin Workers Editor / Workers
  Scripts: Edit), `CLOUDFLARE_ACCOUNT_ID`, dan `TEST_DATABASE_URL` (connection
  string *unpooled* ke Neon branch `ci-test` - dipakai job verify untuk
  menjalankan migrasi dan API tests yang sebelumnya di-skip).
- Variables: `VITE_API_BASE_URL` dan `VITE_NEON_AUTH_URL` (nilai sama dengan
  `.env.local`, dipakai saat build).

Catatan: deploy lewat Actions (`workflow_dispatch`) tampil di dashboard
Cloudflare dengan sumber `wrangler` (label "Manually deployed") - itu bukan
deploy manual oleh orang lain. Deploy dari push tampil sebagai build Git
melalui Workers Builds.

**Dependabot & dependency health**

- `.github/dependabot.yml` memeriksa dependensi npm setiap minggu (minor/patch
  digabung dalam satu PR, major satu per satu) dan GitHub Actions setiap bulan.
  Setiap PR melewati job verify sehingga versi yang tidak kompatibel tertangkap
  sebelum merge.
- Job `dependencies` memvalidasi dependency tree (`npm ls --all` - memblokir
  deploy bila rusak), melaporkan paket usang (`npm outdated`), dan kerentanan
  (`npm audit`, non-blocking sampai advisory dibereskan; target berikutnya
  `npm audit --omit=dev --audit-level=high` yang memblokir).

**Deploy otomatis: Workers Builds (sisi Cloudflare)**

Di dashboard Cloudflare (Workers & Pages > `agrob-blog` > Settings > Build)
repository GitHub terhubung ke branch `main` dengan build command
`npm ci && npm run build`, deploy command `npx wrangler deploy`, dan build
variable `VITE_API_BASE_URL` + `VITE_NEON_AUTH_URL`. Setiap push ke `main`
menghasilkan deployment dari Git.

## Catatan free plan & limitasi

- Compute Neon auto-suspend saat idle sehingga request pertama bisa lambat
  (cold start).
- Function berjalan di satu region (`ap-southeast-1`) dengan batas CPU, durasi,
  dan ukuran bundle dari paket free.
- Tidak ada rate limiting di API.
- SPA tanpa SSR: HTML pertama hanya shell aplikasi; SEO bergantung pada metadata
  statis dan render di client, halaman dinamis tidak di-prerender.
- Akses admin hanya untuk user yang terdaftar di `admin_users`; bootstrap admin
  hanya bisa dilakukan sekali.
- Media disimpan apa adanya di Object Storage - tidak ada transformasi/resize
  gambar.
