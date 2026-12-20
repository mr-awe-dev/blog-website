import { afterEach, describe, expect, it, vi } from "vitest";
import { act, renderHook, waitFor } from "@testing-library/react";
import { useWebsiteStatus } from "./useWebsiteStatus";

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe("useWebsiteStatus", () => {
  it("reports online when the health endpoint responds", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue({ ok: true }));
    const { result } = renderHook(() => useWebsiteStatus());
    expect(result.current).toBe("checking");
    await waitFor(() => expect(result.current).toBe("online"));
  });

  it("reports offline when the health check fails", async () => {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("down")));
    const { result } = renderHook(() => useWebsiteStatus());
    await waitFor(() => expect(result.current).toBe("offline"));
  });

  it("reports offline when the health check times out", async () => {
    vi.useFakeTimers();
    vi.stubGlobal(
      "fetch",
      vi.fn(
        (_input: RequestInfo | URL, init?: RequestInit) =>
          new Promise((_resolve, reject) => {
            init?.signal?.addEventListener("abort", () =>
              reject(new DOMException("Aborted", "AbortError")),
            );
          }),
      ),
    );

    const { result } = renderHook(() => useWebsiteStatus());
    expect(result.current).toBe("checking");

    await act(async () => {
      vi.advanceTimersByTime(5000);
    });

    expect(result.current).toBe("offline");
  });
});
