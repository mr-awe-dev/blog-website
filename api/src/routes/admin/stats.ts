import { count, desc, eq, sql } from "drizzle-orm";
import { Hono } from "hono";
import { getDb } from "../../db/client";
import {
  articles,
  faqs,
  heroSlides,
  newsletterSubscribers,
  pages,
} from "../../db/schema";
import { ok } from "../../lib/http";
import { requireAdmin, type AdminEnv } from "../../middleware/require-admin";

export const adminStatsRoutes = new Hono<AdminEnv>();

adminStatsRoutes.use("*", requireAdmin);

adminStatsRoutes.get("/stats", async () => {
  const db = getDb();
  const [
    [articleCounts],
    [faqCounts],
    [heroSlideCounts],
    [pageCounts],
    [subscriberCounts],
  ] = await Promise.all([
    db
      .select({
        total: count(),
        published: sql<number>`count(*) filter (where ${articles.status} = 'published')`,
        draft: sql<number>`count(*) filter (where ${articles.status} = 'draft')`,
      })
      .from(articles),
    db.select({ value: count() }).from(faqs),
    db
      .select({ value: count() })
      .from(heroSlides)
      .where(eq(heroSlides.visible, true)),
    db.select({ value: count() }).from(pages),
    db.select({ value: count() }).from(newsletterSubscribers),
  ]);
  return ok({
    articlesTotal: Number(articleCounts?.total ?? 0),
    articlesPublished: Number(articleCounts?.published ?? 0),
    articlesDraft: Number(articleCounts?.draft ?? 0),
    faqsTotal: Number(faqCounts?.value ?? 0),
    heroSlidesActive: Number(heroSlideCounts?.value ?? 0),
    pagesTotal: Number(pageCounts?.value ?? 0),
    subscribersTotal: Number(subscriberCounts?.value ?? 0),
  });
});

adminStatsRoutes.get("/subscribers", async () => {
  const rows = await getDb()
    .select({
      id: newsletterSubscribers.id,
      email: newsletterSubscribers.email,
      createdAt: newsletterSubscribers.createdAt,
    })
    .from(newsletterSubscribers)
    .orderBy(desc(newsletterSubscribers.createdAt))
    .limit(100);
  return ok(rows);
});
