import { eq } from "drizzle-orm";
import type { PgColumn, PgTable } from "drizzle-orm/pg-core";
import { Hono, type Context } from "hono";
import type { z } from "zod";
import { getDb } from "../../db/client";
import {
  faqSettings,
  footerSettings,
  headerSettings,
  heroSettings,
  siteSettings,
  trendingSettings,
} from "../../db/schema";
import { apiError, ok } from "../../lib/http";
import { requireAdmin, type AdminEnv } from "../../middleware/require-admin";
import {
  faqSettingsSchema,
  footerSettingsSchema,
  headerSettingsSchema,
  heroSettingsSchema,
  siteSettingsSchema,
  trendingSettingsSchema,
} from "../../schemas";

type SingletonTable = PgTable & { id: PgColumn };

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

async function readSingleton(table: SingletonTable) {
  const [row] = await getDb()
    .select()
    .from(table)
    .where(eq(table.id, 1))
    .limit(1);
  return row ?? null;
}

async function writeSingleton(
  table: SingletonTable,
  values: Record<string, unknown>,
) {
  const row = { id: 1, ...values, updatedAt: new Date() };
  const [saved] = await getDb()
    .insert(table)
    .values(row)
    .onConflictDoUpdate({ target: table.id, set: row })
    .returning();
  return saved;
}

function registerSingleton(
  router: Hono<AdminEnv>,
  path: string,
  table: SingletonTable,
  schema: z.ZodType<Record<string, unknown>>,
) {
  router.get(path, async () => ok(await readSingleton(table)));

  router.put(path, async (c) => {
    const parsed = schema.safeParse(await c.req.json().catch(() => null));
    if (!parsed.success) return validationError(c, parsed.error);
    return ok(await writeSingleton(table, parsed.data));
  });
}

export const adminSettingsRoutes = new Hono<AdminEnv>();

adminSettingsRoutes.use("*", requireAdmin);

registerSingleton(
  adminSettingsRoutes,
  "/site",
  siteSettings,
  siteSettingsSchema,
);
registerSingleton(
  adminSettingsRoutes,
  "/header",
  headerSettings,
  headerSettingsSchema,
);
registerSingleton(
  adminSettingsRoutes,
  "/hero",
  heroSettings,
  heroSettingsSchema,
);
registerSingleton(
  adminSettingsRoutes,
  "/trending",
  trendingSettings,
  trendingSettingsSchema,
);
registerSingleton(adminSettingsRoutes, "/faq", faqSettings, faqSettingsSchema);
registerSingleton(
  adminSettingsRoutes,
  "/footer",
  footerSettings,
  footerSettingsSchema,
);
