import { randomUUID } from "node:crypto";
import { eq, inArray } from "drizzle-orm";
import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import * as schema from "../db/schema";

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
if (!process.env.AWS_ENDPOINT_URL_S3)
  process.env.AWS_ENDPOINT_URL_S3 = "http://localhost:9000";
if (!process.env.MEDIA_BUCKET) process.env.MEDIA_BUCKET = "media";

const { default: app } = await import("../index");

describe.skipIf(!testDatabaseUrl)("public content endpoints", () => {
  const suffix = randomUUID().slice(0, 8);
  const mediaKey = `test/${suffix}.png`;
  const expectedMediaUrl = `${process.env.AWS_ENDPOINT_URL_S3!.replace(/\/+$/, "")}/${process.env.MEDIA_BUCKET}/${mediaKey}`;

  const publishedSlug = `test-published-${suffix}`;
  const olderPublishedSlug = `test-older-${suffix}`;
  const nullDateSlug = `test-no-date-${suffix}`;
  const draftSlug = `test-draft-${suffix}`;
  const hiddenSlug = `test-hidden-${suffix}`;
  const draftPageSlug = `test-page-draft-${suffix}`;
  const publishedPageSlug = `test-page-published-${suffix}`;
  const enabledFaqEarly = `test-faq-early-${suffix}`;
  const enabledFaqLate = `test-faq-late-${suffix}`;
  const disabledFaq = `test-faq-disabled-${suffix}`;
  const subscriberEmail = `test-${suffix}@example.com`;

  const pool = new Pool({ connectionString: testDatabaseUrl });
  const db = drizzle(pool, { schema });

  const articleIds: string[] = [];
  const faqIds: string[] = [];
  const pageIds: string[] = [];
  const mediaIds: string[] = [];
  let publishedArticleId = "";

  beforeAll(async () => {
    const [media] = await db
      .insert(schema.mediaAssets)
      .values({
        bucket: "media",
        objectKey: mediaKey,
        alt: "Test image",
        mimeType: "image/png",
        sizeBytes: 128,
      })
      .returning({ id: schema.mediaAssets.id });
    mediaIds.push(media.id);

    const insertedArticles = await db
      .insert(schema.articles)
      .values([
        {
          slug: publishedSlug,
          title: "Published article",
          excerpt: "Published excerpt",
          bodyMd: "# Published body",
          thumbnailMediaId: media.id,
          imageAlt: "Published image",
          author: "Author A",
          category: "News",
          metaTitle: "Meta published",
          metaDescription: "Meta description published",
          publishedAt: new Date("2026-02-01T10:00:00Z"),
          status: "published",
          isTrending: true,
          sortOrder: 2001,
          visible: true,
        },
        {
          slug: olderPublishedSlug,
          title: "Older published article",
          bodyMd: "Older body",
          thumbnailMediaId: media.id,
          publishedAt: new Date("2025-01-01T00:00:00Z"),
          status: "published",
          isTrending: true,
          sortOrder: 2000,
          visible: true,
        },
        {
          slug: nullDateSlug,
          title: "Published article without date",
          bodyMd: "No date body",
          thumbnailMediaId: media.id,
          publishedAt: null,
          status: "published",
          visible: true,
        },
        {
          slug: draftSlug,
          title: "Draft article",
          bodyMd: "Draft body",
          thumbnailMediaId: media.id,
          status: "draft",
          visible: true,
        },
        {
          slug: hiddenSlug,
          title: "Hidden article",
          bodyMd: "Hidden body",
          thumbnailMediaId: media.id,
          publishedAt: new Date("2026-03-01T00:00:00Z"),
          status: "published",
          visible: false,
        },
      ])
      .returning({ id: schema.articles.id, slug: schema.articles.slug });
    articleIds.push(...insertedArticles.map((row) => row.id));
    publishedArticleId = insertedArticles.find(
      (row) => row.slug === publishedSlug,
    )!.id;

    const insertedFaqs = await db
      .insert(schema.faqs)
      .values([
        {
          question: enabledFaqLate,
          answer: "Late answer",
          sortOrder: 2,
          enabled: true,
        },
        {
          question: enabledFaqEarly,
          answer: "Early answer",
          sortOrder: 1,
          enabled: true,
        },
        {
          question: disabledFaq,
          answer: "Disabled answer",
          sortOrder: 0,
          enabled: false,
        },
      ])
      .returning({ id: schema.faqs.id });
    faqIds.push(...insertedFaqs.map((row) => row.id));

    const insertedPages = await db
      .insert(schema.pages)
      .values([
        {
          slug: draftPageSlug,
          title: "Draft page",
          bodyMd: "Draft page body",
          status: "draft",
        },
        {
          slug: publishedPageSlug,
          title: "Published page",
          bodyMd: "Published page body",
          metaTitle: "Published page meta",
          metaDescription: "Published page description",
          status: "published",
          visible: true,
        },
      ])
      .returning({ id: schema.pages.id });
    pageIds.push(...insertedPages.map((row) => row.id));
  });

  afterAll(async () => {
    if (subscriberEmail) {
      await db
        .delete(schema.newsletterSubscribers)
        .where(eq(schema.newsletterSubscribers.email, subscriberEmail));
    }
    if (articleIds.length)
      await db
        .delete(schema.articles)
        .where(inArray(schema.articles.id, articleIds));
    if (faqIds.length)
      await db.delete(schema.faqs).where(inArray(schema.faqs.id, faqIds));
    if (pageIds.length)
      await db.delete(schema.pages).where(inArray(schema.pages.id, pageIds));
    if (mediaIds.length)
      await db
        .delete(schema.mediaAssets)
        .where(inArray(schema.mediaAssets.id, mediaIds));
    await pool.end();
  });

  describe("GET /api/public/articles", () => {
    it("lists only published and visible articles with summary fields", async () => {
      const res = await app.request("/api/public/articles?limit=100");
      expect(res.status).toBe(200);
      const body = (await res.json()) as {
        data: {
          items: Array<Record<string, unknown>>;
          page: number;
          limit: number;
          total: number;
          totalPages: number;
        };
      };
      expect(body.data.page).toBe(1);
      expect(body.data.limit).toBe(100);
      expect(body.data.total).toBeGreaterThanOrEqual(3);
      expect(body.data.totalPages).toBe(Math.ceil(body.data.total / 100));

      const slugs = body.data.items.map((item) => item.slug);
      expect(slugs).toContain(publishedSlug);
      expect(slugs).not.toContain(draftSlug);
      expect(slugs).not.toContain(hiddenSlug);

      const summary = body.data.items.find(
        (item) => item.slug === publishedSlug,
      );
      expect(summary).toEqual({
        id: publishedArticleId,
        slug: publishedSlug,
        title: "Published article",
        excerpt: "Published excerpt",
        imageUrl: expectedMediaUrl,
        imageAlt: "Published image",
        author: "Author A",
        category: "News",
        publishedAt: "2026-02-01T10:00:00.000Z",
        isTrending: true,
      });
    });

    it("defaults to page 1 and limit 9", async () => {
      const res = await app.request("/api/public/articles");
      expect(res.status).toBe(200);
      const body = (await res.json()) as {
        data: { page: number; limit: number; items: unknown[] };
      };
      expect(body.data.page).toBe(1);
      expect(body.data.limit).toBe(9);
      expect(body.data.items.length).toBeLessThanOrEqual(9);
    });

    it("orders by published date descending with nulls last", async () => {
      const res = await app.request("/api/public/articles?limit=100");
      const body = (await res.json()) as {
        data: { items: Array<{ slug: string }> };
      };
      const slugs = body.data.items.map((item) => item.slug);
      const newest = slugs.indexOf(publishedSlug);
      const older = slugs.indexOf(olderPublishedSlug);
      const withoutDate = slugs.indexOf(nullDateSlug);
      expect(newest).toBeGreaterThanOrEqual(0);
      expect(older).toBeGreaterThan(newest);
      expect(withoutDate).toBeGreaterThan(older);
    });

    it("rejects invalid pagination with 422", async () => {
      const res = await app.request("/api/public/articles?page=0");
      expect(res.status).toBe(422);
      const body = (await res.json()) as { error: { code: string } };
      expect(body.error.code).toBe("validation_error");
    });
  });

  describe("GET /api/public/articles?trending=true", () => {
    type TrendingBody = {
      data: {
        items: Array<{ slug: string; isTrending: boolean }>;
        limit: number;
      };
    };

    it("returns only trending articles ordered by sort order", async () => {
      const res = await app.request(
        "/api/public/articles?trending=true&limit=100",
      );
      expect(res.status).toBe(200);
      const body = (await res.json()) as TrendingBody;
      expect(body.data.items.every((item) => item.isTrending)).toBe(true);

      const slugs = body.data.items.map((item) => item.slug);
      expect(slugs).toContain(olderPublishedSlug);
      expect(slugs).toContain(publishedSlug);
      expect(slugs).not.toContain(nullDateSlug);
      expect(slugs.indexOf(olderPublishedSlug)).toBeLessThan(
        slugs.indexOf(publishedSlug),
      );
    });

    it("respects the limit", async () => {
      const res = await app.request(
        "/api/public/articles?trending=true&limit=1",
      );
      expect(res.status).toBe(200);
      const body = (await res.json()) as TrendingBody;
      expect(body.data.limit).toBe(1);
      expect(body.data.items).toHaveLength(1);
      expect(body.data.items[0].isTrending).toBe(true);
    });

    it("rejects an invalid trending value with 422", async () => {
      const res = await app.request("/api/public/articles?trending=yes");
      expect(res.status).toBe(422);
      const body = (await res.json()) as { error: { code: string } };
      expect(body.error.code).toBe("validation_error");
    });
  });

  describe("GET /api/public/articles/:slug", () => {
    it("returns a published article detail", async () => {
      const res = await app.request(`/api/public/articles/${publishedSlug}`);
      expect(res.status).toBe(200);
      const body = (await res.json()) as { data: Record<string, unknown> };
      expect(body.data).toMatchObject({
        id: publishedArticleId,
        slug: publishedSlug,
        bodyMd: "# Published body",
        metaTitle: "Meta published",
        metaDescription: "Meta description published",
        imageUrl: expectedMediaUrl,
      });
    });

    it("returns 404 for a draft article slug", async () => {
      const res = await app.request(`/api/public/articles/${draftSlug}`);
      expect(res.status).toBe(404);
      const body = (await res.json()) as { error: { code: string } };
      expect(body.error.code).toBe("not_found");
    });

    it("returns 404 for a published but hidden article slug", async () => {
      const res = await app.request(`/api/public/articles/${hiddenSlug}`);
      expect(res.status).toBe(404);
    });

    it("returns 404 for an unknown slug", async () => {
      const res = await app.request("/api/public/articles/does-not-exist");
      expect(res.status).toBe(404);
    });
  });

  describe("GET /api/public/pages/:slug", () => {
    it("returns a published page", async () => {
      const res = await app.request(`/api/public/pages/${publishedPageSlug}`);
      expect(res.status).toBe(200);
      const body = (await res.json()) as { data: Record<string, unknown> };
      expect(body.data).toMatchObject({
        slug: publishedPageSlug,
        title: "Published page",
        bodyMd: "Published page body",
        metaTitle: "Published page meta",
        metaDescription: "Published page description",
        ogImageUrl: null,
      });
    });

    it("returns 404 for a draft page slug", async () => {
      const res = await app.request(`/api/public/pages/${draftPageSlug}`);
      expect(res.status).toBe(404);
      const body = (await res.json()) as { error: { code: string } };
      expect(body.error.code).toBe("not_found");
    });
  });

  describe("GET /api/public/faqs", () => {
    it("lists only enabled faqs ordered by sort order", async () => {
      const res = await app.request("/api/public/faqs");
      expect(res.status).toBe(200);
      const body = (await res.json()) as {
        data: Array<{
          id: string;
          question: string;
          answer: string;
          imageUrl: string | null;
          defaultOpen: boolean;
        }>;
      };
      const questions = body.data.map((item) => item.question);
      expect(questions).toContain(enabledFaqEarly);
      expect(questions).toContain(enabledFaqLate);
      expect(questions).not.toContain(disabledFaq);
      expect(questions.indexOf(enabledFaqEarly)).toBeLessThan(
        questions.indexOf(enabledFaqLate),
      );
      expect(
        body.data.find((item) => item.question === enabledFaqEarly),
      ).toEqual({
        id: expect.any(String),
        question: enabledFaqEarly,
        answer: "Early answer",
        imageUrl: null,
        defaultOpen: false,
      });
    });
  });

  describe("GET /api/public/site", () => {
    it("returns every top-level public site section", async () => {
      const res = await app.request("/api/public/site");
      expect(res.status).toBe(200);
      const body = (await res.json()) as { data: Record<string, unknown> };
      for (const key of [
        "settings",
        "header",
        "hero",
        "trending",
        "faq",
        "footer",
      ]) {
        expect(body.data).toHaveProperty(key);
      }
      const data = body.data as {
        settings: { siteName: string; logoUrl: string | null };
        header: { navItems: unknown[]; visible: boolean };
        trending: { displayLimit: number };
        faq: { items: unknown[] };
        footer: { columns: unknown[]; socialLinks: unknown[] };
      };
      expect(typeof data.settings.siteName).toBe("string");
      expect(Array.isArray(data.header.navItems)).toBe(true);
      expect(typeof data.header.visible).toBe("boolean");
      expect(typeof data.trending.displayLimit).toBe("number");
      expect(Array.isArray(data.faq.items)).toBe(true);
      expect(Array.isArray(data.footer.columns)).toBe(true);
      expect(Array.isArray(data.footer.socialLinks)).toBe(true);
    });
  });

  describe("POST /api/public/newsletter", () => {
    const send = (email: string) =>
      app.request("/api/public/newsletter", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });

    it("always returns 201 and stores a duplicate email once", async () => {
      const first = await send(subscriberEmail);
      expect(first.status).toBe(201);
      expect(await first.json()).toEqual({ data: { subscribed: true } });

      const second = await send(subscriberEmail);
      expect(second.status).toBe(201);
      expect(await second.json()).toEqual({ data: { subscribed: true } });

      const rows = await db
        .select({ id: schema.newsletterSubscribers.id })
        .from(schema.newsletterSubscribers)
        .where(eq(schema.newsletterSubscribers.email, subscriberEmail));
      expect(rows).toHaveLength(1);
    });

    it("rejects an invalid email with 422", async () => {
      const res = await send("bukan-email");
      expect(res.status).toBe(422);
      const body = (await res.json()) as { error: { code: string } };
      expect(body.error.code).toBe("validation_error");
    });
  });
});
