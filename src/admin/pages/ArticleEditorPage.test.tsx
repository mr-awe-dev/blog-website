import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { createMemoryRouter, RouterProvider } from "react-router-dom";
import { ToastProvider } from "../components/Toast";
import ArticleEditorPage from "./ArticleEditorPage";

const { adminFetchMock } = vi.hoisted(() => ({ adminFetchMock: vi.fn() }));

vi.mock("../../lib/api", async (importOriginal) => {
  const actual = await importOriginal<typeof import("../../lib/api")>();
  return { ...actual, adminFetch: adminFetchMock };
});

type Init = { method?: string; body?: unknown };

function renderEditor() {
  const router = createMemoryRouter(
    [
      {
        path: "/admin/articles/new",
        element: (
          <ToastProvider>
            <ArticleEditorPage />
          </ToastProvider>
        ),
      },
      { path: "/admin/articles", element: <p>Daftar artikel</p> },
    ],
    { initialEntries: ["/admin/articles/new"] },
  );
  render(<RouterProvider router={router} />);
  return router;
}

beforeEach(() => {
  adminFetchMock.mockReset();
});

afterEach(() => {
  vi.clearAllMocks();
});

describe("ArticleEditorPage", () => {
  it("shows a slug validation error and does not call the API for an invalid slug", async () => {
    renderEditor();

    fireEvent.change(await screen.findByLabelText("Judul"), {
      target: { value: "Hello World" },
    });
    fireEvent.change(screen.getByLabelText("Slug"), {
      target: { value: "Hello World!" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Simpan" }));

    expect(
      await screen.findByText(/hanya boleh berisi huruf kecil/i),
    ).toBeInTheDocument();
    expect(adminFetchMock).not.toHaveBeenCalled();
  });

  it("posts the article payload on a valid submit", async () => {
    adminFetchMock.mockResolvedValueOnce({
      id: "33333333-3333-4333-8333-333333333333",
      slug: "artikel-contoh",
      title: "Artikel Contoh",
    });

    renderEditor();

    fireEvent.change(await screen.findByLabelText("Judul"), {
      target: { value: "Artikel Contoh" },
    });
    expect(screen.getByLabelText("Slug")).toHaveValue("artikel-contoh");

    fireEvent.click(screen.getByRole("button", { name: "Simpan" }));

    await waitFor(() => {
      expect(adminFetchMock).toHaveBeenCalledTimes(1);
    });
    const [path, init] = adminFetchMock.mock.calls[0] as [string, Init];
    expect(path).toBe("/api/admin/articles");
    expect(init).toMatchObject({ method: "POST" });
    expect(JSON.parse(String(init.body))).toEqual({
      slug: "artikel-contoh",
      title: "Artikel Contoh",
      excerpt: "",
      bodyMd: "",
      thumbnailMediaId: null,
      imageAlt: "",
      author: "",
      category: "",
      metaTitle: "",
      metaDescription: "",
      publishedAt: null,
      status: "draft",
      isTrending: false,
      visible: true,
    });
    expect(await screen.findByText("Daftar artikel")).toBeInTheDocument();
  });

  it("stops generating the slug from the title once the slug is edited manually", async () => {
    renderEditor();

    fireEvent.change(await screen.findByLabelText("Judul"), {
      target: { value: "Hello World" },
    });
    fireEvent.change(screen.getByLabelText("Slug"), {
      target: { value: "slug-kustom" },
    });
    fireEvent.change(screen.getByLabelText("Judul"), {
      target: { value: "Judul Baru" },
    });

    expect(screen.getByLabelText("Slug")).toHaveValue("slug-kustom");
  });
});
