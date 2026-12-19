# AgroB Admin CMS - Design

Tanggal: 2026-12-19
Status: menunggu persetujuan

## 1. Intent dan kenapa

Website publik AgroB saat ini adalah SPA statis (Vite + React + TypeScript)
yang seluruh kontennya hardcoded di komponen. Tujuannya: pemilik website
bisa mengelola semua konten (settings global, navigasi, hero/slider, artikel,
FAQ, footer) dari dashboard admin tanpa mengubah kode, dan website publik
otomatis menampilkan perubahan itu - tanpa kehilangan identitas visual yang
sudah ada.

Dokumen sumber: `AgroB_Admin_CMS_AI_Agent_Prompt.md` di root repo.

## 2. Kondisi repo saat ini (audit)

- **Stack**: Vite 6, React 18, TypeScript 5.6, Tailwind (config v3 +
  plugin `@tailwindcss/vite`), react-router-dom 7, motion, GSAP.
- **Tidak ada**: backend, database, auth, media storage, test framework.
  `dist/` adalah hasil build statis.
- **Konten hardcoded**:
  | Komponen | Konten |
  | --- | --- |
  | `src/components/Header.tsx` | nav items (Home/About/Service/Blog), tombol Contact, logo SVG, theme toggle |
  | `src/components/HeroSection.tsx` | heading, deskripsi, CTA, 3 slide Unsplash, interval 5 detik |
  | `src/components/TrendingArticles.tsx` | heading, deskripsi, 6 artikel dummy |
  | `src/components/FAQSection.tsx` | heading, deskripsi, 5 FAQ (1 dengan jawaban+image) |
  | `src/components/Footer.tsx` | brand, email, kolom Company/Support, newsletter, social, copyright |
- **Route publik**: `/` (Home), `/about`, `/service`, `/blog` (`ComingSoon`),
  404 (`NotFound`).
- **Design tokens**: `primary #10B981`, `primary-dark #059669`, `dark #0F172A`
  di `tailwind.config.js`; glassmorphism di `src/index.css`; dark mode via
  class + localStorage.
- **Deployment**: SPA statis; belum ada konfigurasi hosting.

## 3. Goals

1. Admin terautentikasi bisa CRUD, reorder, hide/show, draft/publish, dan
   upload media untuk semua konten website.
2. Website publik merender konten dari CMS (bukan hardcoded), dengan
   fallback yang aman bila konten/API kosong.
3. Konten draft/inactive tidak pernah bocor ke publik.
4. Design public tetap sama; behavior existing tidak rusak.
5. Berjalan di stack Neon-native (keputusan pendekatan B) + frontend statis
   di Cloudflare Pages.
6. Test, lint, typecheck, dan build produksi lolos.

## 4. Non-goals (v1)

- Multi-role RBAC (cukup satu peran admin).
- WYSIWYG editor berat; body artikel memakai Markdown.
- Editing warna tema dari CMS (lihat 3: alasan di bagian Constraints).
- i18n, e-commerce, komentar pembaca.
- Redesign halaman publik.

## 5. Anti-goals (gagal walau fitur "jalan")

- CMS yang masih butuh edit kode untuk mengubah konten.
- Mengubah tampilan/responsivitas website publik.
- Draft/artikel nonaktif bisa diakses publik lewat ID/slug.
- Menyimpan binary gambar di Postgres.
- Secret/kredensial masuk ke git atau ke bundle frontend.

## 6. Constraints

- Pertahankan stack frontend existing; tanpa framework baru di frontend.
- Backend: **Neon Functions** (Node.js 24, Hono) di project
  `red-night-43698482` (region `aws-ap-southeast-1` - didukung Functions,
  Object Storage, Realtime).
- Database: Neon Postgres via `pg` Pool + Drizzle ORM di dalam Function
  (`attachDatabasePool` wajib). Migrasi via drizzle-kit memakai
  `DATABASE_URL_UNPOOLED` (koneksi langsung, bukan pooled).
- Media: Neon Object Storage, bucket `public_read` baru bernama `media`
  untuk gambar yang disajikan; bucket `uploads` (private, sudah ada di
  `neon.ts`) dipertahankan.
- Auth: Neon Managed Better Auth (sudah aktif di branch). SPA memakai
  `@neon/auth`; API memverifikasi JWT (JWKS `NEON_AUTH_JWKS_URL`, issuer
  dari `NEON_AUTH_BASE_URL`).
