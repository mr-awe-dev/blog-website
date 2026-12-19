import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import DynamicPage from "./DynamicPage";

vi.mock("../lib/auth-client", () => ({
  authClient: { token: vi.fn() },
}));

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

const fetchMock = vi.fn();

beforeEach(() => {
  fetchMock.mockReset();
  vi.stubGlobal("fetch", fetchMock);
});

afterEach(() => {
  vi.unstubAllGlobals();
});

function renderPage(path = "/tentang-kami") {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route path="/:slug" element={<DynamicPage />} />
      </Routes>
    </MemoryRouter>,
  );
}

describe("DynamicPage", () => {
  it("renders the not found page when the API responds with 404", async () => {
    fetchMock.mockResolvedValue(
      jsonResponse(
        { error: { code: "not_found", message: "Page not found" } },
        404,
      ),
    );

    renderPage();

    expect(
      await screen.findByRole("heading", { name: /layu/i }),
    ).toBeInTheDocument();
    expect(String(fetchMock.mock.calls[0][0])).toContain(
      "/api/public/pages/tentang-kami",
    );
  });

  it("renders the page title and markdown body", async () => {
    fetchMock.mockResolvedValue(
      jsonResponse({
        data: {
          id: "page-1",
          slug: "tentang-kami",
          title: "Tentang Kami",
          bodyMd: "Kami adalah **petani** modern.",
          metaTitle: "Tentang Kami - Agrob",
          metaDescription: "Kenali tim Agrob.",
          ogImageUrl: null,
        },
      }),
    );

    renderPage();

    expect(
      await screen.findByRole("heading", { name: "Tentang Kami" }),
    ).toBeInTheDocument();
    expect(screen.getByText("petani").tagName).toBe("STRONG");
  });

  it("never renders raw HTML from the markdown body", async () => {
    fetchMock.mockResolvedValue(
      jsonResponse({
        data: {
          id: "page-2",
          slug: "halaman",
          title: "Halaman",
          bodyMd: '<script>alert("xss")</script>',
          metaTitle: "",
          metaDescription: "",
          ogImageUrl: null,
        },
      }),
    );

    const { container } = renderPage("/halaman");

    await screen.findByRole("heading", { name: "Halaman" });
    expect(container.querySelector("script")).toBeNull();
  });
});
