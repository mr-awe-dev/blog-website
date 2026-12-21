import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, within } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import AdminSidebar from "./AdminSidebar";

function renderSidebar(path = "/admin", isOpen = false) {
  const onClose = vi.fn();
  render(
    <MemoryRouter initialEntries={[path]}>
      <AdminSidebar isOpen={isOpen} onClose={onClose} />
    </MemoryRouter>,
  );
  return { onClose };
}

describe("AdminSidebar", () => {
  it("renders the ten menu items in the specified order", () => {
    renderSidebar();
    const nav = screen.getByRole("navigation", { name: /menu admin/i });
    expect(
      within(nav)
        .getAllByRole("link")
        .map((l) => l.textContent),
    ).toEqual([
      "Dashboard",
      "Website",
      "Navigasi",
      "Hero",
      "Artikel",
      "Halaman",
      "FAQ",
      "Footer",
      "Media",
      "Pengaturan",
    ]);
  });

  it("marks the current section as active", () => {
    renderSidebar("/admin/articles/123");
    const nav = screen.getByRole("navigation", { name: /menu admin/i });
    expect(within(nav).getByRole("link", { name: "Artikel" })).toHaveAttribute(
      "aria-current",
      "page",
    );
    expect(
      within(nav).getByRole("link", { name: "Dashboard" }),
    ).not.toHaveAttribute("aria-current");
  });

  it("links to the public website in a new tab", () => {
    renderSidebar();
    const link = screen.getByRole("link", { name: /lihat website/i });
    expect(link).toHaveAttribute("href", "/");
    expect(link).toHaveAttribute("target", "_blank");
  });

  it("closes the drawer on overlay click and Escape", () => {
    const { onClose } = renderSidebar("/admin", true);
    fireEvent.click(screen.getByRole("button", { name: /tutup menu/i }));
    fireEvent.keyDown(document, { key: "Escape" });
    expect(onClose).toHaveBeenCalledTimes(2);
  });

  it("moves focus into the drawer and locks scroll while open", () => {
    renderSidebar("/admin", true);
    expect(screen.getByRole("link", { name: "Dashboard" })).toHaveFocus();
    expect(document.body.style.overflow).toBe("hidden");
  });
});
