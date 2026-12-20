# AgroB-CMS Admin Dashboard Redesign - Design

Tanggal: 2026-12-20
Status: menunggu persetujuan

## 1. Intent dan kenapa

Admin CMS AgroB sudah berfungsi penuh (semua modul, auth, API), tetapi
tampilannya masih Tailwind polos tanpa identitas visual. Referensi desain
`redesign/AgroB-CMS Admin Dashboard.png` mendefinisikan tampilan baru:
dashboard premium yang bersih, modern, tenang, dan editorial dengan aksen
emerald AgroB.

Tujuan: membangun ulang admin agar setia pada referensi, dengan Light,
Dark, dan System mode yang berlaku di seluruh admin, tanpa menyentuh
fungsi CMS, backend, atau tampilan website publik.

Dokumen sumber:
- `AGROB_CMS_DASHBOARD_DESIGN_PROMPT.md` (spesifikasi tugas).
- `redesign/AgroB-CMS Admin Dashboard.png` (sumber kebenaran visual,
  Light Mode).
- `docs/superpowers/specs/2026-12-19-agrob-cms-design.md` (desain CMS
  yang sudah diimplementasikan).

## 2. Kondisi repo saat ini (audit)

- **Stack**: Vite 6, React 18, TypeScript 5.6, Tailwind 3.4
  (`darkMode: "class"`), react-router-dom 7, Vitest + Testing Library.
- **Admin**: `src/admin/` sudah berisi `AdminLayout` (sidebar + topbar
  sederhana), `AdminGuard`, dan 10 halaman modul (website, navigasi,
  hero, artikel list/editor, halaman list/editor, FAQ, footer, media,
  pengaturan) plus login/setup. Semua memakai warna Tailwind hardcoded
  (`bg-white`, `border-slate-200`, dst) tanpa dark mode admin.
- **Dashboard** (`DashboardPage.tsx`) sudah memakai data nyata dari
  `GET /api/admin/stats` (artikel, halaman, FAQ, slide hero aktif,
  subscriber) dengan loading/error/empty state.
- **Website publik** punya sistem tema sendiri: class `.dark` di
  `<html>` + localStorage key `theme` (`Header.tsx`), plus utility
  glassmorphism di `src/index.css`. Ini harus tetap utuh.
- **Font**: Inter (Google Fonts) - dipakai semua halaman.
- **Ikon**: tidak ada icon library; admin memakai SVG inline. Tidak ada
  logo file terpisah; brand mark daun adalah SVG di `Header.tsx`.
- **Backend**: Neon Functions (Hono) + Neon Postgres, tidak berubah di
  pekerjaan ini.

## 3. Goals

1. Dashboard admin setia pada referensi: shell sidebar ~260 px, topbar,
   heading, 5 kartu statistik (3 + 2), grid Pintasan 3x2, footer.
2. Light, Dark, dan System mode berfungsi di seluruh admin, persisten,
   tanpa flash tema salah.
3. Design token dan komponen reusable yang dipakai semua halaman admin.
4. Data statistik nyata (API), bukan angka karangan; mini chart dekoratif.
5. Semua kontrol yang tampil berfungsi (tidak ada tombol mati).
6. Test, lint, typecheck, dan build produksi lolos; website publik tidak
   berubah.

## 4. Non-goals

- Mengubah backend, API, schema, atau data model.
- Mengubah tampilan/perilaku website publik (termasuk sistem temanya).
- Migrasi framework, Tailwind 4, atau library styling lain.
- Multi-role, halaman profil user, atau fitur admin baru.
- Menyelaraskan seluruh halaman admin ke referensi dalam satu langkah
  (dikerjakan bertahap, lihat section 12).

## 5. Anti-goals (gagal walau fitur "jalan")

- Tema admin bertabrakan/merusak tema publik (`.dark` + key `theme`).
- Angka atau persentase statistik palsu yang tampak seperti data nyata.
- Tombol/tautan mati, termasuk "Lihat Semua" dan chevron user.
- Flash tema salah saat reload halaman admin.
- Dark mode hasil inversi otomatis yang kontrasnya tidak terbaca.

## 6. Constraints

