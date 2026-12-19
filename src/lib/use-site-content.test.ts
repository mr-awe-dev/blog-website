// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { renderHook, waitFor } from "@testing-library/react";
import { defaultSiteContent } from "../content/defaults";
import { useSiteContent } from "./use-site-content";

vi.mock("./auth-client", () => ({
  authClient: { token: vi.fn() },
}));

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

const fetchMock = vi.fn();

beforeEach(() => {
  fetchMock.mockReset();
  vi.stubGlobal("fetch", fetchMock);
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("useSiteContent", () => {
  it("returns the content from the API", async () => {
    const apiContent = {
      ...defaultSiteContent,
      settings: { ...defaultSiteContent.settings, brandName: "Agrob CMS" },
    };
    fetchMock.mockResolvedValue(jsonResponse({ data: apiContent }));

    const { result } = renderHook(() => useSiteContent());

    expect(result.current.isLoading).toBe(true);

    await waitFor(() => expect(result.current.isLoading).toBe(false));

    expect(result.current.content.settings.brandName).toBe("Agrob CMS");
    expect(result.current.isFallback).toBe(false);
  });

  it("falls back to the defaults when the request rejects", async () => {
    fetchMock.mockRejectedValue(new Error("network down"));

    const { result } = renderHook(() => useSiteContent());

    await waitFor(() => expect(result.current.isLoading).toBe(false));

    expect(result.current.content).toBe(defaultSiteContent);
    expect(result.current.isFallback).toBe(true);
  });

  it("falls back to the defaults when the API returns an empty result", async () => {
    fetchMock.mockResolvedValue(new Response("", { status: 200 }));

    const { result } = renderHook(() => useSiteContent());

    await waitFor(() => expect(result.current.isLoading).toBe(false));

    expect(result.current.content).toBe(defaultSiteContent);
    expect(result.current.isFallback).toBe(true);
  });
});
