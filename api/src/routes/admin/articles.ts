import { asc, count, eq, max } from "drizzle-orm";
import { Hono, type Context } from "hono";
import { z } from "zod";
import { getDb } from "../../db/client";
import { articles } from "../../db/schema";
import { apiError, ok } from "../../lib/http";
import { requireAdmin, type AdminEnv } from "../../middleware/require-admin";
import {
  articleInputSchema,
  contentStatusEnum,
  contentStatusSchema,
  reorderSchema,
} from "../../schemas";
import { ReorderMismatchError, reorderCollection } from "../../services/reorder";

const listQuerySchema = z.object({
  status: z.preprocess(
    (value) => (value === "" ? undefined : value),
    contentStatusEnum.optional(),
  ),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});

function validationError(c: Context, error: z.ZodError): Response {
  const fields = [...new Set(error.issues.map((issue) => issue.path.join(".") || "body"))];
  return apiError(c, 422, "validation_error", `Invalid fields: ${fields.join(", ")}`);
}

function validId(c: Context): string | null {
  const id = c.req.param("id") ?? "";
  return z.uuid().safeParse(id).success ? id : null;
}

const notFound = (c: Context) => apiError(c, 404, "not_found", "Article not found");

const slugTaken = (c: Context) => apiError(c, 409, "slug_taken", "Slug already exists");

function isUniqueViolation(error: unknown): boolean {
  let current: unknown = error;
  for (let depth = 0; current && depth < 3; depth += 1) {
    if (typeof current === "object" && (current as { code?: unknown }).code === "23505") {
      return true;
    }
    current = (current as { cause?: unknown }).cause;
  }
  return false;
}

export const adminArticleRoutes = new Hono<AdminEnv>();

adminArticleRoutes.use("*", requireAdmin);

adminArticleRoutes.get("/", async (c) => {
  const parsed = listQuerySchema.safeParse(c.req.query());
  if (!parsed.success) return validationError(c, parsed.error);
  const { status, page, limit } = parsed.data;
  const where = status ? eq(articles.status, status) : undefined;
  const [rows, totalRows] = await Promise.all([
    getDb()
      .select()
      .from(articles)
      .where(where)
      .orderBy(asc(articles.sortOrder), asc(articles.createdAt))
      .limit(limit)
      .offset((page - 1) * limit),
    getDb().select({ value: count() }).from(articles).where(where),
  ]);
  const total = Number(totalRows[0]?.value ?? 0);
  return ok({ items: rows, page, limit, total, totalPages: Math.ceil(total / limit) });
});

adminArticleRoutes.post("/", async (c) => {
  const parsed = articleInputSchema.safeParse(await c.req.json().catch(() => null));
  if (!parsed.success) return validationError(c, parsed.error);
  if (!parsed.data.thumbnailMediaId) {
    return apiError(c, 422, "validation_error", "Invalid fields: thumbnailMediaId");
  }
  const values = {
    ...parsed.data,
    thumbnailMediaId: parsed.data.thumbnailMediaId,
    publishedAt: parsed.data.publishedAt ? new Date(parsed.data.publishedAt) : null,
  };
  const [{ value }] = await getDb().select({ value: max(articles.sortOrder) }).from(articles);
  try {
    const [row] = await getDb()
      .insert(articles)
      .values({ ...values, sortOrder: Number(value ?? -1) + 1 })
      .returning();
    return c.json({ data: row }, 201);
  } catch (error) {
    if (isUniqueViolation(error)) return slugTaken(c);
    throw error;
  }
});

adminArticleRoutes.put("/order", async (c) => {
  const parsed = reorderSchema.safeParse(await c.req.json().catch(() => null));
  if (!parsed.success) return validationError(c, parsed.error);
  try {
    await reorderCollection(getDb(), articles, parsed.data.ids);
  } catch (error) {
    if (error instanceof ReorderMismatchError) {
      return apiError(
        c,
        422,
        "invalid_order",
        "ids must match exactly the existing ids of the collection",
      );
    }
    throw error;
  }
  return ok({ ids: parsed.data.ids });
});

adminArticleRoutes.get("/:id", async (c) => {
  const id = validId(c);
  if (!id) return notFound(c);
  const [row] = await getDb().select().from(articles).where(eq(articles.id, id)).limit(1);
  if (!row) return notFound(c);
  return ok(row);
});

adminArticleRoutes.put("/:id", async (c) => {
  const id = validId(c);
  if (!id) return notFound(c);
  const parsed = articleInputSchema.safeParse(await c.req.json().catch(() => null));
  if (!parsed.success) return validationError(c, parsed.error);
  if (!parsed.data.thumbnailMediaId) {
    return apiError(c, 422, "validation_error", "Invalid fields: thumbnailMediaId");
  }
  const values = {
    ...parsed.data,
    thumbnailMediaId: parsed.data.thumbnailMediaId,
    publishedAt: parsed.data.publishedAt ? new Date(parsed.data.publishedAt) : null,
    updatedAt: new Date(),
  };
  try {
    const [row] = await getDb()
      .update(articles)
      .set(values)
      .where(eq(articles.id, id))
      .returning();
    if (!row) return notFound(c);
    return ok(row);
  } catch (error) {
    if (isUniqueViolation(error)) return slugTaken(c);
    throw error;
  }
});

adminArticleRoutes.patch("/:id/status", async (c) => {
  const id = validId(c);
  if (!id) return notFound(c);
  const parsed = contentStatusSchema.safeParse(await c.req.json().catch(() => null));
  if (!parsed.success) return validationError(c, parsed.error);
  const [existing] = await getDb().select().from(articles).where(eq(articles.id, id)).limit(1);
  if (!existing) return notFound(c);
  const publishedAt =
    parsed.data.status === "published" && !existing.publishedAt
      ? new Date()
      : existing.publishedAt;
  const [row] = await getDb()
    .update(articles)
    .set({ status: parsed.data.status, publishedAt, updatedAt: new Date() })
    .where(eq(articles.id, id))
    .returning();
  if (!row) return notFound(c);
  return ok(row);
});

adminArticleRoutes.delete("/:id", async (c) => {
  const id = validId(c);
  if (!id) return notFound(c);
  const [row] = await getDb().delete(articles).where(eq(articles.id, id)).returning();
  if (!row) return notFound(c);
  return c.body(null, 204);
});
