import { describe, expect, it, vi, beforeEach } from "vitest";
import type { ReactNode } from "react";
import { act, render, renderHook, screen } from "@testing-library/react";
import { ThemeProvider, useTheme } from "./ThemeProvider";
import { THEME_STORAGE_KEY } from "./theme";

function installMatchMedia(prefersDark: boolean) {
  const listeners = new Set<(event: MediaQueryListEvent) => void>();
  const mql = {
    matches: prefersDark,
    media: "(prefers-color-scheme: dark)",
    addEventListener: (_: string, cb: (event: MediaQueryListEvent) => void) =>
      listeners.add(cb),
    removeEventListener: (
      _: string,
      cb: (event: MediaQueryListEvent) => void,
    ) => listeners.delete(cb),
  };
  window.matchMedia = vi.fn().mockReturnValue(mql);
  return {
    change(next: boolean) {
      mql.matches = next;
      listeners.forEach((cb) => cb({ matches: next } as MediaQueryListEvent));
    },
  };
}

function wrapper({ children }: { children: ReactNode }) {
  return <ThemeProvider>{children}</ThemeProvider>;
}

beforeEach(() => {
  localStorage.clear();
  document.documentElement.removeAttribute("data-theme");
  document.documentElement.style.colorScheme = "";
  document.documentElement.classList.remove("dark");
});

describe("ThemeProvider", () => {
  it("defaults to System and follows the OS preference", () => {
    installMatchMedia(true);
    renderHook(() => useTheme(), { wrapper });
    expect(document.documentElement.dataset.theme).toBe("dark");
  });

  it("prefers the stored preference over the OS", () => {
    installMatchMedia(true);
    localStorage.setItem(THEME_STORAGE_KEY, "light");
    renderHook(() => useTheme(), { wrapper });
    expect(document.documentElement.dataset.theme).toBe("light");
  });

  it("follows OS changes while in System mode", () => {
    const media = installMatchMedia(false);
    renderHook(() => useTheme(), { wrapper });
    expect(document.documentElement.dataset.theme).toBe("light");
    act(() => media.change(true));
    expect(document.documentElement.dataset.theme).toBe("dark");
  });

  it("ignores OS changes with an explicit preference", () => {
    const media = installMatchMedia(false);
    localStorage.setItem(THEME_STORAGE_KEY, "light");
    renderHook(() => useTheme(), { wrapper });
    act(() => media.change(true));
    expect(document.documentElement.dataset.theme).toBe("light");
  });

  it("persists the chosen preference", () => {
    installMatchMedia(false);
    const { result } = renderHook(() => useTheme(), { wrapper });
    act(() => result.current.setPreference("dark"));
    expect(localStorage.getItem(THEME_STORAGE_KEY)).toBe("dark");
    expect(document.documentElement.dataset.theme).toBe("dark");
  });

  it("never touches the public theme key or the .dark class", () => {
    installMatchMedia(false);
    localStorage.setItem("theme", "dark");
    renderHook(() => useTheme(), { wrapper });
    expect(localStorage.getItem("theme")).toBe("dark");
    expect(document.documentElement.classList.contains("dark")).toBe(false);
  });

  it("removes the admin attributes when unmounted", () => {
    installMatchMedia(false);
    const { unmount } = renderHook(() => useTheme(), { wrapper });
    expect(document.documentElement.dataset.theme).toBe("light");
    unmount();
    expect(document.documentElement.dataset.theme).toBeUndefined();
    expect(document.documentElement.style.colorScheme).toBe("");
  });

  it("renders children", () => {
    installMatchMedia(false);
    render(
      <ThemeProvider>
        <p>isi</p>
      </ThemeProvider>,
    );
    expect(screen.getByText("isi")).toBeInTheDocument();
  });
});