- Hosting frontend: Cloudflare Pages (static SPA, `_redirects` fallback).
- Free plan Neon: 1 GB Postgres storage, 100 CU-hours/project/bulan, 5 GB
  egress, Functions 1 jt invokasi/bulan, Object Storage 5 GB - cukup untuk
  skala blog ini.
- Warna tema tidak bisa diedit dari CMS di v1: warna di-hardcode di
  `tailwind.config.js`; mendukung runtime theme color berarti refactor
  semua pemakaian warna ke CSS variable di seluruh komponen - risiko
  regresi visual tinggi tanpa manfaat konten nyata. Dicatat sebagai
  enhancement opsional.

## 7. Pendekatan yang dipertimbangkan

| | A: Cloudflare penuh | B: Neon-native (DIPILIH) | C: Hybrid |
| --- | --- | --- | --- |
| API | Cloudflare Worker | Neon Functions | Cloudflare Worker |
| Auth | Custom session | Neon Managed Better Auth | Neon Auth |
| Media | Cloudflare R2 | Neon Object Storage | Neon Object Storage |
| Provider | 2 (Cloudflare+Neon) | 1 (Neon) + hosting statis | 2 |
| Biaya | Free tier CF + Neon | Free plan Neon (tanpa kartu) | CF + Neon |

**Keputusan user: B.** Alasan: semua layanan backend (Auth, Object Storage,
Functions, Realtime) sudah aktif di project Neon dan masuk kuota Free;
tidak ada risiko tagihan (compute suspend, bukan tagihan); Workers Free
punya batas 10 ms CPU per request yang berisiko untuk hashing password,
sedangkan Functions memakai kuota capacity-hours. Kompromi: tidak ada
Cloudflare Workers sebagai backend.

## 8. Arsitektur (B)

```text
Browser (SPA React di Cloudflare Pages)
   |  fetch HTTPS + Authorization: Bearer <Neon Auth JWT> (admin)
   v
Neon Function "agrobcms" (Hono API, region aws-ap-southeast-1)
   |            \
   v             v
Neon Postgres    Neon Object Storage (bucket media, public_read)
(Drizzle + pg)   (gambar CMS; key disimpan di Postgres)
```

Struktur repo:

```text
agrob-blog/
├─ neon.ts                  # IaC Neon: buckets + functions (agrobcms)
├─ drizzle.config.ts        # schema: api/db/schema.ts, pakai DATABASE_URL_UNPOOLED
├─ src/                     # SPA existing
│  ├─ admin/                # dashboard admin (layout, pages, components)
│  ├─ lib/                  # api client, auth client, hooks, utils
│  ├─ components/           # public components (diintegrasikan ke CMS)
│  └─ content/defaults.ts    # fallback konten publik bila API kosong/down
├─ api/                     # kode Neon Function
│  ├─ src/index.ts          # entry Hono (default export handler)
│  ├─ src/routes/public.ts   # endpoint baca publik
│  ├─ src/routes/admin.ts    # endpoint admin (auth + admin check)
│  ├─ src/middleware/       # auth, cors, error handler
│  ├─ src/services/         # storage (S3), logika konten
│  ├─ src/db/schema.ts       # Drizzle schema
│  ├─ src/db/client.ts       # Pool + drizzle
│  └─ scripts/seed.ts        # seed konten awal + admin pertama
└─ docs/superpowers/specs/
```

## 9. Auth dan otorisasi

- **Login admin**: halaman `/admin/login` memakai `@neon/auth` client
  (`signIn.email`). Session dikelola client; token JWT diambil via
  `.token()` (expiry 15 menit, refresh otomatis oleh client).
- **Verifikasi di API**: setiap request `/api/admin/*` memverifikasi JWT
  terhadap JWKS + issuer, lalu mengecek `sub` (user id) ada di tabel
  `admin_users`. Ditolak 401 (tanpa token valid) / 403 (bukan admin).
- **Bootstrap admin pertama**: route `/admin/setup` hanya aktif bila
  `admin_users` kosong (dicek endpoint `GET /api/admin/bootstrap-status`).
  Setelah satu akun dibuat (`signUp.email`) endpoint mempromosikan user itu
  secara atomik dan setup terkunci selamanya.
