import { asc, eq } from "drizzle-orm";
import { Hono, type Context } from "hono";
import { z } from "zod";
import { getDb } from "../../db/client";
import { pages } from "../../db/schema";
import { apiError, ok } from "../../lib/http";
import { requireAdmin, type AdminEnv } from "../../middleware/require-admin";
import { contentStatusSchema, pageInputSchema } from "../../schemas";

function validationError(c: Context, error: z.ZodError): Response {
  const fields = [
    ...new Set(error.issues.map((issue) => issue.path.join(".") || "body")),
  ];
  return apiError(
    c,
    422,
    "validation_error",
    `Invalid fields: ${fields.join(", ")}`,
  );
}

function validId(c: Context): string | null {
  const id = c.req.param("id") ?? "";
  return z.uuid().safeParse(id).success ? id : null;
}

const notFound = (c: Context) =>
  apiError(c, 404, "not_found", "Page not found");

const slugTaken = (c: Context) =>
  apiError(c, 409, "slug_taken", "Slug already exists");

function isUniqueViolation(error: unknown): boolean {
  let current: unknown = error;
  for (let depth = 0; current && depth < 3; depth += 1) {
    if (
      typeof current === "object" &&
      (current as { code?: unknown }).code === "23505"
    ) {
      return true;
    }
    current = (current as { cause?: unknown }).cause;
  }
  return false;
}

export const adminPageRoutes = new Hono<AdminEnv>();

adminPageRoutes.use("*", requireAdmin);

adminPageRoutes.get("/", async () => {
  const rows = await getDb()
    .select()
    .from(pages)
    .orderBy(asc(pages.sortOrder), asc(pages.createdAt));
  return ok(rows);
});

adminPageRoutes.post("/", async (c) => {
  const parsed = pageInputSchema.safeParse(
    await c.req.json().catch(() => null),
  );
  if (!parsed.success) return validationError(c, parsed.error);
  try {
    const [row] = await getDb().insert(pages).values(parsed.data).returning();
    return c.json({ data: row }, 201);
  } catch (error) {
    if (isUniqueViolation(error)) return slugTaken(c);
    throw error;
  }
});

adminPageRoutes.get("/:id", async (c) => {
  const id = validId(c);
  if (!id) return notFound(c);
  const [row] = await getDb()
    .select()
    .from(pages)
    .where(eq(pages.id, id))
    .limit(1);
  if (!row) return notFound(c);
  return ok(row);
});

adminPageRoutes.put("/:id", async (c) => {
  const id = validId(c);
  if (!id) return notFound(c);
  const parsed = pageInputSchema.safeParse(
    await c.req.json().catch(() => null),
  );
  if (!parsed.success) return validationError(c, parsed.error);
  try {
    const [row] = await getDb()
      .update(pages)
      .set({ ...parsed.data, updatedAt: new Date() })
      .where(eq(pages.id, id))
      .returning();
    if (!row) return notFound(c);
    return ok(row);
  } catch (error) {
    if (isUniqueViolation(error)) return slugTaken(c);
    throw error;
  }
});

adminPageRoutes.patch("/:id/status", async (c) => {
  const id = validId(c);
  if (!id) return notFound(c);
  const parsed = contentStatusSchema.safeParse(
    await c.req.json().catch(() => null),
  );
  if (!parsed.success) return validationError(c, parsed.error);
  const [row] = await getDb()
    .update(pages)
    .set({ status: parsed.data.status, updatedAt: new Date() })
    .where(eq(pages.id, id))
    .returning();
  if (!row) return notFound(c);
  return ok(row);
});

adminPageRoutes.delete("/:id", async (c) => {
  const id = validId(c);
  if (!id) return notFound(c);
  const [row] = await getDb().delete(pages).where(eq(pages.id, id)).returning();
  if (!row) return notFound(c);
  return c.body(null, 204);
});