- Pertahankan stack: Vite + React 18 + Tailwind 3 + react-router 7.
- Satu dependency baru: `lucide-react` untuk ikon garis yang konsisten.
- Font tetap Inter (sudah cocok dengan referensi).
- Referensi hanya Light Mode; Dark Mode dirancang dari token spesifikasi
  prompt (section 5) dan diuji kontrasnya.
- Viewport acuan desktop 1680x900, tetap responsif ke tablet/mobile.
- Data statistik dari `GET /api/admin/stats`; endpoint tidak diubah.
- Preferensi tema admin disimpan di key `agrob-cms-theme` (terpisah dari
  key publik `theme`).

## 7. Pendekatan yang dipertimbangkan

| | A: Token CSS variable + warna semantik Tailwind (DIPILIH) | B: Varian `dark:` di setiap elemen | C: CSS komponen custom |
| --- | --- | --- | --- |
| Cara | `--color-*` per `[data-theme]`, didaftarkan sebagai warna Tailwind | `darkMode: "class"` + `dark:` di tiap elemen | Kelas BEM di file CSS terpisah |
| Trade-off | Refactor warna halaman yang disentuh; satu sumber kebenaran | Dua set kelas di setiap elemen; mudah terlewat | Kontrol penuh tapi meninggalkan konvensi proyek |
| Hasil | Tema konsisten otomatis, cocok untuk migrasi bertahap | Tidak cocok untuk presisi | Lambat, tidak diperlukan |

**Keputusan user: A**, ikon memakai `lucide-react`.

## 8. Design system dan token

### 8.1 Token warna

CSS variable didefinisikan di file baru `src/admin/theme.css`
(di-import dari `index.css`), memakai nilai dari prompt:

- Light: `:root[data-theme="light"]` - brand `#07966f`, page `#f4f7fb`,
  sidebar/surface `#ffffff`, text `#101b2e`, border `#e5eaf1`, dst.
- Dark: `[data-theme="dark"]` - brand `#20c997`, page `#11171d`, sidebar
  `#151d24`, surface `#1b252e`, text `#edf4f7`, border `#2b3944`, dst.

Didaftarkan di `tailwind.config.js` sebagai warna semantik bernama baru
(tidak menimpa `primary` milik publik):

```
brand / brand-strong / brand-soft
page / sidebar / surface / surface-muted
ink / ink-secondary / ink-muted
line
accent-success / accent-violet / accent-orange / accent-blue / accent-teal
```

Plus token pendukung: `boxShadow.card`, radius (pill=full, card=16px,
tile=12px, field=10px), `focus-visible` ring, dan z-index layer
(drawer 40, popover 50, dialog 60, toast 70).

### 8.2 Aturan pemakaian

- Komponen admin tidak boleh memakai warna palet Tailwind mentah
  (`slate-*`, `emerald-*`, dst) kecuali tint aksen kartu yang memang
  semi-transparan (didokumentasikan di komponennya).
- Border melakukan separasi utama; shadow hanya untuk kartu dan popover.

## 9. Tema (Light / Dark / System)

- `ThemeProvider` + `useTheme` di `src/admin/theme/`: nilai tersimpan
  `light | dark | system`, default `system`, key `agrob-cms-theme`.
- Tema efektif di-resolve via `matchMedia("(prefers-color-scheme: dark)")`
  dengan listener aktif selama mode `system`.
- **Isolasi dari publik**: `ThemeProvider` hanya di-mount di subtree route
  `/admin/*`. `data-theme` dan `color-scheme` diterapkan di `<html>`,
  tetapi saat provider unmount (keluar dari admin) keduanya dipulihkan ke
  nilai sebelumnya. Provider tidak pernah menyentuh class `.dark` atau
  key `theme` milik publik, dan tema publik tidak pernah menyentuh token
  admin.
- Skrip kecil inline di `index.html` hanya menerapkan tema tersimpan bila
  `location.pathname` dimulai dengan `/admin`, sebelum paint pertama
  (anti-flash). Di route publik skrip tidak melakukan apa pun.
- Transisi warna halus (`background-color`, `border-color`, `color`,
  ~150-200 ms) hanya pada elemen shell/kartu; tidak ada animasi layout.
  `prefers-reduced-motion` mematikan transisi.
- `ThemeSwitcher` di topbar: pill matahari/bulan (sesuai referensi)
  yang membuka popover menu berisi tiga opsi radio: Terang, Gelap,
  Sistem. Bisa dioperasikan keyboard, dengan state aktif terlihat
  (bukan hanya warna).

