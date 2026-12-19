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
import SettingsPage from "./SettingsPage";

const { adminFetchMock } = vi.hoisted(() => ({ adminFetchMock: vi.fn() }));

vi.mock("../../lib/api", async (importOriginal) => {
  const actual = await importOriginal<typeof import("../../lib/api")>();
  return { ...actual, adminFetch: adminFetchMock };
});

const LOGO_ID = "11111111-1111-4111-8111-111111111111";

const SITE = {
  siteName: "AgroB",
  brandName: "AgroB Tani",
  logoMediaId: LOGO_ID,
  faviconMediaId: null,
  description: "Deskripsi situs",
  contactEmail: "halo@agrob.id",
  contactInfo: "Jl. Tani No. 1",
  defaultSeoTitle: "AgroB - Pertanian Modern",
  defaultSeoDescription: "Belajar pertanian modern",
  ogMediaId: null,
};

const MEDIA = [{ id: LOGO_ID, publicUrl: "https://cdn.test/logo.png" }];

const LINKS = [
  {
    id: "social-1",
    platform: "Instagram",
    url: "https://instagram.com/agrob",
    sortOrder: 0,
    visible: true,
  },
  {
    id: "social-2",
    platform: "YouTube",
    url: "https://youtube.com/@agrob",
    sortOrder: 1,
    visible: false,
  },
];

type Init = { method?: string; body?: unknown };

function mockApi() {
  adminFetchMock.mockImplementation((path: string, init?: Init) => {
    const method = init?.method ?? "GET";
    if (path === "/api/admin/settings/site" && method === "GET") {
      return Promise.resolve(SITE);
    }
    if (path === "/api/admin/settings/site" && method === "PUT") {
      return Promise.resolve(JSON.parse(String(init?.body)));
    }
    if (path === "/api/admin/media" && method === "GET") {
      return Promise.resolve(MEDIA);
    }
    if (path === "/api/admin/social-links" && method === "GET") {
      return Promise.resolve(LINKS);
    }
    if (path === "/api/admin/social-links/order" && method === "PUT") {
      return Promise.resolve({
        ids: (JSON.parse(String(init?.body)) as { ids: string[] }).ids,
      });
    }
    return Promise.reject(new Error(`Unexpected request: ${method} ${path}`));
  });
}

function renderPage() {
  const router = createMemoryRouter(
    [
      {
        path: "/admin/settings",
        element: (
          <ToastProvider>
            <SettingsPage />
          </ToastProvider>
        ),
      },
    ],
    { initialEntries: ["/admin/settings"] },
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

describe("SettingsPage", () => {
  it("menampilkan SEO default dan daftar social links dari API", async () => {
    mockApi();

    renderPage();

    expect(await screen.findByLabelText("Judul SEO Default")).toHaveValue(
      "AgroB - Pertanian Modern",
    );
    expect(screen.getByLabelText("Deskripsi SEO Default")).toHaveValue(
      "Belajar pertanian modern",
    );
    const list = await screen.findByRole("list", {
      name: "Daftar tautan sosial",
    });
    expect(within(list).getByText("Instagram")).toBeInTheDocument();
    expect(within(list).getByText("YouTube")).toBeInTheDocument();
    expect(within(list).getByText("Tersembunyi")).toBeInTheDocument();
  });

  it("menyimpan SEO dengan objek pengaturan situs lengkap tanpa menghapus field lain", async () => {
    mockApi();

    renderPage();

    fireEvent.change(await screen.findByLabelText("Judul SEO Default"), {
      target: { value: "Judul Baru" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Simpan" }));

    await waitFor(() => {
      const putCall = adminFetchMock.mock.calls.find(
        ([path, init]) =>
          path === "/api/admin/settings/site" && init?.method === "PUT",
      );
      expect(putCall).toBeDefined();
      expect(JSON.parse(String(putCall?.[1].body))).toEqual({
        ...SITE,
        defaultSeoTitle: "Judul Baru",
        defaultSeoDescription: "Belajar pertanian modern",
        ogMediaId: null,
      });
    });
  });

  it("mengirim seluruh id social links saat urutan diubah", async () => {
    mockApi();

    renderPage();

    const list = await screen.findByRole("list", {
      name: "Daftar tautan sosial",
    });
    const rows = within(list).getAllByRole("listitem");
    fireEvent.click(
      within(rows[1]).getByRole("button", { name: "Naikkan urutan" }),
    );

    await waitFor(() => {
      expect(adminFetchMock).toHaveBeenCalledWith(
        "/api/admin/social-links/order",
        expect.objectContaining({
          method: "PUT",
          body: JSON.stringify({ ids: ["social-2", "social-1"] }),
        }),
      );
    });
  });
});
