import { randomUUID } from "node:crypto";
import { inArray } from "drizzle-orm";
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

type Stats = {
  articlesTotal: number;
  articlesPublished: number;
  articlesDraft: number;
  faqsTotal: number;
  heroSlidesActive: number;
  pagesTotal: number;
  subscribersTotal: number;
};

type SubscriberRow = { id: string; email: string; createdAt: string };

describe.skipIf(!testDatabaseUrl)("admin stats and subscribers", () => {
  const adminId = `test-admin-${randomUUID().slice(0, 8)}`;
  const pool = new Pool({ connectionString: testDatabaseUrl });
  const db = drizzle(pool, { schema });
  const createdMediaIds: string[] = [];
  const createdArticleIds: string[] = [];
  const createdFaqIds: string[] = [];
  const createdHeroSlideIds: string[] = [];
  const createdPageIds: string[] = [];
  const createdSubscriberIds: string[] = [];
  let mediaId = "";

  const authHeaders = { Authorization: "Bearer admin-token" };
  const unique = () => randomUUID().slice(0, 8);

  const getStats = async (): Promise<Stats> => {
    const res = await app.request("/api/admin/stats", { headers: authHeaders });
    expect(res.status).toBe(200);
    return ((await res.json()) as { data: Stats }).data;
  };

  const getSubscribers = async (): Promise<SubscriberRow[]> => {
    const res = await app.request("/api/admin/subscribers", {
      headers: authHeaders,
    });
    expect(res.status).toBe(200);
    return ((await res.json()) as { data: SubscriberRow[] }).data;
  };

  const insertArticle = async (status: "draft" | "published") => {
    const [row] = await db
      .insert(schema.articles)
      .values({
        slug: `stats-${unique()}`,
        title: "Artikel stats",
        thumbnailMediaId: mediaId,
        status,
      })
      .returning({ id: schema.articles.id });
    createdArticleIds.push(row.id);
  };

  beforeAll(async () => {
    const [media] = await db
      .insert(schema.mediaAssets)
      .values({
        bucket: "media",
        objectKey: `test/${unique()}.png`,
        alt: "Test image",
        mimeType: "image/png",
        sizeBytes: 128,
      })
      .returning({ id: schema.mediaAssets.id });
    mediaId = media.id;
    createdMediaIds.push(media.id);

    await db
      .insert(schema.adminUsers)
      .values({ userId: adminId })
      .onConflictDoNothing();
  });

  afterAll(async () => {
    if (createdArticleIds.length > 0) {
      await db
        .delete(schema.articles)
        .where(inArray(schema.articles.id, createdArticleIds));
    }
    if (createdFaqIds.length > 0) {
      await db
        .delete(schema.faqs)
        .where(inArray(schema.faqs.id, createdFaqIds));
    }
    if (createdHeroSlideIds.length > 0) {
      await db
        .delete(schema.heroSlides)
        .where(inArray(schema.heroSlides.id, createdHeroSlideIds));
    }
    if (createdPageIds.length > 0) {
      await db
        .delete(schema.pages)
        .where(inArray(schema.pages.id, createdPageIds));
    }
    if (createdSubscriberIds.length > 0) {
      await db
        .delete(schema.newsletterSubscribers)
        .where(inArray(schema.newsletterSubscribers.id, createdSubscriberIds));
    }
    if (createdMediaIds.length > 0) {
      await db
        .delete(schema.mediaAssets)
        .where(inArray(schema.mediaAssets.id, createdMediaIds));
    }
    await db
      .delete(schema.adminUsers)
      .where(inArray(schema.adminUsers.userId, [adminId]));
    await pool.end();
  });

  beforeEach(() => {
    vi.mocked(verifyToken).mockResolvedValue({ sub: adminId });
  });

  it(
    "counts content and subscribers from the real tables",
    { retry: 3, timeout: 20000 },
    async () => {
      const before = await getStats();

      await insertArticle("published");
      await insertArticle("published");
      await insertArticle("draft");
      const faqRows = await db
        .insert(schema.faqs)
        .values([
          { question: "Pertanyaan satu?", answer: "Jawaban satu" },
          { question: "Pertanyaan dua?", answer: "Jawaban dua" },
        ])
        .returning({ id: schema.faqs.id });
      createdFaqIds.push(...faqRows.map((row) => row.id));
      const heroRows = await db
        .insert(schema.heroSlides)
        .values([
          { mediaId, alt: "Slide tampil", visible: true },
          { mediaId, alt: "Slide sembunyi", visible: false },
        ])
        .returning({ id: schema.heroSlides.id });
      createdHeroSlideIds.push(...heroRows.map((row) => row.id));
      const pageRows = await db
        .insert(schema.pages)
        .values({ slug: `stats-${unique()}`, title: "Halaman stats" })
        .returning({ id: schema.pages.id });
      createdPageIds.push(...pageRows.map((row) => row.id));
      const subscriberRows = await db
        .insert(schema.newsletterSubscribers)
        .values([
          { email: `stats-a-${unique()}@example.com` },
          { email: `stats-b-${unique()}@example.com` },
        ])
        .returning({ id: schema.newsletterSubscribers.id });
      createdSubscriberIds.push(...subscriberRows.map((row) => row.id));

      const after = await getStats();

      expect(after).toEqual({
        articlesTotal: before.articlesTotal + 3,
        articlesPublished: before.articlesPublished + 2,
        articlesDraft: before.articlesDraft + 1,
        faqsTotal: before.faqsTotal + 2,
        heroSlidesActive: before.heroSlidesActive + 1,
        pagesTotal: before.pagesTotal + 1,
        subscribersTotal: before.subscribersTotal + 2,
      });
    },
  );

  it("lists the newest subscribers first, limited to 100", async () => {
    const base = Date.now();
    const emails = Array.from(
      { length: 101 },
      (_, index) => `stats-list-${unique()}-${index}@example.com`,
    );
    const rows = await db
      .insert(schema.newsletterSubscribers)
      .values(
        emails.map((email, index) => ({
          email,
          createdAt: new Date(base + index * 1000),
        })),
      )
      .returning({ id: schema.newsletterSubscribers.id });
    createdSubscriberIds.push(...rows.map((row) => row.id));

    const subscribers = await getSubscribers();

    expect(subscribers).toHaveLength(100);
    expect(subscribers[0]?.email).toBe(emails[100]);
    expect(subscribers.map((row) => row.email)).not.toContain(emails[0]);
    const emailPositions = subscribers
      .map((row) => emails.indexOf(row.email))
      .filter((index) => index !== -1);
    expect(emailPositions).toEqual(
      emailPositions.slice().sort((a, b) => b - a),
    );
    expect(
      subscribers.every(
        (row) => Object.keys(row).sort().join(",") === "createdAt,email,id",
      ),
    ).toBe(true);
  });

  it("requires authentication", async () => {
    const stats = await app.request("/api/admin/stats");
    expect(stats.status).toBe(401);
    expect(await stats.json()).toMatchObject({
      error: { code: "unauthorized" },
    });

    const subscribers = await app.request("/api/admin/subscribers");
    expect(subscribers.status).toBe(401);
    expect(await subscribers.json()).toMatchObject({
      error: { code: "unauthorized" },
    });
  });
});
