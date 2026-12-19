import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import type { PublicArticleSummary } from "../../shared/types";
import BlogListPage from "./BlogListPage";

vi.mock("../lib/auth-client", () => ({
  authClient: { token: vi.fn() },
}));

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

function article(
  overrides: Partial<PublicArticleSummary>,
): PublicArticleSummary {
  return {
    id: "article-1",
    slug: "artikel-1",
    title: "Artikel pertama",
    excerpt: "Ringkasan pertama",
    imageUrl: null,
    imageAlt: "",
    author: "Tim Agrob",
    category: "Pertanian",
    publishedAt: "2026-12-01T00:00:00.000Z",
    isTrending: false,
    ...overrides,
  };
}

const fetchMock = vi.fn();

beforeEach(() => {
  fetchMock.mockReset();
  vi.stubGlobal("fetch", fetchMock);
});

afterEach(() => {
  vi.unstubAllGlobals();
});

function renderPage() {
  return render(
    <MemoryRouter>
      <BlogListPage />
    </MemoryRouter>,
  );
}

describe("BlogListPage", () => {
  it("renders every article returned by the API", async () => {
    fetchMock.mockResolvedValue(
      jsonResponse({
        data: {
          items: [
            article({
              id: "a1",
              slug: "artikel-pertama",
              title: "Artikel pertama",
            }),
            article({
              id: "a2",
              slug: "artikel-kedua",
              title: "Artikel kedua",
            }),
          ],
          page: 1,
          limit: 9,
          total: 2,
          totalPages: 1,
        },
      }),
    );

    renderPage();

    expect(await screen.findByText("Artikel pertama")).toBeInTheDocument();
    expect(screen.getByText("Artikel kedua")).toBeInTheDocument();
    expect(String(fetchMock.mock.calls[0][0])).toContain(
      "/api/public/articles?page=1&limit=9",
    );
  });

  it("shows the empty state when there are no articles", async () => {
    fetchMock.mockResolvedValue(
      jsonResponse({
        data: { items: [], page: 1, limit: 9, total: 0, totalPages: 0 },
      }),
    );

    renderPage();

    expect(await screen.findByText("Belum ada artikel")).toBeInTheDocument();
  });
});