## 10. Layout dan komponen

### 10.1 Shell (`AdminLayout`)

- Sidebar fixed 260 px (desktop), token `sidebar`, border kanan tipis.
  Mobile: drawer dengan overlay + tombol hamburger, bisa ditutup
  via Escape/overlay.
- Brand: bulatan brand 40 px berisi daun putih (SVG logo existing),
  "AgroB-CMS" semibold, "Panel Admin" muted, divider.
- Navigasi 10 item berurutan sesuai prompt dengan ikon lucide konsisten
  (Dashboard, Website, Navigasi, Hero, Artikel, Halaman, FAQ, Footer,
  Media, Pengaturan). Item aktif: `bg-brand-soft`, ikon + teks brand,
  `aria-current="page"`. Hover: `surface-muted`.
- Bawah: kartu "Lihat Website" (ikon globe + external-link) menuju `/`
  di tab baru. Ilustrasi daun dekoratif samar (`aria-hidden`).
- Topbar sticky: breadcrumb (ikon home + separator + label section) di
  kiri; kanan: `ThemeSwitcher`, divider, pill email user (ikon mail +
  email sesi + chevron), tombol "Keluar" (ikon logout, memakai
  `authClient.signOut` existing).
- Pill email membuka popover kecil berisi email lengkap dan aksi
  "Keluar" - jadi chevron tidak mati.
- Footer konten: divider, kiri `© 2025 AgroB-CMS. All rights reserved.`,
  kanan `StatusIndicator`: hook `useWebsiteStatus` memanggil
  `GET /api/health` (endpoint publik yang sudah ada) dengan timeout;
  state "Website Online" (dot hijau), "Website Offline" (dot merah), atau
  "Memeriksa..." (netral). Status selalu disertai teks, bukan warna saja.

### 10.2 Dashboard

- Heading: "Dashboard" (h1, ~34 px, tracking-tight) + ikon tangan
  melambai brand (`aria-hidden`), subtitle muted
  "Ringkasan konten dan aktivitas website Anda."
- Statistik (data nyata):
  - Baris 1: Artikel, Halaman, FAQ (grid 3 kolom desktop).
  - Baris 2: Slide Hero Aktif, Subscriber (grid 2 kolom, ~50/50).
  - `StatCard`: icon tile tinted, label, nilai besar, baris pendukung,
    `MiniLineChart` dekoratif di kanan. Tint aksen: Artikel emerald,
    Halaman violet, FAQ orange, Slide Hero blue, Subscriber teal.
  - Teks pendukung hanya ditampilkan bila datanya nyata (Artikel:
    `X terbit · Y draft`). Persentase bulan lalu tidak ditampilkan
    sampai ada data riwayat (tidak mengarang angka). Slot tetap diberi
    tinggi konsisten agar kartu rata.
  - Loading: skeleton berbentuk kartu. Error: alert + tombol coba lagi.
    Empty: catatan yang sudah ada, direstyle.
- Pintasan: header dengan ikon kilat brand + "Pintasan"; tombol
  outlined "Lihat Semua" menuju `/admin/website`. Grid 3x2 kartu tinted
  (emerald, violet, orange, blue, teal, neutral) berisi icon tile, judul,
  deskripsi, panah bulat. Seluruh kartu adalah `Link`; panah
  `aria-hidden`.
- Background dekoratif daun samar di pojok kanan atas area konten,
  sangat rendah opacity, `aria-hidden`, tetap halus di dark mode.
- Responsif: kartu statistik 2 kolom (tablet) lalu 1 kolom (mobile),
  Pintasan 2 lalu 1 kolom; tanpa horizontal scroll.

### 10.3 Komponen reusable

`ThemeProvider`, `ThemeSwitcher`, `AdminSidebar`, `AdminTopbar`,
`AdminBreadcrumb`, `PageHeader` (restyle), `StatCard`, `MiniLineChart`
(SVG sparkline, tanpa library chart), `QuickAccessCard`,
`StatusIndicator`, `UserMenu`. Komponen form/dialog yang sudah ada
(`FormField`, `FormActions`, `ConfirmDialog`, `Toast`, `StatusBadge`,
`ReorderButtons`, `ImageUploadField`, `MarkdownEditor`) dimigrasikan ke
token pada fase berikutnya.

