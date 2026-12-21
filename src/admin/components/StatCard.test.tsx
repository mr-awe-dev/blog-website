import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import { FileText } from "lucide-react";
import StatCard from "./StatCard";

describe("StatCard", () => {
  it("renders label, value, and detail", () => {
    render(
      <StatCard
        label="Artikel"
        value={6}
        detail="4 terbit · 2 draft"
        icon={FileText}
        tone="brand"
        history={[1, 2, 3, 4, 5, 6, 6, 7, 8, 9, 10, 11]}
      />,
    );
    expect(screen.getByText("Artikel")).toBeInTheDocument();
    expect(screen.getByText("6")).toBeInTheDocument();
    expect(screen.getByText("4 terbit · 2 draft")).toBeInTheDocument();
  });

  it("omits the detail line when there is no real data for it", () => {
    render(
      <StatCard
        label="FAQ"
        value={5}
        icon={FileText}
        tone="orange"
        history={[1, 1, 2, 2, 3, 3, 4, 4, 5, 5, 5, 5]}
      />,
    );
    expect(screen.queryByText(/bulan lalu/)).not.toBeInTheDocument();
  });
});