- **Trusted domains**: `http://localhost:5173` dan origin production
  didaftarkan via `neon neon-auth domain add` (sudah default-allow
  localhost; production origin wajib didaftarkan saat deploy).
- Sign-out dari dashboard; session expired → redirect ke login.
- Tidak ada secret auth di kode; semua via env Neon yang di-inject.

## 10. Data model (Drizzle, Postgres)

Semua tabel: `id` uuid PK default (atau smallint singleton), `created_at`,
`updated_at` timestamptz. Nama tabel snake_case.

- `admin_users`: `user_id` text PK (id Neon Auth), `created_at`.
- `media_assets`: `id`, `bucket` text, `object_key` text UNIQUE, `alt` text,
  `mime_type`, `size_bytes`, `width`, `height`, `created_at`.
- `site_settings` (singleton, id=1): `site_name`, `brand_name`,
  `logo_media_id` FK->media (SET NULL), `favicon_media_id`, `description`,
  `contact_email`, `contact_info`, `default_seo_title`,
  `default_seo_description`, `og_media_id`.
- `social_links`: `id`, `platform`, `url`, `sort_order`, `visible`.
- `navigation_items`: `id`, `label`, `href`, `is_external`, `sort_order`,
  `visible`.
- `header_settings` (id=1): `contact_label`, `contact_href`, `visible`.
- `hero_settings` (id=1): `heading`, `description`, `cta_label`, `cta_url`,
  `autoplay` bool, `interval_ms` int, `show_controls` bool, `visible`.
- `hero_slides`: `id`, `media_id` FK (RESTRICT), `alt`, `sort_order`,
  `visible`.
- `trending_settings` (id=1): `heading`, `description`, `display_limit` int,
  `visible`.
- `articles`: `id`, `slug` UNIQUE, `title`, `excerpt`, `body_md`,
  `thumbnail_media_id` FK, `image_alt`, `author`, `category`,
  `meta_title`, `meta_description`, `published_at`, `status`
  enum(`draft`,`published`), `is_trending` bool, `sort_order`, `visible`.
- `pages`: `id`, `slug` UNIQUE, `title`, `body_md`, `meta_title`,
  `meta_description`, `og_media_id` FK nullable, `status`
  enum(`draft`,`published`), `visible`, `sort_order`, `created_at`,
  `updated_at`. Halaman statis yang bisa dibuat/diedit admin (mis. about,
  service, halaman baru). Nav item bisa menunjuk ke slug halaman ini.
- `faq_settings` (id=1): `heading`, `description`, `visible`.
- `faqs`: `id`, `question`, `answer` text (plain text, baris baru), `media_id`
  FK nullable, `sort_order`, `enabled`, `default_open`.
- `footer_settings` (id=1): `brand_description`, `contact_email`,
  `newsletter_heading`, `newsletter_description`, `newsletter_placeholder`,
  `newsletter_button_label`, `copyright_text`, `terms_url`, `privacy_url`.
- `footer_columns`: `id`, `title`, `sort_order`.
- `footer_links`: `id`, `column_id` FK ON DELETE CASCADE, `label`, `href`,
  `sort_order`, `visible`.
- `newsletter_subscribers`: `id`, `email` UNIQUE, `created_at`.

Index: `articles(status, published_at DESC)`, `articles(slug)` unique,
index pada semua `sort_order`, FK `footer_links(column_id)`.

Deletion: media yang masih direferensikan tidak bisa dihapus
(`ON DELETE RESTRICT`); artikel/FAQ/slide boleh dihapus bebas. Cleanup
media tak terpakai via halaman Media (filter "unused").

## 11. API (Hono, satu Function `agrobcms`)

Semua response JSON `{ data }` / error `{ error: { code, message } }`.
Semua input divalidasi dengan zod. CORS allowlist dari env
`ALLOWED_ORIGINS`.

**Publik (tanpa auth, hanya konten published/visible/enabled):**
- `GET /api/public/site` - settings global + nav + header + hero + slides +
  trending settings + FAQ settings + footer (satu request untuk home).
- `GET /api/public/articles?page&limit` - artikel published, paginated.
- `GET /api/public/articles/:slug` - detail artikel published (404 untuk
  draft/nonaktif, bahkan dengan slug benar).
- `GET /api/public/faqs` - FAQ enabled.
- `GET /api/public/pages/:slug` - halaman published (404 untuk draft/
  nonaktif).