## 11. Menjaga website publik

- Tidak mengubah `Header.tsx`, komponen publik, atau utility glass.
- Tema publik tetap `.dark` + key `theme`; tema admin `data-theme` +
  key `agrob-cms-theme`. `ThemeProvider` admin hanya di-mount di route
  admin.
- Warna publik (`primary`, dst) di `tailwind.config.js` tidak diubah;
  token admin ditambahkan sebagai nama baru.

## 12. Cakupan bertahap (keputusan user: bertahap)

1. **Fase 1 - Fondasi + Dashboard**: token, ThemeProvider, icon library,
   shell (sidebar/topbar/footer), Dashboard setia referensi, komponen
   dashboard, test tema + dashboard, verifikasi visual light/dark pada
   viewport 1680x900 dan responsif. `PageHeader` lama tetap dipakai
   halaman lain; Dashboard memakai heading baru sendiri. Halaman admin
   yang belum dimigrasikan (termasuk login/setup/guard) dibungkus
   "legacy light island" - container yang memaksa `color-scheme: light`
   dan warna light - sehingga dark mode tidak menghasilkan teks terang
   di atas surface terang. Island ini dihapus per halaman di Fase 2.
2. **Fase 2 - Migrasi halaman lain**: semua halaman admin lain (website,
   navigasi, hero, artikel list/editor, halaman list/editor, FAQ, footer,
   media, pengaturan, login, setup) memakai token dan komponen baru;
   hapus kelas warna hardcoded lama dan legacy island.
3. **Fase 3 - Verifikasi menyeluruh**: lint, typecheck, test, build, QA
   browser light/dark/system, refresh persistence, tablet/mobile.

Setiap fase berhenti untuk persetujuan hasil sebelum lanjut.

## 13. Accessibility

- HTML semantik (`nav`, `main`, `header`, `footer`, `aside`).
- Focus ring visible di semua kontrol (token ring).
- `aria-label` untuk tombol ikon; menu tema memakai pola radio/menu
  yang bisa ditutup Escape.
- Kontras teks minimal AA di kedua tema (diuji untuk text muted di
  surface).
- Status tidak hanya lewat warna (teks selalu menyertai dot/ikon).
- Menghormati `prefers-reduced-motion`.

## 14. Testing dan verifikasi

- Unit test: `ThemeProvider` (default system, persist, respons perubahan
  OS, prioritas nilai tersimpan), `ThemeSwitcher` (keyboard), Dashboard
  merender statistik API nyata dan state loading/error.
- Test lama wajib tetap hijau.
- `npm run test`, `npm run lint`, `npm run typecheck`, `npm run build`.
- QA visual dengan browser otomatis: bandingkan screenshot light mode
  dengan referensi di ~1680x900, lalu dark mode, system, dan breakpoint
  tablet/mobile.

## 15. Keputusan builder (saya) yang perlu dicek user

- Ikon per menu dipetakan ke set lucide yang paling dekat dengan
  siluet referensi.
- "Lihat Semua" menuju `/admin/website` (satu-satunya hub konten yang
  ada) sampai ada halaman daftar pintasan.
- Pill email membuka popover berisi email + aksi Keluar; tombol Keluar
  tetap ada terpisah sesuai referensi.
- Teks persentase bulan lalu disembunyikan sampai ada data riwayat;
  detail nyata (terbit/draft) dipakai untuk Artikel.
- Mini chart sepenuhnya dekoratif dengan bentuk tetap per aksen.
- Tema admin di-scope ke route `/admin/*` dan atribut `data-theme`/
  `color-scheme` dipulihkan saat keluar dari admin; skrip anti-flash
  hanya aktif di route admin.
- Fase 1 memakai "legacy light island" untuk halaman yang belum
  dimigrasikan agar dark mode tidak merusak keterbacaan.
- Status "Website Online" memakai `GET /api/health` dengan state
  online/offline/memeriksa, bukan label statis.

## 16. Risiko dan limitasi

- Referensi hanya light mode; dark mode adalah interpretasi dari token
  spesifikasi - perlu review visual user.
- Migrasi fase 2 menyentuh banyak halaman; risiko regresi kecil bila
  test per halaman tetap dijalankan.
- Dua sistem tema (publik `.dark` vs admin `data-theme`) harus dijaga
  agar tidak saling bocor - dicakup test.
