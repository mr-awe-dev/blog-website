import { randomUUID } from "node:crypto";
import { eq, inArray } from "drizzle-orm";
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

type NavItem = {
  id: string;
  label: string;
  href: string;
  isExternal: boolean;
  sortOrder: number;
  visible: boolean;
};

describe.skipIf(!testDatabaseUrl)("admin collection endpoints", () => {
  const adminId = `test-admin-${randomUUID().slice(0, 8)}`;
  const pool = new Pool({ connectionString: testDatabaseUrl });
  const db = drizzle(pool, { schema });
  const createdIds: string[] = [];
  let navigationSnapshot: Array<{ id: string; sortOrder: number }> = [];

  const authHeaders = { Authorization: "Bearer admin-token" };
  const url = (path = "") => `/api/admin/navigation${path}`;

  const get = (path = "", headers: Record<string, string> = authHeaders) =>
    app.request(url(path), { headers });

  const send = (
    method: string,
    path: string,
    body: unknown,
    headers = authHeaders,
  ) =>
    app.request(url(path), {
      method,
      headers: { "Content-Type": "application/json", ...headers },
      body: JSON.stringify(body),
    });

  const post = (body: unknown) => send("POST", "", body);
  const put = (path: string, body: unknown) => send("PUT", path, body);
  const patch = (path: string, body: unknown) => send("PATCH", path, body);
  const del = (path: string) =>
    app.request(url(path), { method: "DELETE", headers: authHeaders });

  const listIds = async (): Promise<string[]> => {
    const res = await get();
    expect(res.status).toBe(200);
    const body = (await res.json()) as { data: NavItem[] };
    return body.data.map((item) => item.id);
  };

  beforeAll(async () => {
    await db
      .insert(schema.adminUsers)
      .values({ userId: adminId })
      .onConflictDoNothing();
    navigationSnapshot = await db
      .select({
        id: schema.navigationItems.id,
        sortOrder: schema.navigationItems.sortOrder,
      })
      .from(schema.navigationItems);
  });

  afterAll(async () => {
    if (createdIds.length > 0) {
      await db
        .delete(schema.navigationItems)
        .where(inArray(schema.navigationItems.id, createdIds));
    }
    for (const row of navigationSnapshot) {
      await db
        .update(schema.navigationItems)
        .set({ sortOrder: row.sortOrder })
        .where(eq(schema.navigationItems.id, row.id));
    }
    await db
      .delete(schema.adminUsers)
      .where(eq(schema.adminUsers.userId, adminId));
    await pool.end();
  });

  beforeEach(() => {
    vi.mocked(verifyToken).mockResolvedValue({ sub: adminId });
  });

  it("creates, lists, updates, toggles, reorders and deletes navigation items", async () => {
    const first = await post({
      label: "Tentang",
      href: "/tentang",
      isExternal: false,
      visible: true,
    });
    expect(first.status).toBe(201);
    const firstItem = ((await first.json()) as { data: NavItem }).data;
    createdIds.push(firstItem.id);
    expect(firstItem).toMatchObject({
      label: "Tentang",
      href: "/tentang",
      isExternal: false,
      visible: true,
    });

    const second = await post({
      label: "Blog",
      href: "https://example.com/blog",
      isExternal: true,
      visible: true,
    });
    expect(second.status).toBe(201);
    const secondItem = ((await second.json()) as { data: NavItem }).data;
    createdIds.push(secondItem.id);
    expect(secondItem.sortOrder).toBeGreaterThan(firstItem.sortOrder);

    const beforeReorder = await listIds();
    expect(beforeReorder.indexOf(firstItem.id)).toBeLessThan(
      beforeReorder.indexOf(secondItem.id),
    );

    const updated = await put(`/${firstItem.id}`, {
      label: "Tentang Kami",
      href: "/tentang-kami",
      isExternal: false,
      visible: true,
    });
    expect(updated.status).toBe(200);
    expect(((await updated.json()) as { data: NavItem }).data).toMatchObject({
      label: "Tentang Kami",
      href: "/tentang-kami",
    });

    const toggled = await patch(`/${firstItem.id}/status`, { visible: false });
    expect(toggled.status).toBe(200);
    expect(((await toggled.json()) as { data: NavItem }).data.visible).toBe(
      false,
    );

    const reversed = [...beforeReorder].reverse();
    const reorder = await put("/order", { ids: reversed });
    expect(reorder.status).toBe(200);
    expect(await listIds()).toEqual(reversed);

    expect((await del(`/${firstItem.id}`)).status).toBe(204);
    expect((await del(`/${secondItem.id}`)).status).toBe(204);

    const afterDelete = await listIds();
    expect(afterDelete).not.toContain(firstItem.id);
    expect(afterDelete).not.toContain(secondItem.id);
  });

  it("rejects an unsafe href with 422", async () => {
    const res = await post({
      label: "Jahat",
      href: "javascript:alert(1)",
      isExternal: false,
      visible: true,
    });
    expect(res.status).toBe(422);
    const body = (await res.json()) as {
      error: { code: string; message: string };
    };
    expect(body.error.code).toBe("validation_error");
    expect(body.error.message).toContain("href");
    expect(body.error.message).not.toContain("javascript");
  });

  it("rejects reorder payloads that are not exactly the existing ids", async () => {
    const temp = await post({
      label: "Sementara",
      href: "/sementara",
      isExternal: false,
      visible: true,
    });
    expect(temp.status).toBe(201);
    const tempId = ((await temp.json()) as { data: NavItem }).data.id;
    createdIds.push(tempId);

    const ids = await listIds();

    expect((await put("/order", { ids: [...ids, randomUUID()] })).status).toBe(
      422,
    );
    expect((await put("/order", { ids: ids.slice(1) })).status).toBe(422);
    expect((await put("/order", { ids: [...ids, ids[0]] })).status).toBe(422);
    expect(
      (await put("/order", { ids: [...ids.slice(1), "not-a-uuid"] })).status,
    ).toBe(422);

    expect((await del(`/${tempId}`)).status).toBe(204);
  });

  it("serves list endpoints for every collection and no status route for footer columns", async () => {
    for (const name of [
      "social-links",
      "navigation",
      "hero-slides",
      "faqs",
      "footer-columns",
      "footer-links",
    ]) {
      const res = await app.request(`/api/admin/${name}`, {
        headers: authHeaders,
      });
      expect(res.status, name).toBe(200);
    }

    const status = await app.request(
      `/api/admin/footer-columns/${randomUUID()}/status`,
      {
        method: "PATCH",
        headers: { "Content-Type": "application/json", ...authHeaders },
        body: JSON.stringify({ visible: false }),
      },
    );
    expect(status.status).toBe(404);
  });

  it("returns 404 when the item does not exist", async () => {
    const res = await del(`/${randomUUID()}`);
    expect(res.status).toBe(404);
    expect(await res.json()).toMatchObject({ error: { code: "not_found" } });
  });

  it("requires authentication", async () => {
    const res = await app.request("/api/admin/navigation");
    expect(res.status).toBe(401);
    expect(await res.json()).toMatchObject({ error: { code: "unauthorized" } });

    const order = await app.request("/api/admin/navigation/order", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ids: [] }),
    });
    expect(order.status).toBe(401);
  });
});