- `POST /api/public/newsletter` - subscribe email.

Public response hanya berisi field publik (tanpa status internal, tanpa
data admin).

**Admin (JWT + admin):**
- `GET /api/admin/bootstrap-status` (publik-terbatas: hanya `{setupRequired}`)
- `POST /api/admin/bootstrap` - promosi admin pertama (sekali seumur hidup)
- `GET /api/admin/me`
- `GET/PUT /api/admin/settings/site`, `/header`, `/hero`, `/trending`,
  `/faq`, `/footer` (singleton upsert)
- CRUD koleksi: `/api/admin/social-links`, `/navigation`, `/hero-slides`,
  `/articles`, `/pages`, `/faqs`, `/footer-columns`, `/footer-links`
  (GET list, GET :id, POST, PUT :id, PATCH :id/status, DELETE :id)
- `PUT /api/admin/<koleksi>/order` - body `{ ids: [] }` reorder batch.
- `GET /api/admin/media?usage=all|unused`, `POST /api/admin/media`
  (multipart upload), `PATCH /api/admin/media/:id` (alt), `DELETE`.
- `GET /api/admin/stats` - dashboard overview (counts dari data nyata).
- `GET /api/admin/subscribers` - daftar subscriber newsletter.

## 12. Media

- Upload hanya via admin API: validasi MIME
  (`image/jpeg|png|webp|avif|gif`) - SVG ditolak (risiko XSS), max 5 MB,
  magic bytes dicek.
- Key: `media/<uuid>.<ext>`, `Cache-Control: public, max-age=31536000, immutable`
  (key unik per upload; replace = key baru).
- Upload via AWS S3 SDK (`forcePathStyle: true`) ke bucket `media`
  (`public_read`); metadata disimpan di `media_assets`.
- Public URL: `${AWS_ENDPOINT_URL_S3}/media/<key>` dibangun di Function dan
  dikirim ke frontend; DB hanya menyimpan key. Rekomendasi CDN (Cloudflare)
  di depan endpoint dicatat untuk produksi.
- Preview sebelum simpan di admin (local object URL), replace & remove.

## 13. Frontend publik

- Data layer `src/lib/api.ts` + hook `useSiteContent()` dengan state
  loading/empty/error. Saat API kosong/gagal → fallback ke
  `src/content/defaults.ts` (konten saat ini) agar layout tidak rusak.
- Header, Hero, Trending, FAQ, Footer diubah menerima props dari hook;
  markup, class, dan animasi dipertahankan.
- Halaman baru: `/blog` (daftar artikel dari CMS) dan `/blog/:slug`
  (detail artikel, body Markdown dirender `react-markdown` tanpa raw HTML).
- `/about`, `/service`, dan halaman baru apa pun dirender oleh route
  dinamis `/:slug` dari tabel `pages` (route statis tetap menang atas
  dinamis; slug tidak ditemukan → 404 existing). Admin bisa membuat
  halaman baru lalu menambahkannya sebagai tab menu dari modul Navigasi.
- Meta title/description/OG per halaman via hook kecil (tanpa dependency).
- Loading state: skeleton halus / render setelah data siap; tanpa layout shift
  besar.

## 14. Admin dashboard (UI)

- Route: `/admin/login`, `/admin/setup`, `/admin` (overview),
  `/admin/website`, `/admin/navigation`, `/admin/hero`, `/admin/articles`,
  `/admin/articles/new`, `/admin/articles/:id`, `/admin/pages`,
  `/admin/pages/new`, `/admin/pages/:id`, `/admin/faq`,
  `/admin/footer`, `/admin/media`, `/admin/settings` (SEO + social).
- Layout: sidebar (collapse di mobile), header (breadcrumb, user menu,
  logout), area konten. Bahasa UI: Indonesia.
- Komponen form: input teks/textarea, field gambar dengan preview,
  toggle status, tombol urut naik/turun (alternatif drag yang accessible -
  tanpa dependency baru), dialog konfirmasi hapus, inline feedback sukses/
  error, warning unsaved changes (`beforeunload` + blocker router).
- Overview: statistik nyata dari `GET /api/admin/stats` (total/published/
  draft artikel, jumlah FAQ, slide hero aktif) + quick links.
