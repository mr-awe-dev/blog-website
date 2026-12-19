import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import TrendingArticles, { type TrendingArticle } from "./TrendingArticles";
import { defaultSiteContent } from "../content/defaults";

class IntersectionObserverStub {
  readonly root = null;
  readonly rootMargin = "";
  readonly thresholds: number[] = [];
  observe() {}
  unobserve() {}
  disconnect() {}
  takeRecords() {
    return [];
  }
}

beforeEach(() => {
  vi.stubGlobal("IntersectionObserver", IntersectionObserverStub);
});

const section = { ...defaultSiteContent.trending, heading: "Judul dari CMS" };

const twoArticles: TrendingArticle[] = [
  {
    id: "a1",
    image: "https://example.com/1.jpg",
    title: "Artikel pertama",
    description: "Ringkasan pertama",
    href: "/blog/artikel-pertama",
  },
  {
    id: "a2",
    image: "https://example.com/2.jpg",
    title: "Artikel kedua",
    description: "Ringkasan kedua",
  },
];

function renderTrending(
  articles: TrendingArticle[],
  overrides: Partial<typeof section> = {},
) {
  return render(
    <MemoryRouter>
      <TrendingArticles
        section={{ ...section, ...overrides }}
        articles={articles}
      />
    </MemoryRouter>,
  );
}

describe("TrendingArticles", () => {
  it("renders one card per article", () => {
    renderTrending(twoArticles);

    expect(screen.getByText("Judul dari CMS")).toBeInTheDocument();
    expect(screen.getByText("Artikel pertama")).toBeInTheDocument();
    expect(screen.getByText("Artikel kedua")).toBeInTheDocument();
    expect(screen.getAllByText("Learn more")).toHaveLength(2);
    const links = screen.getAllByRole("link", { name: /Learn more/ });
    expect(links[0]).toHaveAttribute("href", "/blog/artikel-pertama");
    expect(links[1]).toHaveAttribute("href", "#");
  });

  it("keeps the heading when the article list is empty", () => {
    renderTrending([]);

    expect(screen.getByText("Judul dari CMS")).toBeInTheDocument();
    expect(screen.queryByText("Learn more")).toBeNull();
  });

  it("renders nothing when the CMS hides the section", () => {
    const { container } = renderTrending(twoArticles, { visible: false });

    expect(container).toBeEmptyDOMElement();
    expect(screen.queryByText("Judul dari CMS")).toBeNull();
  });

  it("never renders an unsafe href as an active link", () => {
    const { container } = renderTrending([
      {
        id: "safe",
        image: "https://example.com/3.jpg",
        title: "Aman",
        description: "Deskripsi aman",
        href: "/blog/aman",
      },
      {
        id: "unsafe",
        image: "https://example.com/4.jpg",
        title: "Berbahaya",
        description: "Deskripsi berbahaya",
        href: "javascript:alert(1)",
      },
    ]);

    expect(container.querySelector('a[href^="javascript:"]')).toBeNull();
    const links = screen.getAllByRole("link", { name: /Learn more/ });
    expect(links[0]).toHaveAttribute("href", "/blog/aman");
    expect(links[1]).toHaveAttribute("href", "#");
  });
});
