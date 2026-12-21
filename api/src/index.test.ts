import { beforeEach, describe, expect, it, vi } from "vitest";
import { resetEnvCache } from "./env";
import app from "./index";

vi.mock("./db/client", () => ({ getDb: vi.fn() }));

beforeEach(() => {
  process.env.DATABASE_URL = "postgres://test:test@localhost:5432/test";
  process.env.NEON_AUTH_BASE_URL = "http://localhost:3000/auth";
  process.env.NEON_AUTH_JWKS_URL =
    "http://localhost:3000/auth/.well-known/jwks.json";
  delete process.env.ALLOWED_ORIGINS;
  delete process.env.MEDIA_BUCKET;
  resetEnvCache();
});

describe("app", () => {
  it("returns health payload", async () => {
    const res = await app.request("/api/health");
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ data: { ok: true } });
  });
  it("returns JSON 404 envelope for unknown routes", async () => {
    const res = await app.request("/api/nope");
    expect(res.status).toBe(404);
    expect(await res.json()).toEqual({
      error: { code: "not_found", message: "Route not found" },
    });
  });
  it("echoes CORS origin only for allowed origins", async () => {
    process.env.ALLOWED_ORIGINS = "http://localhost:5173";
    const okRes = await app.request("/api/health", {
      headers: { Origin: "http://localhost:5173" },
    });
    expect(okRes.headers.get("access-control-allow-origin")).toBe(
      "http://localhost:5173",
    );
    const bad = await app.request("/api/health", {
      headers: { Origin: "https://evil.example" },
    });
    expect(bad.headers.get("access-control-allow-origin")).toBeNull();
  });
});