- Guard: `AdminGuard` mengecek session + `/api/admin/me`.
- Visual: konsisten brand AgroB (primary emerald, glass halus dibatasi),
  tipografi jelas, tanpa gradient berlebihan.

## 15. Security

- Semua mutasi admin diverifikasi server-side (JWT + admin_users), bukan
  hanya UI.
- zod validation di semua endpoint; parameterized query via Drizzle.
- FAQ/body artikel tidak dirender sebagai HTML mentah.
- CORS allowlist; tidak ada secret di frontend; `.env*` tidak di-commit
  (`.env.local` sudah ter-ignore via `*.local`).
- Error API tidak membocorkan stack/detail internal.
- Upload: magic bytes + MIME allowlist + size limit + key digenerate server.

## 16. Testing dan verifikasi

Tambah (framework belum ada): **Vitest** + `@testing-library/react` untuk SPA.
- API: test integrasi Hono (`app.request()`) terhadap database branch test
  (`neon checkout test --create`), mencakup: auth (401/403), CRUD tiap tipe,
  validasi, reorder, draft tidak tampil di endpoint publik, publik hanya
  published, media upload valid/invalid.
- SPA: test render komponen publik dari data CMS (mock fetch), fallback saat
  API kosong, guard admin.
Script: `npm run test`, `npm run lint`, `npm run build` (tsc -b + vite),
`npm run db:generate`, `npm run db:migrate`, `npm run db:seed`.

## 17. Deployment

- **Frontend**: Cloudflare Pages - build `npm run build`, output `dist`,
  env build-time `VITE_API_BASE_URL`, `VITE_NEON_AUTH_URL`. SPA fallback
  `public/_redirects`: `/* /index.html 200`.
- **Backend**: `neon deploy --env .env.local` (Function `agrobcms` dari
  `neon.ts`). Env Function: `ALLOWED_ORIGINS`, `MEDIA_BUCKET=media` +
  variabel Neon otomatis (`DATABASE_URL`, `NEON_AUTH_*`, `AWS_*`).
- **DB**: migrasi drizzle-kit dengan `DATABASE_URL_UNPOOLED`, lalu seed.
- `.env.example` berisi placeholder saja. Development memakai branch dev/test
  Neon; production memakai branch production (Neon branching).
- Instruksi lengkap ditulis di README (local dev, migrasi, deploy, origin
  auth, Pages).

## 18. Rencana fase implementasi

1. **Fondasi**: Hono Function scaffold + `neon.ts` (`functions.agrobcms`,
   bucket `media`), Drizzle schema, drizzle.config, migrasi di branch dev.
2. **Auth + seed**: bootstrap admin, seed konten dari komponen existing,
   middleware auth/admin.
3. **Admin API**: singleton settings, CRUD koleksi (termasuk `pages`),
   reorder, media upload, stats, newsletter.
4. **Admin UI**: layout, login/setup, semua modul (termasuk Pages), media
   library.
5. **Integrasi publik**: hook konten, refactor komponen, /blog + detail,
   route dinamis halaman, fallback.
6. **Verifikasi**: test API + SPA, lint, typecheck, build, deploy Function di
   branch dev dan uji end-to-end, lalu instruksi deploy production.

## 19. Yang diputuskan user vs builder

- **User**: pendekatan B (Neon-native); project/deployment Neon; dokumen
  tugas sebagai scope konten; semua halaman (about, service, halaman baru)
  dapat dikelola dari CMS, termasuk logo dan penambahan tab menu.
- **Builder (saya)**: Hono + Drizzle + zod; bucket `media` public_read;
  Markdown bukan WYSIWYG; reorder via tombol naik/turun; admin_users
  allowlist; tanpa edit warna tema di v1; struktur API di atas.

## 20. Risiko dan limitasi

- SPA fetch runtime: konten butuh beberapa ms round-trip + loading state
  (tidak ada SSR).
- Free plan: tanpa rate limiting (tidak ada KV), tanpa IP allow; jangan
  dipakai untuk traffic besar.
- Email verifikasi memakai shared SMTP Neon; SMTP produksi perlu
  dikonfigurasi nanti.
- Cloudflare Pages memerlukan akun Cloudflare (gratis) untuk deploy;
  bila belum ada, frontend tetap bisa dijalankan lokal / hosting statis lain.
- Function dan bucket harus ada di region project (`aws-ap-southeast-1`) -
  sudah sesuai.
