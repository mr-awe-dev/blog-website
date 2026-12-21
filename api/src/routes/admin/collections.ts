import { asc, eq, max } from "drizzle-orm";
import type { PgColumn, PgTable } from "drizzle-orm/pg-core";
import { Hono, type Context } from "hono";
import { z } from "zod";
import { getDb } from "../../db/client";
import {
  faqs,
  footerColumns,
  footerLinks,
  heroSlides,
  navigationItems,
  socialLinks,
} from "../../db/schema";
import { apiError, ok } from "../../lib/http";
import { requireAdmin, type AdminEnv } from "../../middleware/require-admin";
import {
  enabledStatusSchema,
  faqSchema,
  footerColumnSchema,
  footerLinkSchema,
  heroSlideSchema,
  navigationItemSchema,
  reorderSchema,
  socialLinkSchema,
  visibleStatusSchema,
} from "../../schemas";
import {
  ReorderMismatchError,
  reorderCollection,
} from "../../services/reorder";

type CollectionTable = PgTable & {
  id: PgColumn;
  sortOrder: PgColumn;
  createdAt: PgColumn;
  updatedAt: PgColumn;
};

type CollectionConfig = {
  table: CollectionTable;
  schema: z.ZodType<Record<string, unknown>>;
  statusSchema?: z.ZodType<Record<string, unknown>>;
};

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
  apiError(c, 404, "not_found", "Item not found");

function registerCollection(
  router: Hono<AdminEnv>,
  path: string,
  config: CollectionConfig,
) {
  const { table, schema, statusSchema } = config;

  router.get(`/${path}`, async () => {
    const rows = await getDb()
      .select()
      .from(table)
      .orderBy(asc(table.sortOrder), asc(table.createdAt));
    return ok(rows);
  });

  router.post(`/${path}`, async (c) => {
    const parsed = schema.safeParse(await c.req.json().catch(() => null));
    if (!parsed.success) return validationError(c, parsed.error);
    const [{ value }] = await getDb()
      .select({ value: max(table.sortOrder) })
      .from(table);
    const [row] = await getDb()
      .insert(table)
      .values({ ...parsed.data, sortOrder: Number(value ?? -1) + 1 })
      .returning();
    return c.json({ data: row }, 201);
  });

  router.put(`/${path}/order`, async (c) => {
    const parsed = reorderSchema.safeParse(
      await c.req.json().catch(() => null),
    );
    if (!parsed.success) return validationError(c, parsed.error);
    try {
      await reorderCollection(getDb(), table, parsed.data.ids);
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

  router.put(`/${path}/:id`, async (c) => {
    const id = validId(c);
    if (!id) return notFound(c);
    const parsed = schema.safeParse(await c.req.json().catch(() => null));
    if (!parsed.success) return validationError(c, parsed.error);
    const [row] = await getDb()
      .update(table)
      .set({ ...parsed.data, updatedAt: new Date() })
      .where(eq(table.id, id))
      .returning();
    if (!row) return notFound(c);
    return ok(row);
  });

  if (statusSchema) {
    router.patch(`/${path}/:id/status`, async (c) => {
      const id = validId(c);
      if (!id) return notFound(c);
      const parsed = statusSchema.safeParse(
        await c.req.json().catch(() => null),
      );
      if (!parsed.success) return validationError(c, parsed.error);
      const [row] = await getDb()
        .update(table)
        .set({ ...parsed.data, updatedAt: new Date() })
        .where(eq(table.id, id))
        .returning();
      if (!row) return notFound(c);
      return ok(row);
    });
  }

  router.delete(`/${path}/:id`, async (c) => {
    const id = validId(c);
    if (!id) return notFound(c);
    const [row] = await getDb()
      .delete(table)
      .where(eq(table.id, id))
      .returning();
    if (!row) return notFound(c);
    return c.body(null, 204);
  });
}

export const adminCollectionRoutes = new Hono<AdminEnv>();

adminCollectionRoutes.use("*", requireAdmin);

registerCollection(adminCollectionRoutes, "social-links", {
  table: socialLinks,
  schema: socialLinkSchema,
  statusSchema: visibleStatusSchema,
});
registerCollection(adminCollectionRoutes, "navigation", {
  table: navigationItems,
  schema: navigationItemSchema,
  statusSchema: visibleStatusSchema,
});
registerCollection(adminCollectionRoutes, "hero-slides", {
  table: heroSlides,
  schema: heroSlideSchema,
  statusSchema: visibleStatusSchema,
});
registerCollection(adminCollectionRoutes, "faqs", {
  table: faqs,
  schema: faqSchema,
  statusSchema: enabledStatusSchema,
});
registerCollection(adminCollectionRoutes, "footer-columns", {
  table: footerColumns,
  schema: footerColumnSchema,
});
registerCollection(adminCollectionRoutes, "footer-links", {
  table: footerLinks,
  schema: footerLinkSchema,
  statusSchema: visibleStatusSchema,
});
