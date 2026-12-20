# AgroB-CMS Admin Dashboard Redesign - Phase 1 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Membangun fondasi design system admin (token, tema Light/Dark/System, ikon, shell sidebar/topbar/footer) dan Dashboard yang setia pada referensi `redesign/AgroB-CMS Admin Dashboard.png`.

**Architecture:** Token warna CSS variable per `[data-theme]` dipetakan ke warna semantik Tailwind; `ThemeProvider` (di subtree `/admin/*`) menerapkan `data-theme` + `color-scheme` ke `<html>` dan memulihkannya saat unmount, sementara tema publik (`.dark` + key `theme`) tidak disentuh. Halaman admin yang belum dimigrasikan dibungkus "legacy light island" sampai Fase 2.

**Tech Stack:** Vite 6, React 18, TypeScript 5.6, Tailwind 3.4, react-router-dom 7, lucide-react (baru), Vitest + Testing Library.

**Spec:** `docs/superpowers/specs/2026-12-20-admin-dashboard-redesign-design.md`

## Global Constraints

- Tailwind 3 tetap; jangan migrasi framework atau styling system.
- Satu-satunya dependency baru: `lucide-react`. Font tetap Inter.
- Tema admin: atribut `data-theme` + localStorage key `agrob-cms-theme`. Dilarang menyentuh class `.dark` atau key `theme` milik website publik.
- Website publik (`src/components/*`, utility glass di `src/index.css`) tidak boleh berubah perilaku/tampilannya.
- Tanpa perubahan backend/API; statistik dari `GET /api/admin/stats`, status situs dari `GET /api/health`.
- Tidak mengarang analytics: tanpa persentase bulan lalu sampai ada data riwayat.
- Semua kontrol yang tampil harus berfungsi (tanpa tombol/tautan mati).
- Bahasa UI Indonesia. Kontras AA, focus ring terlihat, status tidak hanya warna, hormati `prefers-reduced-motion`.
- Viewport acuan desktop 1680x900; harus responsif tanpa horizontal scroll.
- `npm run lint`, `npm run typecheck`, `npm run test`, `npm run build` wajib lolos.
- Jangan commit kecuali user memintanya.

## Review Focus

1. **Kebocoran tema admin ↔ publik** - setelah admin dark, buka website publik: tampilan publik harus tetap mengikuti preferensi publiknya sendiri (`.dark` + key `theme`), dan sebaliknya.
2. **Persistensi tema** - pilihan bertahan setelah refresh dan pindah halaman; mode System ikut perubahan OS saat aplikasi terbuka.
3. **Flash tema salah** - buka `/admin` langsung dengan preferensi dark tersimpan: tidak ada kilatan tema salah sebelum React mount.
4. **Drawer mobile & overflow** - di lebar 390px drawer bisa dibuka/ditutup (overlay, Escape), tidak ada horizontal scroll.
5. **Health check gagal/timeout** - indikator status tidak boleh tertahan "Memeriksa..." selamanya; harus jatuh ke "Website Offline".
6. **Email/label panjang** - email panjang di topbar sempit ter-truncate, bukan merusak layout.

---

### Task 1: Dependency, design token, warna semantik Tailwind

**Files:**
- Modify: `package.json`
- Create: `src/admin/theme/theme.css`
- Modify: `src/index.css:1-4`
- Modify: `tailwind.config.js:5-17`

**Interfaces:**
- Produces: kelas warna semantik Tailwind (`bg-page`, `bg-sidebar`, `bg-surface`, `bg-surface-muted`, `text-ink`, `text-ink-secondary`, `text-ink-muted`, `border-line`, `bg-brand`, `bg-brand-soft`, `bg-brand-wash`, `border-brand-line`, `bg-accent-violet-soft`, `text-accent-violet`, dst.) dan `shadow-card`.

- [ ] **Step 1: Install icon library**

Run: `npm install lucide-react`
Expected: `lucide-react` masuk `dependencies` di `package.json`.

- [ ] **Step 2: Buat `src/admin/theme/theme.css`**

Token persis dari spec (section 8.1), ditambah turunan tint yang saya tetapkan (soft = latar ikon, wash = latar kartu, line = border tint):

```css
[data-theme="light"] {
  color-scheme: light;

  --color-brand: #07966f;
  --color-brand-strong: #07845f;
  --color-brand-soft: #def6ed;
  --color-brand-wash: #f0faf6;
  --color-brand-line: #c8ecdf;

  --color-page: #f4f7fb;
  --color-sidebar: #ffffff;
  --color-surface: #ffffff;
  --color-surface-muted: #f8fafc;

  --color-text: #101b2e;
  --color-text-secondary: #52627d;
  --color-text-muted: #8290a5;

  --color-border: #e5eaf1;
  --color-shadow: 0 5px 18px rgba(22, 39, 66, 0.06);

  --color-success: #0b9b68;
  --color-violet: #7041ed;
  --color-orange: #f28a16;
  --color-blue: #2585ed;
  --color-teal: #079b91;

  --color-violet-soft: #efe9fe;
  --color-violet-wash: #f7f3fe;
  --color-violet-line: #ddd0fc;
  --color-orange-soft: #fef0e0;
  --color-orange-wash: #fef8ef;
  --color-orange-line: #fbe3c4;
  --color-blue-soft: #e6f0fe;
  --color-blue-wash: #f2f7fe;
  --color-blue-line: #cfe1fb;
  --color-teal-soft: #e0f6f4;
  --color-teal-wash: #eefaf8;
  --color-teal-line: #c8ebe6;
  --color-neutral-soft: #eef2f7;
  --color-neutral-wash: #f6f9fc;
  --color-neutral-line: #e3eaf2;
}

[data-theme="dark"] {
  color-scheme: dark;

  --color-brand: #20c997;
  --color-brand-strong: #35d6a5;
  --color-brand-soft: rgba(32, 201, 151, 0.14);
  --color-brand-wash: rgba(32, 201, 151, 0.06);
  --color-brand-line: rgba(32, 201, 151, 0.28);

  --color-page: #11171d;
  --color-sidebar: #151d24;
  --color-surface: #1b252e;
  --color-surface-muted: #202c36;

  --color-text: #edf4f7;
  --color-text-secondary: #b1c0ca;
  --color-text-muted: #82939f;

  --color-border: #2b3944;
  --color-shadow: 0 6px 20px rgba(0, 0, 0, 0.16);

  --color-success: #35d6a5;
  --color-violet: #a78bfa;
  --color-orange: #ffb454;
  --color-blue: #65aaff;
  --color-teal: #43d5c8;

  --color-violet-soft: rgba(167, 139, 250, 0.14);
  --color-violet-wash: rgba(167, 139, 250, 0.06);
  --color-violet-line: rgba(167, 139, 250, 0.28);
  --color-orange-soft: rgba(255, 180, 84, 0.14);
  --color-orange-wash: rgba(255, 180, 84, 0.06);
  --color-orange-line: rgba(255, 180, 84, 0.28);
  --color-blue-soft: rgba(101, 170, 255, 0.14);
  --color-blue-wash: rgba(101, 170, 255, 0.06);
  --color-blue-line: rgba(101, 170, 255, 0.28);
  --color-teal-soft: rgba(67, 213, 200, 0.14);
  --color-teal-wash: rgba(67, 213, 200, 0.06);
  --color-teal-line: rgba(67, 213, 200, 0.28);
  --color-neutral-soft: #232f3a;
  --color-neutral-wash: #1e2933;
  --color-neutral-line: #2f3d49;
}

@media (prefers-reduced-motion: reduce) {
  [data-theme] *,
  [data-theme] *::before,
  [data-theme] *::after {
    transition-duration: 0.01ms !important;
    animation-duration: 0.01ms !important;
    scroll-behavior: auto !important;
  }
}
```

