import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import ThemeSwitcher from "./ThemeSwitcher";
import { ThemeProvider } from "../theme/ThemeProvider";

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

function renderSwitcher() {
  return render(
    <ThemeProvider>
      <ThemeSwitcher />
    </ThemeProvider>,
  );
}

beforeEach(() => {
  localStorage.clear();
  installMatchMedia(false);
});

describe("ThemeSwitcher", () => {
  it("opens a menu with the three theme options", () => {
    renderSwitcher();
    fireEvent.click(screen.getByRole("button", { name: /pilih tema/i }));
    expect(
      screen.getByRole("menuitemradio", { name: /terang/i }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("menuitemradio", { name: /gelap/i }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("menuitemradio", { name: /sistem/i }),
    ).toHaveAttribute("aria-checked", "true");
  });

  it("selects a theme, persists it, and closes the menu", () => {
    renderSwitcher();
    fireEvent.click(screen.getByRole("button", { name: /pilih tema/i }));
    fireEvent.click(screen.getByRole("menuitemradio", { name: /gelap/i }));
    expect(localStorage.getItem("agrob-cms-theme")).toBe("dark");
    expect(document.documentElement.dataset.theme).toBe("dark");
    expect(screen.queryByRole("menu")).not.toBeInTheDocument();
  });

  it("closes on Escape and returns focus to the trigger", () => {
    renderSwitcher();
    const trigger = screen.getByRole("button", { name: /pilih tema/i });
    fireEvent.click(trigger);
    fireEvent.keyDown(document, { key: "Escape" });
    expect(screen.queryByRole("menu")).not.toBeInTheDocument();
    expect(trigger).toHaveFocus();
  });
});
