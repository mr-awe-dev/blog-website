import { eq } from "drizzle-orm";
import type { Context, MiddlewareHandler } from "hono";
import { verifyToken } from "../auth/verify";
import { getDb } from "../db/client";
import { adminUsers } from "../db/schema";
import { apiError } from "../lib/http";

export type AdminEnv = { Variables: { userId: string } };

function bearerToken(header: string | undefined): string | null {
  if (!header) return null;
  const [scheme, token] = header.split(" ");
  if (!scheme || scheme.toLowerCase() !== "bearer" || !token) return null;
  return token;
}

async function resolveUserId(c: Context<AdminEnv>): Promise<string | Response> {
  const token = bearerToken(c.req.header("Authorization"));
  if (!token) return apiError(c, 401, "unauthorized", "Missing bearer token");
  const payload = await verifyToken(token);
  if (!payload)
    return apiError(c, 401, "unauthorized", "Invalid or expired token");
  return payload.sub;
}

export const requireAuth: MiddlewareHandler<AdminEnv> = async (c, next) => {
  const userId = await resolveUserId(c);
  if (userId instanceof Response) return userId;
  c.set("userId", userId);
  await next();
};

export const requireAdmin: MiddlewareHandler<AdminEnv> = async (c, next) => {
  const userId = await resolveUserId(c);
  if (userId instanceof Response) return userId;
  const rows = await getDb()
    .select({ userId: adminUsers.userId })
    .from(adminUsers)
    .where(eq(adminUsers.userId, userId))
    .limit(1);
  if (rows.length === 0)
    return apiError(c, 403, "forbidden", "Admin access required");
  c.set("userId", userId);
  await next();
};