(`[data-theme]` hanya dipasang di admin, jadi aturan reduced-motion ini tidak menyentuh website publik.)

- [ ] **Step 3: Import token di `src/index.css`**

Tambahkan setelah baris `@import` font dan sebelum `@tailwind base;`:

```css
@import "./admin/theme/theme.css";
```

- [ ] **Step 4: Daftarkan warna semantik di `tailwind.config.js`**

Di dalam `theme.extend` (pertahankan `primary`, `primary-dark`, `dark`, `dark-light` milik publik):

```js
colors: {
  primary: "#10B981",
  "primary-dark": "#059669",
  dark: "#0F172A",
  "dark-light": "#334155",
  brand: {
    DEFAULT: "var(--color-brand)",
    strong: "var(--color-brand-strong)",
    soft: "var(--color-brand-soft)",
    wash: "var(--color-brand-wash)",
    line: "var(--color-brand-line)",
  },
  page: "var(--color-page)",
  sidebar: "var(--color-sidebar)",
  surface: {
    DEFAULT: "var(--color-surface)",
    muted: "var(--color-surface-muted)",
  },
  ink: {
    DEFAULT: "var(--color-text)",
    secondary: "var(--color-text-secondary)",
    muted: "var(--color-text-muted)",
  },
  line: "var(--color-border)",
  accent: {
    success: "var(--color-success)",
    violet: {
      DEFAULT: "var(--color-violet)",
      soft: "var(--color-violet-soft)",
      wash: "var(--color-violet-wash)",
      line: "var(--color-violet-line)",
    },
    orange: {
      DEFAULT: "var(--color-orange)",
      soft: "var(--color-orange-soft)",
      wash: "var(--color-orange-wash)",
      line: "var(--color-orange-line)",
    },
    blue: {
      DEFAULT: "var(--color-blue)",
      soft: "var(--color-blue-soft)",
      wash: "var(--color-blue-wash)",
      line: "var(--color-blue-line)",
    },
    teal: {
      DEFAULT: "var(--color-teal)",
      soft: "var(--color-teal-soft)",
      wash: "var(--color-teal-wash)",
      line: "var(--color-teal-line)",
    },
    neutral: {
      soft: "var(--color-neutral-soft)",
      wash: "var(--color-neutral-wash)",
      line: "var(--color-neutral-line)",
    },
  },
},
boxShadow: {
  card: "var(--color-shadow)",
},
```

- [ ] **Step 5: Verifikasi build**

Run: `npm run build`
Expected: sukses tanpa error; tidak ada perubahan tampilan publik.

---

### Task 2: Theme core, `ThemeProvider`, skrip anti-flash

**Files:**
- Create: `src/admin/theme/theme.ts`
- Create: `src/admin/theme/ThemeProvider.tsx`
- Test: `src/admin/theme/ThemeProvider.test.tsx`
- Modify: `src/test/setup.ts`
- Modify: `index.html:9-11`

**Interfaces:**
- Produces:
  - `type ThemePreference = "light" | "dark" | "system"`
  - `type ResolvedTheme = "light" | "dark"`
  - `const THEME_STORAGE_KEY = "agrob-cms-theme"`
  - `resolveTheme(preference: ThemePreference, prefersDark: boolean): ResolvedTheme`
  - `ThemeProvider({ children }: { children: ReactNode })`
  - `useTheme(): { preference: ThemePreference; resolved: ResolvedTheme; setPreference(next: ThemePreference): void }`

- [ ] **Step 1: Tulis test yang gagal**

Tambahkan dulu stub `matchMedia` default (jsdom tidak menyediakannya) ke `src/test/setup.ts`:

```ts
if (typeof window !== "undefined" && !window.matchMedia) {
  window.matchMedia = ((query: string) => ({
    matches: false,
    media: query,
    onchange: null,
    addEventListener: () => {},
    removeEventListener: () => {},
    addListener: () => {},
    removeListener: () => {},
    dispatchEvent: () => false,
  })) as unknown as typeof window.matchMedia;
}
```

`src/admin/theme/ThemeProvider.test.tsx`:

