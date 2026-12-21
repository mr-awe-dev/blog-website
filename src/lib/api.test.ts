import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const { tokenMock } = vi.hoisted(() => ({ tokenMock: vi.fn() }));

vi.mock("./auth-client", () => ({
  authClient: { token: tokenMock },
}));

import {
  API_BASE,
  AdminUnauthorizedError,
  adminFetch,
  apiGet,
  apiSend,
  getAuthToken,
} from "./api";

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

const fetchMock = vi.fn();

beforeEach(() => {
  fetchMock.mockReset();
  tokenMock.mockReset();
  vi.stubGlobal("fetch", fetchMock);
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

describe("apiGet", () => {
  it("returns the data field of the response envelope", async () => {
    fetchMock.mockResolvedValue(jsonResponse({ data: { brandName: "Agrob" } }));

    await expect(
      apiGet<{ brandName: string }>("/api/public/site"),
    ).resolves.toEqual({ brandName: "Agrob" });
    expect(fetchMock.mock.calls[0][0]).toBe(`${API_BASE}/api/public/site`);
  });

  it("throws the server message from the error envelope", async () => {
    fetchMock.mockResolvedValue(
      jsonResponse(
        { error: { code: "not_found", message: "Page not found" } },
        404,
      ),
    );

    await expect(apiGet("/api/public/pages/missing")).rejects.toThrow(
      "Page not found",
    );
  });
});

describe("apiSend", () => {
  it("sends the method and JSON body and returns the data field", async () => {
    fetchMock.mockResolvedValue(jsonResponse({ data: { id: "article-1" } }));

    await expect(
      apiSend<{ id: string }>("/api/admin/articles", {
        method: "POST",
        body: { title: "Hello" },
      }),
    ).resolves.toEqual({ id: "article-1" });

    const init = fetchMock.mock.calls[0][1] as RequestInit;
    expect(init.method).toBe("POST");
    expect(init.body).toBe(JSON.stringify({ title: "Hello" }));
    expect(new Headers(init.headers).get("Content-Type")).toBe(
      "application/json",
    );
  });

  it("resolves to undefined for a 204 empty-body response", async () => {
    fetchMock.mockResolvedValue(new Response(null, { status: 204 }));

    await expect(
      apiSend("/api/admin/articles/article-1", { method: "DELETE" }),
    ).resolves.toBeUndefined();
  });

  it("resolves to undefined for an empty 200 body", async () => {
    fetchMock.mockResolvedValue(new Response("", { status: 200 }));

    await expect(apiGet("/api/public/site")).resolves.toBeUndefined();
  });
});

describe("error handling", () => {
  it("falls back to the status text when the error body is not JSON", async () => {
    fetchMock.mockResolvedValue(
      new Response("oops", {
        status: 500,
        statusText: "Internal Server Error",
      }),
    );

    await expect(apiGet("/api/public/site")).rejects.toThrow(
      "Internal Server Error",
    );
  });
});

describe("getAuthToken", () => {
  it("returns the token from the auth client", async () => {
    tokenMock.mockResolvedValue({ data: { token: "jwt-token" } });

    await expect(getAuthToken()).resolves.toBe("jwt-token");
  });

  it("returns null when there is no token", async () => {
    tokenMock.mockResolvedValue({ data: null });

    await expect(getAuthToken()).resolves.toBeNull();
  });

  it("returns null when the auth client throws", async () => {
    tokenMock.mockRejectedValue(new Error("network down"));

    await expect(getAuthToken()).resolves.toBeNull();
  });
});

describe("adminFetch", () => {
  it("adds the bearer token and returns the data field", async () => {
    tokenMock.mockResolvedValue({ data: { token: "jwt-token" } });
    fetchMock.mockResolvedValue(jsonResponse({ data: { userId: "user-1" } }));

    await expect(adminFetch("/api/admin/me")).resolves.toEqual({
      userId: "user-1",
    });

    const init = fetchMock.mock.calls[0][1] as RequestInit;
    expect(new Headers(init.headers).get("Authorization")).toBe(
      "Bearer jwt-token",
    );
  });

  it("throws AdminUnauthorizedError on a 401 response", async () => {
    tokenMock.mockResolvedValue({ data: { token: "expired-token" } });
    fetchMock.mockResolvedValue(
      jsonResponse(
        {
          error: { code: "unauthorized", message: "Invalid or expired token" },
        },
        401,
      ),
    );

    const request = adminFetch("/api/admin/me");

    await expect(request).rejects.toBeInstanceOf(AdminUnauthorizedError);
    await expect(request).rejects.toThrow("Invalid or expired token");
  });
});

describe("API_BASE", () => {
  it("reads VITE_API_BASE_URL and strips a trailing slash", async () => {
    vi.stubEnv("VITE_API_BASE_URL", "https://api.example.com/");
    vi.resetModules();

    const { API_BASE: stubbedBase } = await import("./api");

    expect(stubbedBase).toBe("https://api.example.com");
  });
});
