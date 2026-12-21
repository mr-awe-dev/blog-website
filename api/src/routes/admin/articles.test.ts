import { randomUUID } from "node:crypto";
import { asc, eq, inArray } from "drizzle-orm";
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

type ArticleBody = {
  id: string;
  slug: string;
  title: string;
  status: "draft" | "published";
  publishedAt: string | null;
  sortOrder: number;
  isTrending: boolean;
  thumbnailMediaId: string | null;
  updatedAt: string;
};

describe.skipIf(!testDatabaseUrl)("admin article endpoints", () => {
  const adminId = `test-admin-${randomUUID().slice(0, 8)}`;
  const pool = new Pool({ connectionString: testDatabaseUrl });
  const db = drizzle(pool, { schema });
  const createdIds: string[] = [];
  const mediaIds: string[] = [];
  let mediaId = "";
  let sortSnapshot: Array<{ id: string; sortOrder: number }> = [];

  const authHeaders = { Authorization: "Bearer admin-token" };
  const url = (path = "") => `/api/admin/articles${path}`;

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

  const articlePayload = (overrides: Record<string, unknown> = {}) => ({
    slug: `test-artikel-${randomUUID().slice(0, 8)}`,
    title: "Artikel Uji",
    excerpt: "Ringkasan uji",
    bodyMd: "# Isi artikel",
    thumbnailMediaId: mediaId,
    imageAlt: "Gambar uji",
    author: "Penulis Uji",
    category: "Kategori Uji",
    metaTitle: "Meta artikel",
    metaDescription: "Deskripsi meta artikel",
    publishedAt: null,
    status: "draft",
    isTrending: false,
    visible: true,
    ...overrides,
  });

  const createArticle = async (
    overrides: Record<string, unknown> = {},
  ): Promise<ArticleBody> => {
    const res = await post(articlePayload(overrides));
    expect(res.status).toBe(201);
    const article = ((await res.json()) as { data: ArticleBody }).data;
    createdIds.push(article.id);
    return article;
  };

  const orderedIds = async (): Promise<string[]> => {
    const rows = await db
      .select({ id: schema.articles.id })
      .from(schema.articles)
      .orderBy(asc(schema.articles.sortOrder), asc(schema.articles.createdAt));
    return rows.map((row) => row.id);
  };

  beforeAll(async () => {
    const [media] = await db
      .insert(schema.mediaAssets)
      .values({
        bucket: "media",
        objectKey: `test/${randomUUID().slice(0, 8)}.png`,
        alt: "Test image",
        mimeType: "image/png",
        sizeBytes: 128,
      })
      .returning({ id: schema.mediaAssets.id });
    mediaId = media.id;
    mediaIds.push(media.id);

    await db
      .insert(schema.adminUsers)
      .values({ userId: adminId })
      .onConflictDoNothing();
    sortSnapshot = await db
      .select({ id: schema.articles.id, sortOrder: schema.articles.sortOrder })
      .from(schema.articles);
  });

  afterAll(async () => {
    if (createdIds.length > 0) {
      await db
        .delete(schema.articles)
        .where(inArray(schema.articles.id, createdIds));
    }
    for (const row of sortSnapshot) {
      await db
        .update(schema.articles)
        .set({ sortOrder: row.sortOrder })
        .where(eq(schema.articles.id, row.id));
    }
    if (mediaIds.length > 0) {
      await db
        .delete(schema.mediaAssets)
        .where(inArray(schema.mediaAssets.id, mediaIds));
    }
    await db
      .delete(schema.adminUsers)
      .where(eq(schema.adminUsers.userId, adminId));
    await pool.end();
  });

  beforeEach(() => {
    vi.mocked(verifyToken).mockResolvedValue({ sub: adminId });
  });

  it("creates an article and returns it by id", async () => {
    const article = await createArticle({ title: "Artikel Baru" });
    expect(article).toMatchObject({
      title: "Artikel Baru",
      status: "draft",
      publishedAt: null,
    });

    const res = await get(`/${article.id}`);
    expect(res.status).toBe(200);
    expect(((await res.json()) as { data: ArticleBody }).data).toMatchObject({
      id: article.id,
      slug: article.slug,
    });
  });

  it("creates an article without a thumbnail", async () => {
    const article = await createArticle({ thumbnailMediaId: null });
    expect(article.thumbnailMediaId).toBeNull();

    const res = await get(`/${article.id}`);
    expect(res.status).toBe(200);
    expect(
      ((await res.json()) as { data: ArticleBody }).data.thumbnailMediaId,
    ).toBeNull();
  });

  it("rejects a duplicate slug with 409", async () => {
    const article = await createArticle();
    const res = await post(
      articlePayload({ slug: article.slug, title: "Duplikat" }),
    );
    expect(res.status).toBe(409);
    const body = (await res.json()) as { error: { code: string } };
    expect(body.error.code).toBe("slug_taken");
  });

  it("rejects an invalid slug with 422", async () => {
    const res = await post(articlePayload({ slug: "Hello World!" }));
    expect(res.status).toBe(422);
    const body = (await res.json()) as {
      error: { code: string; message: string };
    };
    expect(body.error.code).toBe("validation_error");
    expect(body.error.message).toContain("slug");
    expect(body.error.message).not.toContain("Hello World!");
  });

  it("fills publishedAt when the status changes to published", async () => {
    const article = await createArticle();
    expect(article.publishedAt).toBeNull();

    const res = await patch(`/${article.id}/status`, { status: "published" });
    expect(res.status).toBe(200);
    const published = ((await res.json()) as { data: ArticleBody }).data;
    expect(published.status).toBe("published");
    expect(published.publishedAt).not.toBeNull();

    const again = await patch(`/${article.id}/status`, { status: "published" });
    const kept = ((await again.json()) as { data: ArticleBody }).data;
    expect(kept.publishedAt).toBe(published.publishedAt);
  });

  it("keeps an explicit publishedAt", async () => {
    const article = await createArticle({
      publishedAt: "2026-01-02T03:04:05.000Z",
    });
    const res = await patch(`/${article.id}/status`, { status: "published" });
    const published = ((await res.json()) as { data: ArticleBody }).data;
    expect(published.publishedAt).toBe("2026-01-02T03:04:05.000Z");
  });

  it("backfills publishedAt when a published article is created without a date", async () => {
    const article = await createArticle({ status: "published" });
    expect(article.status).toBe("published");
    expect(article.publishedAt).not.toBeNull();
  });

  it("backfills publishedAt when an article is updated to published without a date", async () => {
    const article = await createArticle();
    expect(article.publishedAt).toBeNull();

    const res = await put(
      `/${article.id}`,
      articlePayload({ slug: article.slug, status: "published" }),
    );
    expect(res.status).toBe(200);
    const updated = ((await res.json()) as { data: ArticleBody }).data;
    expect(updated.status).toBe("published");
    expect(updated.publishedAt).not.toBeNull();
  });

  it("filters the admin list by status", async () => {
    const draft = await createArticle();
    const published = await createArticle();
    await patch(`/${published.id}/status`, { status: "published" });

    const draftRes = await get("?status=draft&limit=100");
    expect(draftRes.status).toBe(200);
    const draftBody = (await draftRes.json()) as {
      data: {
        items: ArticleBody[];
        page: number;
        limit: number;
        total: number;
      };
    };
    expect(draftBody.data.page).toBe(1);
    expect(draftBody.data.limit).toBe(100);
    expect(draftBody.data.items.length).toBeGreaterThan(0);
    expect(draftBody.data.items.every((item) => item.status === "draft")).toBe(
      true,
    );
    const draftSlugs = draftBody.data.items.map((item) => item.slug);
    expect(draftSlugs).toContain(draft.slug);
    expect(draftSlugs).not.toContain(published.slug);

    const publishedRes = await get("?status=published&limit=100");
    const publishedBody = (await publishedRes.json()) as {
      data: { items: ArticleBody[] };
    };
    expect(
      publishedBody.data.items.every((item) => item.status === "published"),
    ).toBe(true);
    expect(publishedBody.data.items.map((item) => item.slug)).toContain(
      published.slug,
    );
  });

  it("updates an article and refreshes updatedAt", async () => {
    const article = await createArticle();
    const staleDate = new Date("2020-01-01T00:00:00.000Z");
    await db
      .update(schema.articles)
      .set({ updatedAt: staleDate })
      .where(eq(schema.articles.id, article.id));
    const res = await put(
      `/${article.id}`,
      articlePayload({
        slug: article.slug,
        title: "Judul Baru",
        isTrending: true,
      }),
    );
    expect(res.status).toBe(200);
    const updated = ((await res.json()) as { data: ArticleBody }).data;
    expect(updated).toMatchObject({ title: "Judul Baru", isTrending: true });
    expect(new Date(updated.updatedAt).getTime()).toBeGreaterThan(
      staleDate.getTime(),
    );
  });

  it("rejects an update that collides with another slug", async () => {
    const first = await createArticle();
    const second = await createArticle();
    const res = await put(
      `/${second.id}`,
      articlePayload({ slug: first.slug }),
    );
    expect(res.status).toBe(409);
    expect(((await res.json()) as { error: { code: string } }).error.code).toBe(
      "slug_taken",
    );
  });

  it("reorders articles", async () => {
    let reversed: string[] = [];
    let status = 0;
    for (let attempt = 0; attempt < 3; attempt += 1) {
      const ids = await orderedIds();
      expect(ids.length).toBeGreaterThan(1);
      reversed = [...ids].reverse();
      const res = await put("/order", { ids: reversed });
      status = res.status;
      if (status === 200) break;
    }
    expect(status).toBe(200);
    expect(await orderedIds()).toEqual(reversed);
  });

  it("deletes an article then returns 404", async () => {
    const article = await createArticle();
    expect((await del(`/${article.id}`)).status).toBe(204);
    expect((await get(`/${article.id}`)).status).toBe(404);
    expect((await del(`/${article.id}`)).status).toBe(404);
  });

  it("requires authentication", async () => {
    const list = await app.request("/api/admin/articles");
    expect(list.status).toBe(401);
    expect(await list.json()).toMatchObject({
      error: { code: "unauthorized" },
    });

    const create = await app.request("/api/admin/articles", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(articlePayload()),
    });
    expect(create.status).toBe(401);
  });

  it("accepts a lowercase bearer scheme", async () => {
    const res = await get("", { Authorization: "bearer admin-token" });
    expect(res.status).toBe(200);
  });
});
