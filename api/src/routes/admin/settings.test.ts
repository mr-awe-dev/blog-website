import { randomUUID } from "node:crypto";
import { eq } from "drizzle-orm";
import { drizzle } from "drizzle-orm/node-postgres";
import type { PgColumn, PgTable } from "drizzle-orm/pg-core";
import { Pool } from "pg";
import {
  afterAll,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";
import * as schema from "../../db/schema";

const testDatabaseUrl = process.env.TEST_DATABASE_URL;

if (testDatabaseUrl) {
  process.env.DATABASE_URL = testDatabaseUrl;
} else if (!process.env.DATABASE_URL) {
  process.env.DATABASE_URL = "postgres://test:test@localhost:5432/test";
}
if (!process.env.NEON_AUTH_BASE_URL)
  process.env.NEON_AUTH_BASE_URL = "http://localhost:3000/auth";
if (!process.env.NEON_AUTH_JWKS_URL) {
  process.env.NEON_AUTH_JWKS_URL =
    "http://localhost:3000/auth/.well-known/jwks.json";
}

vi.mock("../../auth/verify", () => ({ verifyToken: vi.fn() }));

const { verifyToken } = await import("../../auth/verify");
const { default: app } = await import("../../index");

const sitePayload = {
  siteName: "AgroB Test",
  brandName: "AgroB",
  logoMediaId: null,
  faviconMediaId: null,
  description: "Deskripsi situs uji",
  contactEmail: "halo@example.com",
  contactInfo: "Jl. Uji 1",
  defaultSeoTitle: "SEO default",
  defaultSeoDescription: "Deskripsi SEO default",
  ogMediaId: null,
};

const headerPayload = {
  contactLabel: "Hubungi",
  contactHref: "/kontak",
  visible: false,
};

const heroPayload = {
  heading: "Hero uji",
  description: "Deskripsi hero",
  ctaLabel: "Mulai",
  ctaUrl: "/mulai",
  autoplay: false,
  intervalMs: 3000,
  showControls: false,
  visible: false,
};

const trendingPayload = {
  heading: "Trending uji",
  description: "Deskripsi trending",
  displayLimit: 3,
  visible: false,
};

const faqPayload = {
  heading: "FAQ uji",
  description: "Deskripsi FAQ",
  visible: false,
};

const footerPayload = {
  brandDescription: "Brand footer",
  contactEmail: "footer@example.com",
  newsletterHeading: "Newsletter",
  newsletterDescription: "Deskripsi newsletter",
  newsletterPlaceholder: "Email Anda",
  newsletterButtonLabel: "Langganan",
  copyrightText: "© 2026 AgroB",
  termsUrl: "/syarat",
  privacyUrl: "/privasi",
};

const singletons = [
  { path: "site", payload: sitePayload },
  { path: "header", payload: headerPayload },
  { path: "hero", payload: heroPayload },
  { path: "trending", payload: trendingPayload },
  { path: "faq", payload: faqPayload },
  { path: "footer", payload: footerPayload },
];

describe.skipIf(!testDatabaseUrl)("admin settings endpoints", () => {
  const adminId = `test-admin-${randomUUID().slice(0, 8)}`;
  const pool = new Pool({ connectionString: testDatabaseUrl });
  const db = drizzle(pool, { schema });
  const cleanups: Array<() => Promise<void>> = [];

  type SingletonTable = PgTable & { id: PgColumn };

  async function preserve(table: SingletonTable) {
    const [original] = await db
      .select()
      .from(table)
      .where(eq(table.id, 1))
      .limit(1);
    const row = original as Record<string, unknown> | undefined;
    cleanups.push(async () => {
      if (row) {
        await db
          .insert(table)
          .values(row as never)
          .onConflictDoUpdate({ target: table.id, set: row as never });
      } else {
        await db.delete(table).where(eq(table.id, 1));
      }
    });
  }

  const adminHeaders = { Authorization: "Bearer admin-token" };

  const put = (
    path: string,
    body: unknown,
    headers: Record<string, string> = adminHeaders,
  ) =>
    app.request(`/api/admin/settings/${path}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json", ...headers },
      body: JSON.stringify(body),
    });

  const get = (path: string, headers: Record<string, string> = adminHeaders) =>
    app.request(`/api/admin/settings/${path}`, { headers });

  beforeAll(async () => {
    await preserve(schema.siteSettings);
    await preserve(schema.headerSettings);
    await preserve(schema.heroSettings);
    await preserve(schema.trendingSettings);
    await preserve(schema.faqSettings);
    await preserve(schema.footerSettings);
    await db
      .insert(schema.adminUsers)
      .values({ userId: adminId })
      .onConflictDoNothing();
  });

  afterAll(async () => {
    for (const cleanup of cleanups.reverse()) await cleanup();
    await db
      .delete(schema.adminUsers)
      .where(eq(schema.adminUsers.userId, adminId));
    await pool.end();
  });

  beforeEach(() => {
    vi.mocked(verifyToken).mockResolvedValue({ sub: adminId });
  });

  for (const { path, payload } of singletons) {
    it(`PUT then GET round-trips the ${path} singleton`, async () => {
      const putRes = await put(path, payload);
      expect(putRes.status).toBe(200);
      const putBody = (await putRes.json()) as {
        data: Record<string, unknown>;
      };
      expect(putBody.data).toMatchObject({ ...payload, id: 1 });

      const getRes = await get(path);
      expect(getRes.status).toBe(200);
      const getBody = (await getRes.json()) as {
        data: Record<string, unknown>;
      };
      expect(getBody.data).toMatchObject(payload);
      expect(getBody.data.id).toBe(1);
    });
  }

  it("overwrites the singleton on a second PUT", async () => {
    await put("trending", trendingPayload);
    const res = await put("trending", {
      ...trendingPayload,
      heading: "Trending baru",
      displayLimit: 9,
    });
    expect(res.status).toBe(200);
    const body = (await res.json()) as { data: Record<string, unknown> };
    expect(body.data).toMatchObject({
      heading: "Trending baru",
      displayLimit: 9,
      id: 1,
    });

    const rows = await db.select().from(schema.trendingSettings);
    expect(rows).toHaveLength(1);
  });

  it("rejects an invalid hero intervalMs with 422", async () => {
    const res = await put("hero", { ...heroPayload, intervalMs: -1 });
    expect(res.status).toBe(422);
    const body = (await res.json()) as {
      error: { code: string; message: string };
    };
    expect(body.error.code).toBe("validation_error");
    expect(body.error.message).toContain("intervalMs");
    expect(body.error.message).not.toContain("-1");
  });

  it("rejects a missing required field with 422", async () => {
    const withoutSiteName: Record<string, unknown> = { ...sitePayload };
    delete withoutSiteName.siteName;
    const res = await put("site", withoutSiteName);
    expect(res.status).toBe(422);
    const body = (await res.json()) as {
      error: { code: string; message: string };
    };
    expect(body.error.code).toBe("validation_error");
    expect(body.error.message).toContain("siteName");
  });

  it("rejects PUT without authentication with 401", async () => {
    const res = await app.request("/api/admin/settings/site", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(sitePayload),
    });
    expect(res.status).toBe(401);
    expect(await res.json()).toMatchObject({ error: { code: "unauthorized" } });
  });

  it("rejects GET without authentication with 401", async () => {
    const res = await app.request("/api/admin/settings/site");
    expect(res.status).toBe(401);
    expect(await res.json()).toMatchObject({ error: { code: "unauthorized" } });
  });

  it("rejects a valid token that is not an admin with 403", async () => {
    vi.mocked(verifyToken).mockResolvedValue({ sub: "stranger" });
    const res = await put("site", sitePayload, {
      Authorization: "Bearer stranger-token",
    });
    expect(res.status).toBe(403);
    expect(await res.json()).toMatchObject({ error: { code: "forbidden" } });
  });
});
