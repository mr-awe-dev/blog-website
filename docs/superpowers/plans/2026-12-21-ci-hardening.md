# CI Hardening Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Memperkuat pipeline CI/CD: remediasi audit dependensi lalu audit produksi blocking, CodeQL, hardening workflow, coverage, API tests nyata di CI, dan konsistensi tooling (Node, Prettier).

**Architecture:** Semua perubahan terpusat di `.github/`, konfigurasi Vitest/Prettier, dan `package.json`; tidak menyentuh kode aplikasi kecuali perbaikan yang diminta oleh upgrade dependensi.

**Tech Stack:** GitHub Actions, CodeQL, Dependabot, Vitest 4 + @vitest/coverage-v8, Prettier, Neon Postgres (branch test), Cloudflare Workers Builds.

**Spec:** Percakapan 2026-12-21 (rekomendasi CI) - keputusan user: pakai Neon branch test untuk API tests, upgrade vitest ke 4 sekarang.

## Global Constraints

- Tanpa perubahan backend/API kecuali wiring env test.
- Secret tidak pernah dicetak: `TEST_DATABASE_URL`, token Cloudflare/Neon hanya via GitHub secrets.
- Semua perintah verifikasi: `npm run lint`, `npm run typecheck`, `npm run test`, `npm run test:coverage`, `npm run build`.
- Jangan commit kecuali diminta user.

## Task 1: Audit fix + audit produksi blocking

**Files:** `package-lock.json`, `package.json`, `.github/workflows/deploy.yml`

- [ ] `npm audit fix` lalu `npm run test` + `npm run build`.
- [ ] Di `deploy.yml`: step `npm audit --omit=dev --audit-level=high` (blocking) dan `npm audit` (`continue-on-error`).
- [ ] Verifikasi: perintah blocking exit 0.

## Task 2: Vitest 4

**Files:** `package.json`, `vitest.config.ts`

- [ ] Upgrade `vitest` dan `@vitest/coverage-v8` ke 4; jalankan suite penuh; perbaiki breaking change sampai hijau.

## Task 3: CodeQL

**Files:** `.github/workflows/codeql.yml`

- [ ] Workflow `javascript-typescript` pada push `main`, PR, dan jadwal mingguan.

## Task 4: Hardening workflow

**Files:** `.github/workflows/deploy.yml`

- [ ] `permissions: contents: read`; `timeout-minutes` per job; pin action ke SHA penuh dengan komentar versi.

## Task 5: Coverage

**Files:** `vitest.config.ts`, `package.json`, `.github/workflows/deploy.yml`

- [ ] Konfigurasi coverage v8, ukur dulu, lalu threshold ratchet; script `test:coverage`; artifact + ringkasan di CI.

## Task 6: API tests di CI

**Files:** `.github/workflows/deploy.yml`

- [ ] Buat Neon branch test; wiring `TEST_DATABASE_URL` + migrasi di verify job. User menaruh secret `TEST_DATABASE_URL` di GitHub.

## Task 7: Node dan Prettier

**Files:** `.nvmrc`, `package.json`, `.prettierrc`, `.prettierignore`, seluruh repo (format)

- [ ] `.nvmrc` = 22; `engines` `>=20.19.0`.
- [ ] Prettier + scripts + `format:check` di CI; satu commit format menyeluruh terakhir.

## Task 8: Verifikasi akhir

- [ ] Lint, typecheck, test, coverage, build; lalu push oleh user dan semua job hijau.

## Checklist user (repo settings)

- [ ] Dependabot security updates + secret scanning/push protection.
- [ ] Branch protection `main` dengan required checks.
- [ ] Secret `TEST_DATABASE_URL`.
