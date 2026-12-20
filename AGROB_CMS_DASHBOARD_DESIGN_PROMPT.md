# AI Agent Prompt — Rebuild AgroB-CMS Admin Dashboard (Light & Dark Mode)

## Objective

Rebuild the AgroB-CMS admin interface to match the supplied dashboard reference as closely as possible.

The reference image is the **visual source of truth**. Reproduce its layout, spacing, proportions, typography hierarchy, component shapes, colors, icon treatment, and overall visual character. Do not create a loosely inspired redesign, generic SaaS template, or an “AI-generated dashboard” aesthetic.

The result must include **Light Mode, Dark Mode, and System mode**. Both Light and Dark modes must preserve the same layout and component hierarchy.

## 1. Mandatory workflow

Before changing code:

1. Inspect the existing repository, framework, package manager, routing, styling system, component library, authentication flow, and current admin pages.
2. Identify the current public website and how its content is rendered.
3. Reuse the existing stack and conventions wherever practical. Do not replace the framework or perform an unnecessary rewrite.
4. Identify reusable components and existing assets, including the AgroB-CMS logo.
5. Create a concise implementation plan, then implement the design in the existing project.
6. Run the available lint, type-check, build, and relevant tests. Fix regressions introduced by the implementation.

Do not stop after producing a static mockup. Implement the actual responsive admin interface in the application.

## 2. Visual direction

**Design keywords:** clean, modern, premium, calm, precise, spacious, professional, subtle, editorial.

The interface should feel like a carefully art-directed content management product.

Avoid:
- Generic admin dashboard templates.
- Excessive gradients, glow, blur, glassmorphism, or neon effects.
- Oversized decorative illustrations and unnecessary emoji.
- Too many different accent colors competing for attention.
- Excessive rounded pills and cards inside cards.
- Random icon styles or inconsistent stroke weights.
- Dense layouts, unnecessary labels, fake charts, and decorative elements without purpose.
- Arbitrary changes to the reference layout.

Use a restrained AgroB identity: emerald/green as the primary brand accent, neutral surfaces, subtle borders, and carefully limited secondary colors.

## 3. Dashboard layout — match the reference

Build the dashboard for a desktop viewport around **1680 × 900 px**, while keeping it fully responsive.

### 3.1 Overall shell

- Fixed or sticky left sidebar, approximately **260 px** wide on desktop.
- Main content occupies the remaining width.
- Main page background is a very light cool neutral in Light Mode.
- Sidebar is white in Light Mode, separated from the content by a subtle vertical border.
- Use consistent page padding of approximately 28–34 px.
- Keep the page airy. Avoid filling every empty area.
- The dashboard content should fit naturally within the reference viewport without awkward overflow.

### 3.2 Sidebar

At the top:
- Circular green AgroB brand mark with a simple leaf symbol.
- Brand text: **AgroB-CMS**
- Supporting label: **Panel Admin**
- A thin divider below the brand area.

Navigation items, in this exact order:
1. Dashboard
2. Website
3. Navigasi
4. Hero
5. Artikel
6. Halaman
7. FAQ
8. Footer
9. Media
10. Pengaturan

Sidebar behavior and styling:
- Use consistent, recognizable line icons.
- The active Dashboard item has a pale mint/green background, green icon, and green label.
- Inactive items use dark neutral text and muted icons.
- Keep icon size, label alignment, vertical spacing, and hover treatment consistent.
- Place **Lihat Website** at the bottom of the sidebar, with a globe icon and external-link indicator.
- On smaller screens, convert the sidebar into a responsive drawer or compact navigation. Do not let it cover the content permanently.

### 3.3 Top bar

At the top of the main content:
- Breadcrumb on the left: home icon, separator, **Dashboard**.
- Right side contains:
  - Theme selector with Light and Dark icons.
  - User email: `yandiaawe@gmail.com`, with mail/user indicator and dropdown chevron.
  - **Keluar** button with logout icon.
- Keep the top bar visually quiet and aligned.
- Theme control must be easy to find but must not dominate the header.

### 3.4 Dashboard heading