```tsx
import { describe, expect, it, vi, beforeEach } from "vitest";
import type { ReactNode } from "react";
import { act, render, renderHook, screen } from "@testing-library/react";
import { ThemeProvider, useTheme } from "./ThemeProvider";
import { THEME_STORAGE_KEY } from "./theme";

function installMatchMedia(prefersDark: boolean) {
  const listeners = new Set<(event: MediaQueryListEvent) => void>();
  const mql = {
    matches: prefersDark,
    media: "(prefers-color-scheme: dark)",
    addEventListener: (_: string, cb: (event: MediaQueryListEvent) => void) =>
      listeners.add(cb),
    removeEventListener: (_: string, cb: (event: MediaQueryListEvent) => void) =>
      listeners.delete(cb),
  };
  window.matchMedia = vi.fn().mockReturnValue(mql);
  return {
    change(next: boolean) {
      mql.matches = next;
      listeners.forEach((cb) => cb({ matches: next } as MediaQueryListEvent));
    },
  };
}

function wrapper({ children }: { children: ReactNode }) {
  return <ThemeProvider>{children}</ThemeProvider>;
}

beforeEach(() => {
  localStorage.clear();
  document.documentElement.removeAttribute("data-theme");
  document.documentElement.style.colorScheme = "";
  document.documentElement.classList.remove("dark");
});

describe("ThemeProvider", () => {
  it("defaults to System and follows the OS preference", () => {
    installMatchMedia(true);
    renderHook(() => useTheme(), { wrapper });
    expect(document.documentElement.dataset.theme).toBe("dark");
  });

  it("prefers the stored preference over the OS", () => {
    installMatchMedia(true);
    localStorage.setItem(THEME_STORAGE_KEY, "light");
    renderHook(() => useTheme(), { wrapper });
    expect(document.documentElement.dataset.theme).toBe("light");
  });

  it("follows OS changes while in System mode", () => {
    const media = installMatchMedia(false);
    renderHook(() => useTheme(), { wrapper });
    expect(document.documentElement.dataset.theme).toBe("light");
    act(() => media.change(true));
    expect(document.documentElement.dataset.theme).toBe("dark");
  });

  it("ignores OS changes with an explicit preference", () => {
    const media = installMatchMedia(false);
    localStorage.setItem(THEME_STORAGE_KEY, "light");
    renderHook(() => useTheme(), { wrapper });
    act(() => media.change(true));
    expect(document.documentElement.dataset.theme).toBe("light");
  });

  it("persists the chosen preference", () => {
    installMatchMedia(false);
    const { result } = renderHook(() => useTheme(), { wrapper });
    act(() => result.current.setPreference("dark"));
    expect(localStorage.getItem(THEME_STORAGE_KEY)).toBe("dark");
    expect(document.documentElement.dataset.theme).toBe("dark");
  });

  it("never touches the public theme key or the .dark class", () => {
    installMatchMedia(false);
    localStorage.setItem("theme", "dark");
    renderHook(() => useTheme(), { wrapper });
    expect(localStorage.getItem("theme")).toBe("dark");
    expect(document.documentElement.classList.contains("dark")).toBe(false);
  });

  it("removes the admin attributes when unmounted", () => {
    installMatchMedia(false);
    const { unmount } = renderHook(() => useTheme(), { wrapper });
    expect(document.documentElement.dataset.theme).toBe("light");
    unmount();
    expect(document.documentElement.dataset.theme).toBeUndefined();
    expect(document.documentElement.style.colorScheme).toBe("");
  });

  it("renders children", () => {
    installMatchMedia(false);
    render(
      <ThemeProvider>
        <p>isi</p>
      </ThemeProvider>,
    );
    expect(screen.getByText("isi")).toBeInTheDocument();
  });
});
```

- [ ] **Step 2: Jalankan test untuk memastikan gagal**

Run: `npx vitest run src/admin/theme/ThemeProvider.test.tsx`
Expected: FAIL karena modul `./ThemeProvider` belum ada.

- [ ] **Step 3: Implementasi `theme.ts`**

```ts
export type ThemePreference = "light" | "dark" | "system";
export type ResolvedTheme = "light" | "dark";

export const THEME_STORAGE_KEY = "agrob-cms-theme";

export function resolveTheme(
  preference: ThemePreference,
  prefersDark: boolean,
): ResolvedTheme {
  if (preference === "system") return prefersDark ? "dark" : "light";
  return preference;
}

export function readStoredPreference(): ThemePreference {
  try {
    const stored = localStorage.getItem(THEME_STORAGE_KEY);
    if (stored === "light" || stored === "dark" || stored === "system") {
      return stored;
    }
  } catch {
    // localStorage tidak tersedia
  }
  return "system";
}
```

- [ ] **Step 4: Implementasi `ThemeProvider.tsx`**

Keputusan yang sudah ditetapkan:
- `preference` disimpan di state (inisialisasi dari `readStoredPreference()`), `resolved` dihitung dari `matchMedia`.
- Effect menerapkan `document.documentElement.dataset.theme = resolved` dan `style.colorScheme = resolved`; cleanup menghapus `data-theme` dan mengosongkan `color-scheme` (publik tidak pernah memakai atribut ini).
- Listener `matchMedia("(prefers-color-scheme: dark)")` hanya aktif saat `preference === "system"`.
- `setPreference` menulis ke localStorage (dibungkus try/catch) lalu set state.
- `useTheme` melempar error bila dipakai di luar provider.

- [ ] **Step 5: Jalankan test untuk memastikan lolos**

Run: `npx vitest run src/admin/theme/ThemeProvider.test.tsx`
Expected: PASS (9 test).

- [ ] **Step 6: Skrip anti-flash di `index.html`**

Tambahkan di `<head>` sebelum tag lain yang memblokir render:

```html
<script>
  (function () {
    if (!location.pathname.startsWith("/admin")) return;
    try {
      var pref = localStorage.getItem("agrob-cms-theme") || "system";
      var dark =
        pref === "dark" ||
        (pref === "system" &&
          window.matchMedia("(prefers-color-scheme: dark)").matches);
      var root = document.documentElement;
      root.dataset.theme = dark ? "dark" : "light";
      root.style.colorScheme = dark ? "dark" : "light";
    } catch (e) {}
  })();
</script>
```

Verifikasi manual nanti di Task 9 (reload `/admin` dengan preferensi dark).

---

### Task 3: `ThemeSwitcher`

**Files:**
- Create: `src/admin/components/ThemeSwitcher.tsx`
- Test: `src/admin/components/ThemeSwitcher.test.tsx`

**Interfaces:**
- Consumes: `useTheme()` dari Task 2.
- Produces: `ThemeSwitcher(): JSX.Element` - pill matahari/bulan yang membuka popover menu tiga opsi.

- [ ] **Step 1: Tulis test yang gagal**

`src/admin/components/ThemeSwitcher.test.tsx` (memakai helper `installMatchMedia` yang sama seperti Task 2 - salin helper ke file test ini):

