import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import AdminTopbar from "./AdminTopbar";
import { ThemeProvider } from "../theme/ThemeProvider";

function renderTopbar(path = "/admin/articles") {
  const onSignOut = vi.fn();
  const onOpenSidebar = vi.fn();
  render(
    <MemoryRouter initialEntries={[path]}>
      <ThemeProvider>
        <AdminTopbar
          email="yandiaawe@gmail.com"
          onSignOut={onSignOut}
          onOpenSidebar={onOpenSidebar}
        />
      </ThemeProvider>
    </MemoryRouter>,
  );
  return { onSignOut, onOpenSidebar };
}

describe("AdminTopbar", () => {
  it("shows the breadcrumb for the current section", () => {
    renderTopbar("/admin/articles");
    expect(screen.getByText("Artikel")).toBeInTheDocument();
  });

  it("opens the user menu and signs out from it", () => {
    const { onSignOut } = renderTopbar();
    fireEvent.click(screen.getByRole("button", { name: /menu pengguna/i }));
    expect(screen.getAllByText("yandiaawe@gmail.com").length).toBeGreaterThan(
      0,
    );
    fireEvent.click(screen.getByRole("menuitem", { name: /keluar/i }));
    expect(onSignOut).toHaveBeenCalled();
  });

  it("calls the sidebar opener from the hamburger", () => {
    const { onOpenSidebar } = renderTopbar();
    fireEvent.click(screen.getByRole("button", { name: /buka menu/i }));
    expect(onOpenSidebar).toHaveBeenCalled();
  });

  it("signs out from the Keluar button", () => {
    const { onSignOut } = renderTopbar();
    fireEvent.click(screen.getByRole("button", { name: /^keluar$/i }));
    expect(onSignOut).toHaveBeenCalled();
  });
});