Below the top bar:
- Large heading: **Dashboard**
- A small green waving-hand illustration/icon beside the heading, matching the reference's scale and placement.
- Subtitle: **Ringkasan konten dan aktivitas website Anda.**
- Use a strong but restrained heading weight. Do not make the heading excessively large.

### 3.5 Statistics cards

Create five statistic cards with the exact labels and values below:

| Label | Value | Supporting text |
|---|---:|---|
| Artikel | 6 | ↑ 12% dari bulan lalu |
| Halaman | 2 | ↑ 0% dari bulan lalu |
| FAQ | 5 | ↑ 0% dari bulan lalu |
| Slide Hero Aktif | 3 | ↑ 0% dari bulan lalu |
| Subscriber | 0 | → 0% dari bulan lalu |

Layout:
- First row: three cards.
- Second row: two cards, each occupying approximately half of the available row width.
- Cards have white surfaces in Light Mode, subtle borders, soft shadows, and rounded corners.
- Each card contains:
  - A colored icon tile on the left.
  - Label and prominent numeric value.
  - Small muted comparison text.
  - A restrained mini line chart on the right.
- Use the reference's restrained color mapping:
  - Artikel: emerald/green.
  - Halaman: violet.
  - FAQ: amber/orange.
  - Slide Hero Aktif: blue.
  - Subscriber: teal/green with a neutral chart.
- Icon tiles should use softly tinted backgrounds, not saturated solid blocks.
- Mini charts should be thin, simple, and low contrast. They are decorative only unless real analytics data exists.
- Do not invent analytics or claim that static sample numbers are live database data. Connect them to real data when available; otherwise clearly treat them as placeholders during development.

### 3.6 Quick access section

Section heading:
- Green lightning icon.
- Text: **Pintasan**
- Right-aligned outlined action: **Lihat Semua** with a right chevron.

Create six shortcut cards in a 3-column, 2-row grid:

| Card title | Description |
|---|---|
| Kelola Artikel | Tulis, edit, dan atur status artikel blog. |
| Kelola Halaman | Halaman statis seperti tentang dan kontak. |
| Kelola FAQ | Pertanyaan yang sering diajukan pengunjung. |
| Galeri Media | Unggah dan kelola gambar website. |
| Pengaturan Website | Konfigurasi dasar, SEO, dan info sosial. |
| SEO & Sosial | Optimasi SEO, favicon, dan tautan sosial. |

Shortcut card design:
- Subtle tinted surface and border, with restrained color variation.
- Icon tile on the left.
- Title and description in the middle.
- Circular arrow affordance on the right.
- Use consistent card height, padding, alignment, and corner radius.
- Each card must navigate to its corresponding real admin section.
- Hover/focus states should be subtle and accessible.

### 3.7 Footer

At the bottom of the main content:
- Thin horizontal divider.
- Left: **© 2025 AgroB-CMS. All rights reserved.**
- Right: green status dot and **Website Online**.
- Keep footer typography small and muted.

## 4. Light Mode — visual specification

Light Mode should closely match the supplied light dashboard reference.

Suggested design tokens (adjust only when needed to match the existing brand assets):

```css
:root,
[data-theme="light"] {
  color-scheme: light;

  --color-brand: #07966f;
  --color-brand-strong: #07845f;
  --color-brand-soft: #def6ed;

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
}
```

Light Mode requirements:
- Page background: cool off-white, not pure white everywhere.
- Sidebar and cards: white.
- Primary text: deep navy/charcoal.
- Secondary text: muted slate.
- Borders: light neutral gray.
- Primary action/active state: AgroB green.
- Use shadows sparingly. Borders should do most of the separation work.
- Preserve the reference's soft mint atmosphere without adding large decorative gradients that reduce readability.

## 5. Dark Mode — visual specification

Dark Mode must be deliberately designed, not generated by simply inverting Light Mode colors.

Keep the exact same:
- Sidebar width and navigation order.
- Header and theme control positions.
- Dashboard heading and subtitle.
- Statistics card dimensions and arrangement.
- Quick access grid.
- Footer placement.
- Typography hierarchy and spacing.

Suggested design tokens:

```css
[data-theme="dark"] {
  color-scheme: dark;

  --color-brand: #20c997;
  --color-brand-strong: #35d6a5;
  --color-brand-soft: rgba(32, 201, 151, 0.14);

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
}
```

Dark Mode requirements:
- Use deep charcoal/blue-gray backgrounds, not pure black.
- Sidebar should be subtly distinct from the page background.
- Cards should use dark slate surfaces with subtle borders.
- Text must remain readable and maintain accessible contrast.
- Green active navigation should use a restrained dark emerald surface with bright green text/icon.
- Icon tiles should use translucent/tinted dark surfaces appropriate to their accent color.
- Mini charts should remain visible without glowing excessively.
- Avoid large bright surfaces and excessive neon.
- Ensure dropdowns, menus, dialogs, tooltips, tables, forms, inputs, buttons, and notifications all use the active theme.

## 6. Theme behavior — mandatory functionality

Implement three theme preferences:

1. **Light** — always use Light Mode.
2. **Dark** — always use Dark Mode.
3. **System** — follow the operating system/browser preference using `prefers-color-scheme`.

Behavior:
- Provide an accessible theme selector in the top-right header.
- The compact header control may show sun and moon icons, but the user must also be able to choose System mode. Use a small menu/popover if needed.
- Persist the user's explicit selection in `localStorage`.
- Use a clear storage key such as `agrob-cms-theme`.
- If no saved preference exists, default to System.
- When System is selected, respond to operating-system theme changes while the application is open.
- Apply the theme at the application root so every admin page uses the same theme.
- Avoid a flash of the wrong theme during initial page load/hydration.
- Add a smooth, restrained transition for background, border, and text colors. Do not animate layout or cause a flash when switching themes.
- Respect `prefers-reduced-motion`.
- The selected theme must remain consistent after refresh and navigation between admin pages.

## 7. Design system and component consistency

Create reusable components where appropriate:
- `AdminLayout`
- `Sidebar`
- `Topbar`
- `Breadcrumb`
- `ThemeSwitcher`
- `PageHeader`
- `StatCard`
- `MiniLineChart`
- `QuickAccessCard`
- `StatusIndicator`
- Shared buttons, icon buttons, dropdowns, inputs, tables, dialogs, and empty states.

Define reusable design tokens for:
- Colors
- Typography
- Spacing
- Border radius
- Borders
- Shadows
- Transitions
- Focus rings
- Z-index layers

Use one consistent icon library already present in the project. If none exists, choose a single lightweight icon library compatible with the current framework. Do not mix emoji, random SVGs, and multiple icon packs.

Use a consistent type scale and avoid loading several unnecessary font families. Prefer the existing project font if it already fits the reference.

## 8. Responsive behavior

Desktop:
- Match the reference layout and proportions.
- Sidebar remains visible.
- Statistics use the 3 + 2 arrangement.
- Quick access uses three columns.

Tablet:
- Sidebar may collapse to an icon rail or drawer.
- Statistics and shortcuts reflow without squeezing text.
- Keep controls reachable.

Mobile:
- Use a compact top bar and accessible navigation drawer.
- Statistics become one column or a well-considered two-column layout where space allows.
- Quick access becomes one column.
- Prevent horizontal scrolling.
- Keep tap targets comfortably sized.
- Do not hide important actions or theme selection.

## 9. Accessibility and interaction

- All navigation links and buttons must be keyboard accessible.
- Provide visible focus states.
- Use semantic HTML elements.
- Add accessible names/ARIA labels to icon-only controls.
- Do not communicate status through color alone.
- Maintain readable contrast in both themes.
- Ensure dropdowns and dialogs can be opened and dismissed by keyboard.
- Use appropriate hover, active, disabled, loading, and focus states.
- Respect reduced-motion preferences.

## 10. Existing CMS and backend integration constraints

The visual implementation must fit the existing AgroB-CMS project. Do not break its existing CMS functionality.

The project deployment requirements are:
- Frontend: **Cloudflare Pages**.
- Backend/API: **Cloudflare Workers**.
- Database: **Neon PostgreSQL**.

