import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { verifyToken } from "../auth/verify";
import { resetEnvCache } from "../env";
import app from "../index";

const fake = vi.hoisted(() => {
  const adminIds = new Set<string>();
  const events: string[] = [];

  type Row = Record<string, unknown>;

  type FakeQuery = {
    where: (condition: unknown) => FakeQuery;
    limit: (limit: number) => Promise<Row[]>;
    then: (
      resolve?: (value: Row[]) => unknown,
      reject?: (reason: unknown) => unknown,
    ) => Promise<unknown>;
  };

  function isSqlChunk(chunk: unknown): chunk is { queryChunks: unknown[] } {
    return (
      Boolean(chunk) &&
      typeof chunk === "object" &&
      Array.isArray((chunk as { queryChunks?: unknown }).queryChunks)
    );
  }

  function chunkText(chunk: unknown): string {
    if (typeof chunk === "string") return chunk;
    if (Array.isArray(chunk)) return chunk.map(chunkText).join("");
    if (!chunk || typeof chunk !== "object") return "";
    const record = chunk as { queryChunks?: unknown[]; value?: unknown };
    if (Array.isArray(record.queryChunks)) {
      return record.queryChunks.map(chunkText).join("");
    }
    if (Array.isArray(record.value))
      return record.value.map(chunkText).join("");
    return typeof record.value === "string" ? record.value : "";
  }

  function extractParamValues(condition: unknown): unknown[] {
    const values: unknown[] = [];
    const walk = (chunk: unknown) => {
      if (!chunk || typeof chunk !== "object") return;
      const record = chunk as {
        queryChunks?: unknown[];
        value?: unknown;
        constructor?: { name?: string };
      };
      if (record.constructor?.name === "Param") {
        values.push(record.value);
        return;
      }
      if (Array.isArray(record.queryChunks)) record.queryChunks.forEach(walk);
    };
    walk(condition);
    return values;
  }

  function createFakeDb(adminUsers: { userId: { name: string } }) {
    const rows = (): Row[] => [...adminIds].map((id) => ({ user_id: id }));

    const isCountExpression = (expression: unknown) =>
      isSqlChunk(expression) && chunkText(expression).includes("count(");

    const project = (
      fields: Record<string, unknown>,
      row: Row | undefined,
      total: number,
    ) => {
      const result: Row = {};
      for (const [key, expression] of Object.entries(fields)) {
        if (isSqlChunk(expression)) {
          if (!isCountExpression(expression)) {
            throw new Error(
              `fake db: unsupported expression "${chunkText(expression)}"`,
            );
          }
          result[key] = String(total);
        } else {
          result[key] = row?.[(expression as { name: string }).name] ?? null;
        }
      }
      return result;
    };

    const runSelect = (
      fields: Record<string, unknown>,
      table: unknown,
      condition?: unknown,
      limit?: number,
    ): Row[] => {
      if (table !== adminUsers) throw new Error("fake db: unknown table");
      events.push("select");
      const matched =
        condition === undefined
          ? rows()
          : rows().filter((row) =>
              extractParamValues(condition).every(
                (value) => row.user_id === value,
              ),
            );
      if (Object.values(fields).some(isCountExpression)) {
        return [project(fields, undefined, matched.length)];
      }
      const limited = limit === undefined ? matched : matched.slice(0, limit);
      return limited.map((row) => project(fields, row, matched.length));
    };

    const select = (fields: Record<string, unknown>) => ({
      from: (table: unknown): FakeQuery => {
        const build = (condition?: unknown): FakeQuery => ({
          where: (next: unknown) => build(next),
          limit: (limit: number) =>
            Promise.resolve(runSelect(fields, table, condition, limit)),
          then: (resolve?, reject?) =>
            Promise.resolve()
              .then(() => runSelect(fields, table, condition))
              .then(resolve, reject),
        });
        return build();
      },
    });

    const insert = (table: unknown) => ({
      values: (values: Record<string, unknown>) => {
        const record: Row = {};
        for (const [key, value] of Object.entries(values)) {
          const column = (
            table as Record<string, { name: string } | undefined>
          )[key];
          record[column?.name ?? key] = value;
        }
        adminIds.add(String(record.user_id));
        events.push("insert");
        return Promise.resolve();
      },
    });

    const execute = (query: unknown) => {
      events.push(
        chunkText(query).includes("pg_advisory_xact_lock") ? "lock" : "execute",
      );
      return Promise.resolve([]);
    };

    const transaction = async <T>(
      callback: (tx: {
        select: typeof select;
        insert: typeof insert;
        execute: typeof execute;
      }) => Promise<T>,
    ): Promise<T> => {
      events.push("begin");
      const snapshot = new Set(adminIds);
      try {
        const result = await callback({ select, insert, execute });
        events.push("commit");
        return result;
      } catch (error) {
        adminIds.clear();
        snapshot.forEach((id) => adminIds.add(id));
        events.push("rollback");
        throw error;
      }
    };

    return { select, insert, execute, transaction };
  }

  return { adminIds, events, createFakeDb };
});