```tsx
import { describe, expect, it, vi, beforeEach } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import ThemeSwitcher from "./ThemeSwitcher";
import { ThemeProvider } from "../theme/ThemeProvider";

function renderSwitcher() {
  return render(
    <ThemeProvider>
      <ThemeSwitcher />
    </ThemeProvider>,
  );
}

beforeEach(() => {
  localStorage.clear();
  installMatchMedia(false);
});

describe("ThemeSwitcher", () => {
  it("opens a menu with the three theme options", () => {
    renderSwitcher();
    fireEvent.click(screen.getByRole("button", { name: /pilih tema/i }));
    expect(screen.getByRole("menuitemradio", { name: /terang/i })).toBeInTheDocument();
    expect(screen.getByRole("menuitemradio", { name: /gelap/i })).toBeInTheDocument();
    expect(screen.getByRole("menuitemradio", { name: /sistem/i })).toHaveAttribute(
      "aria-checked",
      "true",
    );
  });

  it("selects a theme, persists it, and closes the menu", () => {
    renderSwitcher();
    fireEvent.click(screen.getByRole("button", { name: /pilih tema/i }));
    fireEvent.click(screen.getByRole("menuitemradio", { name: /gelap/i }));
    expect(localStorage.getItem("agrob-cms-theme")).toBe("dark");
    expect(document.documentElement.dataset.theme).toBe("dark");
    expect(screen.queryByRole("menu")).not.toBeInTheDocument();
  });

  it("closes on Escape and returns focus to the trigger", () => {
    renderSwitcher();
    const trigger = screen.getByRole("button", { name: /pilih tema/i });
    fireEvent.click(trigger);
    fireEvent.keyDown(document, { key: "Escape" });
    expect(screen.queryByRole("menu")).not.toBeInTheDocument();
    expect(trigger).toHaveFocus();
  });
});
```

- [ ] **Step 2: Jalankan test untuk memastikan gagal**

Run: `npx vitest run src/admin/components/ThemeSwitcher.test.tsx`
Expected: FAIL karena komponen belum ada.

- [ ] **Step 3: Implementasi `ThemeSwitcher.tsx`**

Keputusan yang sudah ditetapkan:
- Trigger: `button` berbentuk pill (`rounded-full border border-line bg-surface p-1`), `aria-label="Pilih tema"`, `aria-haspopup="menu"`, `aria-expanded`; isi: ikon `Sun` dan `Moon` (lucide), dengan ikon tema ter-resolve diberi latar lingkaran (`bg-ink text-surface` saat dark, `bg-surface-muted` saat light).
- Popover: `role="menu"` posisi `absolute right-0 mt-2 w-40`, tiga `button role="menuitemradio" aria-checked`, label "Terang" (`Sun`), "Gelap" (`Moon`), "Sistem" (`Monitor`).
- Tutup saat klik di luar (listener `pointerdown` di document) dan saat `Escape` (fokus kembali ke trigger).
- State menu lokal `useState`; tidak ada dependency baru selain lucide-react.

- [ ] **Step 4: Jalankan test untuk memastikan lolos**

Run: `npx vitest run src/admin/components/ThemeSwitcher.test.tsx`
Expected: PASS.

---

### Task 4: Konfigurasi menu dan `AdminSidebar`

**Files:**
- Create: `src/admin/layout/nav-items.ts`
- Create: `src/admin/layout/AdminSidebar.tsx`
- Test: `src/admin/layout/AdminSidebar.test.tsx`

**Interfaces:**
- Produces:
  - `ADMIN_MENU: { to: string; label: string; icon: LucideIcon }[]` (10 item, urutan persis spec).
  - `findSection(pathname: string): { to: string; label: string }` - item terpanjang yang cocok, fallback Dashboard.
  - `AdminSidebar({ isOpen, onClose }: { isOpen: boolean; onClose(): void })`.

- [ ] **Step 1: Tulis test yang gagal**

```tsx
import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, within } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import AdminSidebar from "./AdminSidebar";

function renderSidebar(path = "/admin", isOpen = false) {
  const onClose = vi.fn();
  render(
    <MemoryRouter initialEntries={[path]}>
      <AdminSidebar isOpen={isOpen} onClose={onClose} />
    </MemoryRouter>,
  );
  return { onClose };
}

describe("AdminSidebar", () => {
  it("renders the ten menu items in the specified order", () => {
    renderSidebar();
    const nav = screen.getByRole("navigation", { name: /menu admin/i });
    expect(within(nav).getAllByRole("link").map((l) => l.textContent)).toEqual([
      "Dashboard", "Website", "Navigasi", "Hero", "Artikel",
      "Halaman", "FAQ", "Footer", "Media", "Pengaturan",
    ]);
  });

  it("marks the current section as active", () => {
    renderSidebar("/admin/articles/123");
    const nav = screen.getByRole("navigation", { name: /menu admin/i });
    expect(within(nav).getByRole("link", { name: "Artikel" })).toHaveAttribute(
      "aria-current",
      "page",
    );
    expect(within(nav).getByRole("link", { name: "Dashboard" })).not.toHaveAttribute(
      "aria-current",
    );
  });

  it("links to the public website in a new tab", () => {
    renderSidebar();
    const link = screen.getByRole("link", { name: /lihat website/i });
    expect(link).toHaveAttribute("href", "/");
    expect(link).toHaveAttribute("target", "_blank");
  });

  it("closes the drawer on overlay click and Escape", () => {
    const { onClose } = renderSidebar("/admin", true);
    fireEvent.click(screen.getByRole("button", { name: /tutup menu/i }));
    fireEvent.keyDown(document, { key: "Escape" });
    expect(onClose).toHaveBeenCalledTimes(2);
  });
});
```

- [ ] **Step 2: Jalankan test untuk memastikan gagal**

Run: `npx vitest run src/admin/layout/AdminSidebar.test.tsx`
Expected: FAIL karena modul belum ada.

- [ ] **Step 3: Implementasi `nav-items.ts`**

Pemetaan ikon (keputusan saya, lucide): Dashboard `House`, Website `Layers`, Navigasi `List`, Hero `SquareUser`, Artikel `Newspaper`, Halaman `FileText`, FAQ `CircleHelp`, Footer `PanelBottom`, Media `Image`, Pengaturan `Settings`.

- [ ] **Step 4: Implementasi `AdminSidebar.tsx`**

