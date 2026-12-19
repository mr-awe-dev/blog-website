import type { ComponentProps } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import Header from "./Header";

beforeEach(() => {
  localStorage.clear();
  vi.stubGlobal(
    "matchMedia",
    vi.fn().mockReturnValue({
      matches: false,
      media: "",
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      addListener: vi.fn(),
      removeListener: vi.fn(),
      dispatchEvent: vi.fn(),
    }),
  );
});

function renderHeader(props: ComponentProps<typeof Header> = {}) {
  return render(
    <MemoryRouter>
      <Header {...props} />
    </MemoryRouter>,
  );
}

describe("Header", () => {
  it("renders the CMS logo when logoUrl is set", () => {
    renderHeader({ logoUrl: "https://cdn.test/logo.png", brandName: "AgroB" });

    expect(screen.getByRole("img", { name: "AgroB" })).toHaveAttribute(
      "src",
      "https://cdn.test/logo.png",
    );
  });

  it("falls back to the built-in SVG logo without logoUrl", () => {
    const { container } = renderHeader();

    expect(container.querySelector("svg")).not.toBeNull();
    expect(container.querySelector("img")).toBeNull();
  });

  it("renders nothing when the CMS hides the header", () => {
    renderHeader({ visible: false });

    expect(screen.queryByRole("banner")).toBeNull();
  });
});
