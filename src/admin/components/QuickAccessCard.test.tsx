import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { SquarePen } from "lucide-react";
import QuickAccessCard from "./QuickAccessCard";

describe("QuickAccessCard", () => {
  it("links to the target section with title and description", () => {
    render(
      <MemoryRouter>
        <QuickAccessCard
          to="/admin/articles"
          title="Kelola Artikel"
          description="Tulis, edit, dan atur status artikel blog."
          icon={SquarePen}
          tone="brand"
        />
      </MemoryRouter>,
    );
    const link = screen.getByRole("link", { name: /kelola artikel/i });
    expect(link).toHaveAttribute("href", "/admin/articles");
    expect(
      screen.getByText("Tulis, edit, dan atur status artikel blog."),
    ).toBeInTheDocument();
  });
});