Keputusan yang sudah ditetapkan:
- `aside` fixed `w-[260px]`, `bg-sidebar border-r border-line`, `aria-label="Menu admin"`, `z-40`.
- Mobile: `-translate-x-full` saat tertutup, `translate-x-0` saat terbuka, `lg:translate-x-0`; overlay `fixed inset-0 z-30 bg-black/40 lg:hidden` berupa `button aria-label="Tutup menu"` yang tampil hanya saat `isOpen`.
- Brand: lingkaran `h-10 w-10 rounded-full bg-brand text-white` berisi ikon `Leaf`; teks "AgroB-CMS" (`font-semibold text-ink`) dan "Panel Admin" (`text-xs text-ink-muted`); lalu `border-b border-line`.
- Item nav: `NavLink` dengan ikon `h-[18px] w-[18px]`, `rounded-xl px-3 py-2.5 text-sm font-medium`; aktif `bg-brand-soft text-brand` + `aria-current` (NavLink menambahkan otomatis), nonaktif `text-ink-secondary hover:bg-surface-muted hover:text-ink`.
- Bawah: kartu `rounded-2xl border border-line bg-surface-muted p-3` berisi `<a href="/" target="_blank" rel="noopener noreferrer">` dengan `Globe`, teks "Lihat Website", `ExternalLink` kecil (`aria-hidden`).
- Dekorasi daun: dua ikon `Leaf` besar berotasi, `text-brand opacity-[0.07]`, `aria-hidden`, absolute di kiri bawah sidebar.
- Listener `Escape` di document (aktif hanya saat `isOpen`) memanggil `onClose`.

- [ ] **Step 5: Jalankan test untuk memastikan lolos**

Run: `npx vitest run src/admin/layout/AdminSidebar.test.tsx`
Expected: PASS.

---

### Task 5: `AdminTopbar` dengan user menu, dan `useWebsiteStatus` + `AdminFooter`

**Files:**
- Create: `src/admin/layout/AdminTopbar.tsx`
- Create: `src/admin/layout/AdminFooter.tsx`
- Create: `src/admin/hooks/useWebsiteStatus.ts`
- Test: `src/admin/layout/AdminTopbar.test.tsx`
- Test: `src/admin/hooks/useWebsiteStatus.test.tsx`

**Interfaces:**
- Produces:
  - `AdminTopbar({ email, onSignOut, onOpenSidebar }: { email: string; onSignOut(): void; onOpenSidebar(): void })`
  - `useWebsiteStatus(): "checking" | "online" | "offline"`
  - `AdminFooter(): JSX.Element`
- Consumes: `ThemeSwitcher` (Task 3), `findSection` (Task 4), `API_BASE` dari `src/lib/api.ts`.

- [ ] **Step 1: Tulis test yang gagal**

`src/admin/hooks/useWebsiteStatus.test.tsx`:

```tsx
import { afterEach, describe, expect, it, vi } from "vitest";
import { renderHook, waitFor } from "@testing-library/react";
import { useWebsiteStatus } from "./useWebsiteStatus";

afterEach(() => vi.unstubAllGlobals());

describe("useWebsiteStatus", () => {
  it("reports online when the health endpoint responds", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue({ ok: true }));
    const { result } = renderHook(() => useWebsiteStatus());
    expect(result.current).toBe("checking");
    await waitFor(() => expect(result.current).toBe("online"));
  });

  it("reports offline when the health check fails", async () => {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("down")));
    const { result } = renderHook(() => useWebsiteStatus());
    await waitFor(() => expect(result.current).toBe("offline"));
  });
});
```

`src/admin/layout/AdminTopbar.test.tsx`:

```tsx
import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import AdminTopbar from "./AdminTopbar";
import { ThemeProvider } from "../theme/ThemeProvider";

function renderTopbar(path = "/admin/articles") {
  const onSignOut = vi.fn();
  const onOpenSidebar = vi.fn();
  render(
    <MemoryRouter initialEntries={[path]}>
      <ThemeProvider>
        <AdminTopbar
          email="yandiaawe@gmail.com"
          onSignOut={onSignOut}
          onOpenSidebar={onOpenSidebar}
        />
      </ThemeProvider>
    </MemoryRouter>,
  );
  return { onSignOut, onOpenSidebar };
}

describe("AdminTopbar", () => {
  it("shows the breadcrumb for the current section", () => {
    renderTopbar("/admin/articles");
    expect(screen.getByText("Artikel")).toBeInTheDocument();
  });

  it("opens the user menu and signs out from it", () => {
    const { onSignOut } = renderTopbar();
    fireEvent.click(screen.getByRole("button", { name: /menu pengguna/i }));
    expect(screen.getAllByText("yandiaawe@gmail.com").length).toBeGreaterThan(0);
    fireEvent.click(screen.getByRole("menuitem", { name: /keluar/i }));
    expect(onSignOut).toHaveBeenCalled();
  });

  it("calls the sidebar opener from the hamburger", () => {
    const { onOpenSidebar } = renderTopbar();
    fireEvent.click(screen.getByRole("button", { name: /buka menu/i }));
    expect(onOpenSidebar).toHaveBeenCalled();
  });

  it("signs out from the Keluar button", () => {
    const { onSignOut } = renderTopbar();
    fireEvent.click(screen.getByRole("button", { name: /^keluar$/i }));
    expect(onSignOut).toHaveBeenCalled();
  });
});
```

- [ ] **Step 2: Jalankan test untuk memastikan gagal**

Run: `npx vitest run src/admin/hooks/useWebsiteStatus.test.tsx src/admin/layout/AdminTopbar.test.tsx`
Expected: FAIL karena modul belum ada.

- [ ] **Step 3: Implementasi `useWebsiteStatus.ts`**

Keputusan yang sudah ditetapkan:
- State awal `"checking"`; effect memanggil `fetch(`${API_BASE}/api/health`)` dengan `AbortController` dan timeout 5 detik (`setTimeout` + `abort`).
- `response.ok` → `"online"`; error/abort → `"offline"`. Cleanup: clear timeout + abort.

- [ ] **Step 4: Implementasi `AdminTopbar.tsx`**

Keputusan yang sudah ditetapkan:
- `header` sticky `top-0 z-20`, `bg-page/90 backdrop-blur`, `px-4 sm:px-6 lg:px-8`, tinggi `h-16`, flex.
- Kiri: tombol hamburger `lg:hidden` (`Menu` icon, `aria-label="Buka menu"`), lalu breadcrumb `<nav aria-label="Breadcrumb">` dengan ikon `House` kecil, `/`, dan label section dari `findSection(useLocation().pathname)`.
- Kanan: `ThemeSwitcher`, divider vertikal `border-l border-line h-6`, user menu (button pill `aria-label="Menu pengguna"`, `Mail` + email `truncate max-w-[160px] sm:max-w-[220px]` + `ChevronDown`) yang membuka popover `role="menu"` berisi email lengkap dan `button role="menuitem"` "Keluar", lalu tombol `Keluar` outlined with `LogOut` icon.
- Popover user menu ditutup oleh Escape/klik luar, sama seperti ThemeSwitcher.

