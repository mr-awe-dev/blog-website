import { Hono } from "hono";
import { z } from "zod";
import { getDb } from "../db/client";
import { apiError, ok } from "../lib/http";
import {
  getPublishedArticleBySlug,
  getPublishedPageBySlug,
  getSiteContent,
  listEnabledFaqs,
  listPublishedArticles,
  subscribeNewsletter,
} from "../services/content";

const articlesQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(9),
  trending: z.enum(["true", "false"]).optional(),
});

const newsletterBodySchema = z.object({ email: z.email() });

export const publicRoutes = new Hono();

publicRoutes.get("/site", async () => ok(await getSiteContent(getDb())));

publicRoutes.get("/articles", async (c) => {
  const parsed = articlesQuerySchema.safeParse(c.req.query());
  if (!parsed.success) {
    return apiError(
      c,
      422,
      "validation_error",
      "Invalid pagination parameters",
    );
  }
  return ok(
    await listPublishedArticles(getDb(), parsed.data.page, parsed.data.limit, {
      trending: parsed.data.trending === "true",
    }),
  );
});

publicRoutes.get("/articles/:slug", async (c) => {
  const article = await getPublishedArticleBySlug(getDb(), c.req.param("slug"));
  if (!article) return apiError(c, 404, "not_found", "Article not found");
  return ok(article);
});

publicRoutes.get("/faqs", async () => ok(await listEnabledFaqs(getDb())));

publicRoutes.get("/pages/:slug", async (c) => {
  const page = await getPublishedPageBySlug(getDb(), c.req.param("slug"));
  if (!page) return apiError(c, 404, "not_found", "Page not found");
  return ok(page);
});

publicRoutes.post("/newsletter", async (c) => {
  const body = await c.req.json().catch(() => null);
  const parsed = newsletterBodySchema.safeParse(body);
  if (!parsed.success)
    return apiError(c, 422, "validation_error", "Invalid email address");
  await subscribeNewsletter(getDb(), parsed.data.email);
  return c.json({ data: { subscribed: true } }, 201);
});