Implementation requirements:
- Audit the current framework and deployment setup before choosing libraries or changing architecture.
- Preserve Cloudflare Workers runtime compatibility. Do not introduce Node.js-only APIs or packages into Worker code unless the existing deployment explicitly supports them.
- Use environment bindings/secrets for database connection strings and credentials. Never hardcode secrets.
- Ensure the chosen PostgreSQL driver/ORM is compatible with the Cloudflare Workers runtime and Neon connection approach.
- Keep schema migrations reproducible and suitable for the deployment workflow.
- Do not move database credentials into frontend code.
- Do not replace working backend or database logic just to implement the UI.
- Dashboard statistics should use existing API/data sources where available. Do not fabricate production metrics.

## 11. Functional navigation

Every sidebar item and shortcut must point to a valid existing route or a properly implemented route.

- Dashboard → dashboard overview.
- Website → website content overview.
- Navigasi → navigation/menu management.
- Hero → hero slide management.
- Artikel → article management.
- Halaman → static page management.
- FAQ → FAQ management.
- Footer → footer content management.
- Media → media library.
- Pengaturan → website and application settings.
- Lihat Website → public website.
- Keluar → existing logout flow.

Do not leave dead links, fake buttons, or controls that only look interactive.

## 12. Quality assurance checklist

Do not consider the task complete until all applicable items are verified:

### Visual fidelity
- [ ] Dashboard closely matches the supplied reference.
- [ ] Sidebar width, order, active state, and bottom website link match.
- [ ] Top bar controls are aligned and visually balanced.
- [ ] Heading, subtitle, statistics, shortcuts, and footer match the reference hierarchy.
- [ ] Card spacing, dimensions, icon tiles, borders, and corner radii are consistent.
- [ ] No unnecessary visual decoration or generic template styling.

### Theme
- [ ] Light mode matches the light reference.
- [ ] Dark mode is purpose-designed and visually balanced.
- [ ] Light, Dark, and System options work.
- [ ] Theme persists after refresh.
- [ ] System mode follows OS theme changes.
- [ ] No incorrect-theme flash during initial load.
- [ ] All admin components support both themes.

### Functionality
- [ ] Sidebar links navigate correctly.
- [ ] Shortcut cards navigate correctly.
- [ ] User dropdown works if present.
- [ ] Logout uses the existing authentication flow.
- [ ] Theme selector works using mouse and keyboard.
- [ ] No dead buttons or placeholder interactions in production.

### Responsive and technical
- [ ] Desktop, tablet, and mobile layouts work.
- [ ] No horizontal overflow.
- [ ] No console errors.
- [ ] No broken assets or missing icons.
- [ ] Lint and type-check pass where configured.
- [ ] Production build succeeds.
- [ ] Cloudflare Pages/Workers compatibility is preserved.
- [ ] Neon PostgreSQL integration is not broken.


## 14. Mandatory AI Agent skills and specialist workflows

Before implementation, inspect the skills available in the AI Agent environment and deliberately use the relevant skills. Do not assume a skill exists just because it is named below. If a requested skill is unavailable, identify the closest available equivalent and continue without pretending the unavailable skill was used.

### 14.1 Skills to discover and prioritize

Search the installed/available skill registry, skill directories, and agent configuration for skills matching these capabilities:

1. **Frontend development**
   - Prefer a skill named `frontend`, `frontend-design`, `frontend-development`, or an equivalent.
   - Use it for application architecture, component implementation, responsive behavior, accessibility, state handling, and production-quality frontend code.

2. **UI/UX Pro Max**
   - Look specifically for `ui-ux-pro-max`, `ui-ux-pro-max-skill`, or an equivalent UI/UX design-system skill.
   - Use it to establish a coherent visual direction, design tokens, typography, color palette, spacing, component patterns, responsive rules, and interaction states.
   - Apply its guidance to achieve the supplied AgroB-CMS reference, not to introduce a different visual concept.

3. **Frontend design / visual design**
   - Use available skills for high-quality interface composition, visual hierarchy, layout, typography, color theory, and polished product UI.
   - Prioritize skills that help avoid generic AI-generated design patterns.

