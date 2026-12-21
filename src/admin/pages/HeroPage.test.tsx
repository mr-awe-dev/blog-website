import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { createMemoryRouter, RouterProvider } from "react-router-dom";
import { ToastProvider } from "../components/Toast";
import HeroPage from "./HeroPage";

const { adminFetchMock } = vi.hoisted(() => ({ adminFetchMock: vi.fn() }));

vi.mock("../../lib/api", async (importOriginal) => {
  const actual = await importOriginal<typeof import("../../lib/api")>();
  return { ...actual, adminFetch: adminFetchMock };
});

const MEDIA_ID = "33333333-3333-4333-8333-333333333333";

const HERO = {
  heading: "Selamat Datang",
  description: "Deskripsi hero",
  ctaLabel: "Mulai",
  ctaUrl: "/mulai",
  autoplay: true,
  intervalMs: 5000,
  showControls: true,
  visible: true,
};

const SLIDES = [
  {
    id: "slide-1",
    mediaId: MEDIA_ID,
    alt: "Slide pertama",
    sortOrder: 0,
    visible: true,
  },
  {
    id: "slide-2",
    mediaId: null,
    alt: "Slide tanpa gambar",
    sortOrder: 1,
    visible: true,
  },
];

const MEDIA = [{ id: MEDIA_ID, publicUrl: "https://cdn.test/hero.png" }];

type Init = { method?: string; body?: unknown };

function mockApi() {
  adminFetchMock.mockImplementation((path: string, init?: Init) => {
    const method = init?.method ?? "GET";
    if (path === "/api/admin/settings/hero" && method === "GET") {
      return Promise.resolve(HERO);
    }
    if (path === "/api/admin/hero-slides" && method === "GET") {
      return Promise.resolve(SLIDES);
    }
    if (path === "/api/admin/media" && method === "GET") {
      return Promise.resolve(MEDIA);
    }
    if (path === "/api/admin/hero-slides" && method === "POST") {
      const body = JSON.parse(String(init?.body)) as Record<string, unknown>;
      return Promise.resolve({ id: "slide-3", sortOrder: 2, ...body });
    }
    return Promise.reject(new Error(`Unexpected request: ${method} ${path}`));
  });
}

function renderPage() {
  const router = createMemoryRouter(
    [
      {
        path: "/admin/hero",
        element: (
          <ToastProvider>
            <HeroPage />
          </ToastProvider>
        ),
      },
    ],
    { initialEntries: ["/admin/hero"] },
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

describe("HeroPage", () => {
  it("renders the hero settings and slides from the API", async () => {
    mockApi();

    renderPage();

    expect(await screen.findByLabelText("Judul Hero")).toHaveValue(
      "Selamat Datang",
    );
    expect(screen.getByLabelText("Interval (ms)")).toHaveValue(5000);

    const list = await screen.findByRole("list", { name: "Daftar slide" });
    const rows = within(list).getAllByRole("listitem");
    expect(rows).toHaveLength(2);
    expect(within(rows[0]).getByText("Slide pertama")).toBeInTheDocument();
    expect(within(rows[1]).getByText("Slide tanpa gambar")).toBeInTheDocument();
    expect(within(rows[0]).queryByText("Tanpa gambar")).not.toBeInTheDocument();
    expect(within(rows[1]).getByText("Tanpa gambar")).toBeInTheDocument();
  });

  it("creates a slide without an image with a null media id", async () => {
    mockApi();

    renderPage();

    fireEvent.click(
      await screen.findByRole("button", { name: "Tambah slide" }),
    );
    fireEvent.change(screen.getByLabelText("Teks Alternatif"), {
      target: { value: "Slide baru" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Simpan slide" }));

    await waitFor(() => {
      const postCall = adminFetchMock.mock.calls.find(
        ([path, init]) =>
          path === "/api/admin/hero-slides" &&
          (init as Init | undefined)?.method === "POST",
      );
      expect(postCall).toBeDefined();
      expect(JSON.parse(String(postCall?.[1].body))).toEqual({
        mediaId: null,
        alt: "Slide baru",
        visible: true,
      });
    });

    const list = screen.getByRole("list", { name: "Daftar slide" });
    expect(within(list).getByText("Slide baru")).toBeInTheDocument();
  });
});