- [ ] **Step 5: Implementasi `AdminFooter.tsx`**

- `footer` `mt-auto border-t border-line px-4 sm:px-6 lg:px-8 py-4`, teks `text-xs text-ink-muted`.
- Kiri: `© 2025 AgroB-CMS. All rights reserved.`
- Kanan: status dari `useWebsiteStatus()`: `online` → dot `bg-accent-success` + "Website Online"; `offline` → dot `bg-red-500` + "Website Offline"; `checking` → dot `bg-ink-muted` + "Memeriksa...".

- [ ] **Step 6: Jalankan test untuk memastikan lolos**

Run: `npx vitest run src/admin/hooks/useWebsiteStatus.test.tsx src/admin/layout/AdminTopbar.test.tsx`
Expected: PASS.

---

### Task 6: Komposisi `AdminLayout`, `LegacyLightIsland`, wiring route

**Files:**
- Modify: `src/admin/AdminLayout.tsx` (tulis ulang)
- Create: `src/admin/layout/LegacyLightIsland.tsx`
- Modify: `src/App.tsx:190-202`
- Test: `src/admin/AdminLayout.test.tsx`

**Interfaces:**
- Produces: `LegacyLightIsland({ children }: { children: ReactNode })` - `div data-testid="legacy-light-island"` dengan `bg-slate-100 text-slate-900 [color-scheme:light] rounded-2xl p-4 sm:p-6`.
- Consumes: `AdminSidebar`, `AdminTopbar`, `AdminFooter`, `authClient`.

- [ ] **Step 1: Tulis test yang gagal**

```tsx
import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import AdminLayout from "./AdminLayout";

const { useSessionMock, signOutMock } = vi.hoisted(() => ({
  useSessionMock: vi.fn(),
  signOutMock: vi.fn(),
}));

vi.mock("../lib/auth-client", () => ({
  authClient: {
    useSession: useSessionMock,
    signOut: signOutMock,
  },
}));

function renderLayout(path: string) {
  render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route path="/admin" element={<AdminLayout />}>
          <Route index element={<p>isi dashboard</p>} />
          <Route path="articles" element={<p>isi artikel</p>} />
        </Route>
      </Routes>
    </MemoryRouter>,
  );
}

describe("AdminLayout", () => {
  beforeEach(() => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue({ ok: true }));
  });

  it("renders the shell with the session email", () => {
    useSessionMock.mockReturnValue({ data: { user: { email: "a@b.c" } } });
    renderLayout("/admin");
    expect(screen.getByRole("navigation", { name: /menu admin/i })).toBeInTheDocument();
    expect(screen.getAllByText("a@b.c").length).toBeGreaterThan(0);
    expect(screen.getByText(/all rights reserved/i)).toBeInTheDocument();
  });

  it("does not wrap the dashboard in the legacy island", () => {
    useSessionMock.mockReturnValue({ data: null });
    renderLayout("/admin");
    expect(screen.queryByTestId("legacy-light-island")).not.toBeInTheDocument();
  });

  it("wraps not-yet-migrated pages in the legacy light island", () => {
    useSessionMock.mockReturnValue({ data: null });
    renderLayout("/admin/articles");
    expect(screen.getByTestId("legacy-light-island")).toBeInTheDocument();
  });
});
```

- [ ] **Step 2: Jalankan test untuk memastikan gagal**

Run: `npx vitest run src/admin/AdminLayout.test.tsx`
Expected: FAIL (layout lama tidak punya island/shell baru).

- [ ] **Step 3: Implementasi `LegacyLightIsland.tsx`**

Sesuai interface di atas; komentar singkat bahwa ini sementara sampai Fase 2.

- [ ] **Step 4: Tulis ulang `AdminLayout.tsx`**

- State `isSidebarOpen`; tutup drawer saat pathname berubah (`useEffect`).
- `handleSignOut`: `await authClient.signOut()` lalu `navigate("/admin/login", { replace: true })` (perilaku existing).
- Struktur: `div.min-h-screen.bg-page.text-ink` → `AdminSidebar` → `div.flex.min-h-screen.flex-col.lg:pl-[260px]` → `AdminTopbar` → `main.flex-1.px-4.sm:px-6.lg:px-8.py-6`:
  - `isDashboard = location.pathname === "/admin"` → `<Outlet />` langsung;
  - selain itu `<LegacyLightIsland><Outlet /></LegacyLightIsland>`.
- → `AdminFooter`.
- Dekorasi daun samar di pojok kanan atas area konten (absolute, `aria-hidden`).

- [ ] **Step 5: Wire `ThemeProvider` di `AdminRoutes`**

Di `src/App.tsx`, bungkus isi `AdminRoutes` dengan `<ThemeProvider>` (dari `./admin/theme/ThemeProvider`) di luar `ToastProvider`. Bungkus route `login` dan `setup` dengan `<LegacyLightIsland>` agar tetap tampil light di Fase 1.

- [ ] **Step 6: Jalankan test untuk memastikan lolos**

Run: `npx vitest run src/admin/AdminLayout.test.tsx`
Expected: PASS.

---

### Task 7: Komponen dashboard (`MiniLineChart`, `StatCard`, `QuickAccessCard`, peta tone)

**Files:**
- Create: `src/admin/components/tones.ts`
- Create: `src/admin/components/MiniLineChart.tsx`
- Create: `src/admin/components/StatCard.tsx`
- Create: `src/admin/components/QuickAccessCard.tsx`
- Test: `src/admin/components/StatCard.test.tsx`
- Test: `src/admin/components/QuickAccessCard.test.tsx`

**Interfaces:**
- Produces:
  - `type Tone = "brand" | "violet" | "orange" | "blue" | "teal" | "neutral"`
  - `TONE_ICON_TILE: Record<Tone, string>`, `TONE_CARD: Record<Tone, string>`, `TONE_CHART: Record<Tone, string>`
  - `MiniLineChart({ variant, tone }: { variant: "up" | "wave" | "flat"; tone: Tone })`
  - `StatCard({ label, value, detail?, icon: LucideIcon, tone, chart }: { label: string; value: number | string; detail?: string; icon: LucideIcon; tone: Tone; chart: "up" | "wave" | "flat" })`
  - `QuickAccessCard({ to, title, description, icon: LucideIcon, tone }: { to: string; title: string; description: string; icon: LucideIcon; tone: Tone })`