vi.mock("../auth/verify", () => ({
  verifyToken: vi.fn(),
}));

vi.mock("../db/client", async () => {
  const { adminUsers } = await import("../db/schema");
  return { getDb: () => fake.createFakeDb(adminUsers) };
});

const bearer = (token: string) => ({ Authorization: `Bearer ${token}` });

beforeEach(() => {
  fake.adminIds.clear();
  fake.events.length = 0;
  vi.mocked(verifyToken).mockReset();
  vi.stubEnv("DATABASE_URL", "postgres://test:test@localhost:5432/test");
  vi.stubEnv("NEON_AUTH_BASE_URL", "http://localhost:3000/auth");
  vi.stubEnv(
    "NEON_AUTH_JWKS_URL",
    "http://localhost:3000/auth/.well-known/jwks.json",
  );
  resetEnvCache();
});

afterEach(() => {
  vi.unstubAllEnvs();
  resetEnvCache();
});

describe("GET /api/admin/me", () => {
  it("returns 401 without an Authorization header", async () => {
    const res = await app.request("/api/admin/me");
    expect(res.status).toBe(401);
    expect(await res.json()).toMatchObject({ error: { code: "unauthorized" } });
  });

  it("returns 401 when the token is invalid", async () => {
    vi.mocked(verifyToken).mockResolvedValue(null);
    const res = await app.request("/api/admin/me", {
      headers: bearer("bad-token"),
    });
    expect(res.status).toBe(401);
    expect(await res.json()).toMatchObject({ error: { code: "unauthorized" } });
  });

  it("returns 403 for a valid token that is not an admin", async () => {
    vi.mocked(verifyToken).mockResolvedValue({ sub: "u2" });
    fake.adminIds.add("u1");
    const res = await app.request("/api/admin/me", {
      headers: bearer("valid-token"),
    });
    expect(res.status).toBe(403);
    expect(await res.json()).toMatchObject({ error: { code: "forbidden" } });
  });

  it("returns the user id for an admin token", async () => {
    vi.mocked(verifyToken).mockResolvedValue({ sub: "u1" });
    fake.adminIds.add("u1");
    const res = await app.request("/api/admin/me", {
      headers: bearer("valid-token"),
    });
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ data: { userId: "u1" } });
  });
});

describe("GET /api/admin/bootstrap-status", () => {
  it("reports setupRequired true when no admin exists", async () => {
    const res = await app.request("/api/admin/bootstrap-status");
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ data: { setupRequired: true } });
  });

  it("reports setupRequired false when an admin exists", async () => {
    fake.adminIds.add("u1");
    const res = await app.request("/api/admin/bootstrap-status");
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ data: { setupRequired: false } });
  });
});

describe("POST /api/admin/bootstrap", () => {
  it("returns 401 without a token", async () => {
    const res = await app.request("/api/admin/bootstrap", { method: "POST" });
    expect(res.status).toBe(401);
  });

  it("promotes the first user under an advisory lock and stores them as admin", async () => {
    vi.mocked(verifyToken).mockResolvedValue({ sub: "u1" });
    const res = await app.request("/api/admin/bootstrap", {
      method: "POST",
      headers: bearer("valid-token"),
    });
    expect(res.status).toBe(201);
    expect(await res.json()).toEqual({ data: { promoted: true } });
    expect(fake.adminIds.has("u1")).toBe(true);
    expect(fake.events).toEqual([
      "begin",
      "lock",
      "select",
      "insert",
      "commit",
    ]);
  });

  it("returns 409 when an admin already exists and does not add another", async () => {
    vi.mocked(verifyToken).mockResolvedValue({ sub: "u2" });
    fake.adminIds.add("u1");
    const res = await app.request("/api/admin/bootstrap", {
      method: "POST",
      headers: bearer("valid-token"),
    });
    expect(res.status).toBe(409);
    expect(await res.json()).toMatchObject({
      error: { code: "already_initialized" },
    });
    expect(fake.adminIds.has("u2")).toBe(false);
    expect(fake.events).toEqual(["begin", "lock", "select", "commit"]);
  });
});
