import { count, sql } from "drizzle-orm";
import { Hono } from "hono";
import { getDb } from "../db/client";
import { adminUsers } from "../db/schema";
import { apiError, ok } from "../lib/http";
import {
  requireAdmin,
  requireAuth,
  type AdminEnv,
} from "../middleware/require-admin";

const BOOTSTRAP_ADVISORY_LOCK_KEY = 72401001;

export const adminAuthRoutes = new Hono<AdminEnv>();

adminAuthRoutes.get("/bootstrap-status", async () => {
  const [{ value: adminCount }] = await getDb()
    .select({ value: count() })
    .from(adminUsers);
  return ok({ setupRequired: Number(adminCount) === 0 });
});

adminAuthRoutes.post("/bootstrap", requireAuth, async (c) => {
  const userId = c.get("userId");
  const promoted = await getDb().transaction(async (tx) => {
    await tx.execute(
      sql`select pg_advisory_xact_lock(${BOOTSTRAP_ADVISORY_LOCK_KEY})`,
    );
    const [{ value: adminCount }] = await tx
      .select({ value: count() })
      .from(adminUsers);
    if (Number(adminCount) > 0) return false;
    await tx.insert(adminUsers).values({ userId });
    return true;
  });
  if (!promoted)
    return apiError(
      c,
      409,
      "already_initialized",
      "Admin bootstrap already completed",
    );
  return c.json({ data: { promoted: true } }, 201);
});

adminAuthRoutes.get("/me", requireAdmin, (c) =>
  ok({ userId: c.get("userId") }),
);