- [ ] **Step 1: Tulis test yang gagal**

`StatCard.test.tsx`:

```tsx
import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import { FileText } from "lucide-react";
import StatCard from "./StatCard";

describe("StatCard", () => {
  it("renders label, value, and detail", () => {
    render(<StatCard label="Artikel" value={6} detail="4 terbit · 2 draft" icon={FileText} tone="brand" chart="up" />);
    expect(screen.getByText("Artikel")).toBeInTheDocument();
    expect(screen.getByText("6")).toBeInTheDocument();
    expect(screen.getByText("4 terbit · 2 draft")).toBeInTheDocument();
  });

  it("omits the detail line when there is no real data for it", () => {
    render(<StatCard label="FAQ" value={5} icon={FileText} tone="orange" chart="wave" />);
    expect(screen.queryByText(/bulan lalu/)).not.toBeInTheDocument();
  });
});
```

`QuickAccessCard.test.tsx`:

```tsx
import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { SquarePen } from "lucide-react";
import QuickAccessCard from "./QuickAccessCard";

describe("QuickAccessCard", () => {
  it("links to the target section with title and description", () => {
    render(
      <MemoryRouter>
        <QuickAccessCard to="/admin/articles" title="Kelola Artikel" description="Tulis, edit, dan atur status artikel blog." icon={SquarePen} tone="brand" />
      </MemoryRouter>,
    );
    const link = screen.getByRole("link", { name: /kelola artikel/i });
    expect(link).toHaveAttribute("href", "/admin/articles");
    expect(screen.getByText("Tulis, edit, dan atur status artikel blog.")).toBeInTheDocument();
  });
});
```

- [ ] **Step 2: Jalankan test untuk memastikan gagal**

Run: `npx vitest run src/admin/components/StatCard.test.tsx src/admin/components/QuickAccessCard.test.tsx`
Expected: FAIL karena komponen belum ada.

- [ ] **Step 3: Implementasi `tones.ts`**

```ts
export type Tone = "brand" | "violet" | "orange" | "blue" | "teal" | "neutral";

export const TONE_ICON_TILE: Record<Tone, string> = {
  brand: "bg-brand-soft text-brand",
  violet: "bg-accent-violet-soft text-accent-violet",
  orange: "bg-accent-orange-soft text-accent-orange",
  blue: "bg-accent-blue-soft text-accent-blue",
  teal: "bg-accent-teal-soft text-accent-teal",
  neutral: "bg-accent-neutral-soft text-ink-secondary",
};

export const TONE_CARD: Record<Tone, string> = {
  brand: "border-brand-line bg-brand-wash",
  violet: "border-accent-violet-line bg-accent-violet-wash",
  orange: "border-accent-orange-line bg-accent-orange-wash",
  blue: "border-accent-blue-line bg-accent-blue-wash",
  teal: "border-accent-teal-line bg-accent-teal-wash",
  neutral: "border-accent-neutral-line bg-accent-neutral-wash",
};

export const TONE_CHART: Record<Tone, string> = {
  brand: "text-brand",
  violet: "text-accent-violet",
  orange: "text-accent-orange",
  blue: "text-accent-blue",
  teal: "text-accent-teal",
  neutral: "text-ink-muted",
};
```

- [ ] **Step 4: Implementasi `MiniLineChart.tsx`**

- SVG `viewBox="0 0 120 48"`, `className="h-12 w-28"`, `aria-hidden="true"`, warna via `TONE_CHART[tone]` + `currentColor`.
- Titik polyline (tetap):
  - `up`: `0,38 12,34 24,36 36,28 48,30 60,22 72,24 84,14 96,16 108,8 120,10`
  - `wave`: `0,30 12,22 24,32 36,18 48,28 60,20 72,30 84,16 96,24 108,14 120,18`
  - `flat`: `0,26 12,24 24,28 36,25 48,27 60,24 72,26 84,25 96,27 108,24 120,26`
- Stroke `strokeWidth="1.5"` `strokeLinecap="round"` `fill="none"`.
- Area di bawah garis: polygon dengan titik yang sama ditutup ke `120,48 0,48`, `fill="currentColor"` `opacity="0.10"`.

- [ ] **Step 5: Implementasi `StatCard.tsx`**

- `div rounded-2xl border border-line bg-surface p-5 shadow-card` dengan `flex items-center gap-4`.
- Icon tile `flex h-12 w-12 items-center justify-center rounded-xl` + `TONE_ICON_TILE[tone]`, ikon `h-6 w-6`.
- Tengah: label `text-[13px] font-medium text-ink-secondary`, nilai `text-2xl font-semibold text-ink`, detail opsional `mt-0.5 text-xs text-ink-muted` (dengan tinggi minimum tetap walau detail kosong).
- Kanan: `MiniLineChart` (`hidden sm:block`, `ml-auto`).

- [ ] **Step 6: Implementasi `QuickAccessCard.tsx`**

- `Link` dengan `group flex items-center gap-3 rounded-2xl border p-4 transition-colors` + `TONE_CARD[tone]`.
- Icon tile `h-10 w-10 rounded-xl` + `TONE_ICON_TILE[tone]`, judul `text-sm font-semibold text-ink`, deskripsi `mt-0.5 text-xs text-ink-muted`.
- Kanan: span `ml-auto flex h-8 w-8 items-center justify-center rounded-full border border-line bg-surface text-ink-secondary` berisi ikon `ArrowRight` `h-4 w-4`, `aria-hidden="true"`.

- [ ] **Step 7: Jalankan test untuk memastikan lolos**

Run: `npx vitest run src/admin/components/StatCard.test.tsx src/admin/components/QuickAccessCard.test.tsx`
Expected: PASS.

---

### Task 8: Rebuild `DashboardPage`

**Files:**
- Modify: `src/admin/pages/DashboardPage.tsx` (tulis ulang)
- Modify: `src/admin/pages/DashboardPage.test.tsx`

**Interfaces:**
- Consumes: `StatCard`, `QuickAccessCard`, `adminFetch`, `GET /api/admin/stats`.

