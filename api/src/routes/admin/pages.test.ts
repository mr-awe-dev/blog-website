import { randomUUID } from "node:crypto";
import { eq, inArray } from "drizzle-orm";
import { drizzle } from "drizzle-orm/node-postgres";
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

type PageBody = {
  id: string;
  slug: string;
  title: string;
  status: "draft" | "published";
  visible: boolean;
  sortOrder: number;
  updatedAt: string;
};

describe.skipIf(!testDatabaseUrl)("admin page endpoints", () => {
  const adminId = `test-admin-${randomUUID().slice(0, 8)}`;
  const pool = new Pool({ connectionString: testDatabaseUrl });
  const db = drizzle(pool, { schema });
  const createdIds: string[] = [];

  const authHeaders = { Authorization: "Bearer admin-token" };
  const url = (path = "") => `/api/admin/pages${path}`;

  const get = (path = "", headers: Record<string, string> = authHeaders) =>
    app.request(url(path), { headers });

  const send = (
    method: string,
    path: string,
    body: unknown,
    headers = authHeaders,
  ) =>
    app.request(url(path), {
      method,
      headers: { "Content-Type": "application/json", ...headers },
      body: JSON.stringify(body),
    });

  const post = (body: unknown) => send("POST", "", body);
  const put = (path: string, body: unknown) => send("PUT", path, body);
  const patch = (path: string, body: unknown) => send("PATCH", path, body);
  const del = (path: string) =>
    app.request(url(path), { method: "DELETE", headers: authHeaders });

  const pagePayload = (overrides: Record<string, unknown> = {}) => ({
    slug: `test-halaman-${randomUUID().slice(0, 8)}`,
    title: "Halaman Uji",
    bodyMd: "# Isi halaman",
    metaTitle: "Meta halaman",
    metaDescription: "Deskripsi halaman",
    ogMediaId: null,
    status: "draft",
    visible: true,
    sortOrder: 3,
    ...overrides,
  });

  const createPage = async (
    overrides: Record<string, unknown> = {},
  ): Promise<PageBody> => {
    const res = await post(pagePayload(overrides));
    expect(res.status).toBe(201);
    const page = ((await res.json()) as { data: PageBody }).data;
    createdIds.push(page.id);
    return page;
  };

  beforeAll(async () => {
    await db
      .insert(schema.adminUsers)
      .values({ userId: adminId })
      .onConflictDoNothing();
  });

  afterAll(async () => {
    if (createdIds.length > 0) {
      await db.delete(schema.pages).where(inArray(schema.pages.id, createdIds));
    }
    await db
      .delete(schema.adminUsers)
      .where(eq(schema.adminUsers.userId, adminId));
    await pool.end();
  });

  beforeEach(() => {
    vi.mocked(verifyToken).mockResolvedValue({ sub: adminId });
  });

  it("creates a page, lists it and returns it by id", async () => {
    const page = await createPage({ title: "Halaman Baru" });
    expect(page).toMatchObject({
      title: "Halaman Baru",
      status: "draft",
      sortOrder: 3,
    });

    const list = await get();
    expect(list.status).toBe(200);
    const items = ((await list.json()) as { data: PageBody[] }).data;
    expect(items.map((item) => item.id)).toContain(page.id);

    const byId = await get(`/${page.id}`);
    expect(byId.status).toBe(200);
    expect(((await byId.json()) as { data: PageBody }).data).toMatchObject({
      id: page.id,
      slug: page.slug,
    });
  });

  it("rejects a duplicate slug with 409", async () => {
    const page = await createPage();
    const res = await post(pagePayload({ slug: page.slug, title: "Duplikat" }));
    expect(res.status).toBe(409);
    expect(((await res.json()) as { error: { code: string } }).error.code).toBe(
      "slug_taken",
    );
  });

  it("rejects an invalid slug with 422", async () => {
    const res = await post(pagePayload({ slug: "Hello World!" }));
    expect(res.status).toBe(422);
    const body = (await res.json()) as {
      error: { code: string; message: string };
    };
    expect(body.error.code).toBe("validation_error");
    expect(body.error.message).toContain("slug");
    expect(body.error.message).not.toContain("Hello World!");
  });

  it("keeps a draft page hidden from the public endpoint until published", async () => {
    const page = await createPage();

    const hidden = await app.request(`/api/public/pages/${page.slug}`);
    expect(hidden.status).toBe(404);
    expect(await hidden.json()).toMatchObject({ error: { code: "not_found" } });

    const patched = await patch(`/${page.id}/status`, { status: "published" });
    expect(patched.status).toBe(200);
    expect(((await patched.json()) as { data: PageBody }).data.status).toBe(
      "published",
    );

    const visible = await app.request(`/api/public/pages/${page.slug}`);
    expect(visible.status).toBe(200);
    expect(
      ((await visible.json()) as { data: { slug: string } }).data.slug,
    ).toBe(page.slug);
  });

  it("updates a page and refreshes updatedAt", async () => {
    const page = await createPage();
    const staleDate = new Date("2020-01-01T00:00:00.000Z");
    await db
      .update(schema.pages)
      .set({ updatedAt: staleDate })
      .where(eq(schema.pages.id, page.id));
    const res = await put(
      `/${page.id}`,
      pagePayload({
        slug: page.slug,
        title: "Judul Halaman Baru",
        sortOrder: 9,
      }),
    );
    expect(res.status).toBe(200);
    const updated = ((await res.json()) as { data: PageBody }).data;
    expect(updated).toMatchObject({
      title: "Judul Halaman Baru",
      sortOrder: 9,
    });
    expect(new Date(updated.updatedAt).getTime()).toBeGreaterThan(
      staleDate.getTime(),
    );
  });

  it("deletes a page then returns 404", async () => {
    const page = await createPage();
    expect((await del(`/${page.id}`)).status).toBe(204);
    expect((await get(`/${page.id}`)).status).toBe(404);
    expect((await del(`/${page.id}`)).status).toBe(404);
  });

  it("requires authentication", async () => {
    const list = await app.request("/api/admin/pages");
    expect(list.status).toBe(401);
    expect(await list.json()).toMatchObject({
      error: { code: "unauthorized" },
    });

    const create = await app.request("/api/admin/pages", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(pagePayload()),
    });
    expect(create.status).toBe(401);
  });
});