4. **Accessibility**
   - Use an accessibility skill or equivalent checks for WCAG contrast, keyboard navigation, semantic markup, focus visibility, screen-reader labels, and reduced-motion support.

5. **Responsive design**
   - Use a responsive/mobile-first skill or equivalent to validate desktop, tablet, and mobile behavior without compromising the desktop reference.

6. **React / framework-specific development**
   - If the repository uses React, Next.js, Vue, Svelte, or another framework, use the matching framework skill when available.
   - Follow the repository's actual framework. Do not migrate frameworks just to match a skill.

7. **Design-system / component architecture**
   - Use skills that support reusable components, token-based theming, component consistency, and maintainable styling.

8. **Browser testing / visual QA**
   - Use available Playwright, browser automation, screenshot comparison, or visual-regression skills.
   - Validate the actual rendered page against the supplied reference at a desktop viewport close to 1680 × 900 px.
   - Also inspect Dark Mode and responsive breakpoints.

9. **Cloudflare / Neon integration**
   - If available, use skills relevant to Cloudflare Pages, Cloudflare Workers, and Neon PostgreSQL when touching deployment or backend integration.
   - Do not alter working infrastructure unnecessarily.

### 14.2 Required skill workflow

Follow this sequence:

1. **Discover**
   - Inspect the agent's available skills and read the instructions for every relevant skill before making implementation decisions.
   - Search for the exact `frontend` and `UI/UX Pro Max` skills first.
   - Also inspect supporting skills for the project's framework, styling system, accessibility, responsive design, browser testing, and deployment stack.

2. **Select**
   - Choose skills based on the repository's real technology stack and the requested outcome.
   - Prefer specialized skills over generic advice when they directly apply.
   - Avoid loading unrelated skills that add process without improving the result.

3. **Apply**
   - Use the UI/UX skill to define the visual system and translate the reference into implementation rules.
   - Use the frontend skill to implement the actual application.
   - Use accessibility and responsive-design guidance throughout implementation, not only at the end.
   - Use browser-testing and visual-QA skills to inspect the rendered result and correct visual mismatches.

4. **Verify**
   - Confirm that the skills were actually read and applied.
   - Do not claim to have used a skill if it was not available or its instructions were not inspected.
   - If skills conflict, prioritize the explicit requirements in this prompt, the supplied visual reference, and the existing project's technical constraints.

### 14.3 Visual fidelity takes priority over generic skill defaults

Some UI/UX skills may recommend a different layout, palette, typography, or component style. Do not blindly apply generic recommendations.

The supplied AgroB-CMS screenshot remains the source of truth:
- Preserve its sidebar and main-content proportions.
- Preserve the three-card first statistics row and two-card second row.
- Preserve the three-column, two-row quick-access layout on desktop.
- Preserve the green AgroB brand identity and restrained accent colors.
- Preserve the typography hierarchy, whitespace, card styling, and overall composition.
- Implement the same composition in Light Mode and Dark Mode.

Use the skills to improve execution quality, accessibility, maintainability, and visual precision, not to redesign the reference.

### 14.4 Visual validation loop

Use a real browser or the available screenshot tool where possible:

1. Run the application locally using the repository's documented command.
2. Open the dashboard at approximately 1680 × 900 px.
3. Capture the Light Mode screenshot.
4. Compare it with the supplied reference and identify differences in spacing, dimensions, alignment, typography, colors, and component styling.
5. Correct the differences.
6. Switch to Dark Mode and repeat the visual inspection.
7. Test System mode, refresh persistence, and OS theme changes.
8. Check tablet and mobile layouts.
9. Repeat until the result is visually consistent and technically sound.

Do not consider a successful build alone proof that the visual result is correct.

## 13. Final implementation report

After implementation, report briefly:
1. Which files/components were created or modified.
2. How the theme preference is stored and applied.
3. Which routes and controls are functional.
4. Any remaining items that could not be implemented because of missing existing project functionality.
5. The result of lint, type-check, tests, and production build.

**Final instruction:** prioritize fidelity to the supplied AgroB-CMS reference over personal redesign preferences. The target is a polished, production-ready implementation of the same interface in both Light and Dark Mode, not a different dashboard that merely uses similar colors.