- [ ] **Step 1: Perbarui test (gagal dulu)**

Pertahankan 3 test existing (render angka API, error + retry, link modul). Tambahkan:

```tsx
it("shows no fabricated month-over-month percentages", async () => {
  adminFetchMock.mockResolvedValue(STATS);
  renderPage();
  await screen.findByText("Artikel");
  expect(screen.queryByText(/dari bulan lalu/)).not.toBeInTheDocument();
});

it("links Lihat Semua to the website hub", async () => {
  adminFetchMock.mockResolvedValue(STATS);
  renderPage();
  expect(await screen.findByRole("link", { name: /lihat semua/i })).toHaveAttribute(
    "href",
    "/admin/website",
  );
});

it("shows the page heading and subtitle", () => {
  adminFetchMock.mockResolvedValue(STATS);
  renderPage();
  expect(screen.getByRole("heading", { level: 1, name: /dashboard/i })).toBeInTheDocument();
  expect(screen.getByText(/ringkasan konten dan aktivitas website anda/i)).toBeInTheDocument();
});
```

- [ ] **Step 2: Jalankan test untuk memastikan gagal**

Run: `npx vitest run src/admin/pages/DashboardPage.test.tsx`
Expected: FAIL pada test baru.

- [ ] **Step 3: Implementasi ulang `DashboardPage.tsx`**

Keputusan yang sudah ditetapkan:
- Heading custom (bukan `PageHeader` lama): `h1` `text-3xl font-semibold tracking-tight text-ink` "Dashboard" + ikon `Hand` `text-brand` (rotasi ringan, `aria-hidden`); subtitle `mt-2 text-sm text-ink-secondary`.
- Kartu statistik: baris 1 `grid gap-5 sm:grid-cols-2 xl:grid-cols-3`; baris 2 `grid gap-5 sm:grid-cols-2` dengan dua kartu.
- Mapping: Artikel (`FileText`, brand, chart up, value `articlesTotal`, detail `${articlesPublished} terbit · ${articlesDraft} draft`), Halaman (`LayoutGrid`, violet, wave, `pagesTotal`), FAQ (`MessageCircleQuestion`, orange, wave, `faqsTotal`), Slide Hero Aktif (`GalleryHorizontal`, blue, wave, `heroSlidesActive`), Subscriber (`UserRound`, teal, flat, `subscribersTotal`).
- Loading: 5 skeleton kartu (`animate-pulse rounded-2xl border border-line bg-surface`). Error: alert `border-red-200 bg-red-50` (light) / kelas semantik untuk dark + tombol "Coba lagi" seperti sekarang. Empty: catatan existing direstyle.
- Pintasan: header flex dengan ikon `Zap` `text-brand` + `h2 text-lg font-semibold text-ink` "Pintasan"; kanan `Link` outlined pill "Lihat Semua" + `ChevronRight` (aria-hidden) ke `/admin/website`.
- Grid Pintasan `grid gap-4 md:grid-cols-2 xl:grid-cols-3`: enam `QuickAccessCard` dengan tone berturut-turut brand, violet, orange, blue, teal, neutral (Artikel, Halaman, FAQ, Media, Website, SEO).

- [ ] **Step 4: Jalankan test untuk memastikan lolos**

Run: `npx vitest run src/admin/pages/DashboardPage.test.tsx`
Expected: PASS.

---

### Task 9: QA visual dan responsif

**Files:**
- Modify bila ditemukan selisih: komponen Task 3-8 + `tailwind.config.js`

- [ ] **Step 1: Jalankan dev server**

Run: `npm run dev`
Expected: `http://localhost:5173` siap. Login admin lewat `/admin/login` (kredensial dari seed/env lokal) bila API aktif.

- [ ] **Step 2: Bandingkan Light Mode dengan referensi**

Buka `/admin` di viewport 1680x900, screenshot, bandingkan dengan `redesign/AgroB-CMS Admin Dashboard.png`: lebar sidebar, urutan menu, item aktif, posisi topbar, skala heading, susunan 3 + 2 kartu, grid Pintasan 3x2, footer. Perbaiki selisih spacing/warna/typography lalu ulangi.

- [ ] **Step 3: Verifikasi Dark Mode dan System**

Ganti tema ke Gelap: semua surface, border, teks, ikon tile, chart, popover terbaca dengan kontras baik (bukan inversi mentah). Lalu Sistem: ubah emulasi `prefers-color-scheme` OS dan pastikan tema ikut berubah saat aplikasi terbuka.

- [ ] **Step 4: Verifikasi persistensi dan anti-flash**

Pilih Gelap, reload `/admin` langsung: tidak ada kilatan tema salah; pilihan tetap Gelap. Pindah ke halaman admin lain: tema konsisten.

- [ ] **Step 5: Verifikasi isolasi tema publik**

Dari admin dark, buka `/`: website publik tampil sesuai preferensi publiknya sendiri (bukan dipaksa dark/light oleh admin). Balik ke `/admin`: preferensi admin tetap.

- [ ] **Step 6: Verifikasi responsif**

Cek 1280px, 768px, dan 390px: sidebar menjadi drawer yang bisa dibuka/ditutup (overlay + Escape), kartu statistik dan Pintasan reflow tanpa squeeze, tidak ada horizontal scroll, tap target nyaman, theme selector dan Keluar tetap terjangkau.

- [ ] **Step 7: Periksa console**

Tidak ada error/warning di console pada light/dark/system dan semua breakpoint.

---

### Task 10: Verifikasi akhir Fase 1

- [ ] **Step 1: Lint**

Run: `npm run lint`
Expected: 0 error.

- [ ] **Step 2: Typecheck**

Run: `npm run typecheck`
Expected: 0 error.

- [ ] **Step 3: Test**

Run: `npm run test`
Expected: semua test lolos (existing + baru).

- [ ] **Step 4: Production build**

Run: `npm run build`
Expected: sukses.

- [ ] **Step 5: Laporkan hasil**

Ringkas: file yang dibuat/diubah, cara tema disimpan/diterapkan, route/kontrol yang berfungsi, sisa item untuk Fase 2, hasil lint/typecheck/test/build. Commit hanya bila user meminta.

---

## Setelah Fase 1

Fase 2 (migrasi semua halaman admin lain ke token & komponen) dan Fase 3 (verifikasi menyeluruh) ditulis sebagai plan terpisah setelah Fase 1 disetujui.
