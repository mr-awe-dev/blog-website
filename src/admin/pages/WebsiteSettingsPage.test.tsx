import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import {
  createMemoryRouter,
  Link,
  RouterProvider,
} from "react-router-dom";
import { ToastProvider } from "../components/Toast";
import WebsiteSettingsPage from "./WebsiteSettingsPage";

const { adminFetchMock } = vi.hoisted(() => ({ adminFetchMock: vi.fn() }));

vi.mock("../../lib/api", async (importOriginal) => {
  const actual = await importOriginal<typeof import("../../lib/api")>();
  return { ...actual, adminFetch: adminFetchMock };
});

const LOGO_ID = "11111111-1111-4111-8111-111111111111";

const SETTINGS = {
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

const TRENDING = {
  heading: "Trending",
  description: "Deskripsi trending",
  displayLimit: 6,
  visible: true,
};

type Init = { method?: string; body?: unknown };

function mockApi(
  settings: unknown = SETTINGS,
  media: unknown = MEDIA,
  trending: unknown = TRENDING,
) {
  adminFetchMock.mockImplementation((path: string, init?: Init) => {
    if (path === "/api/admin/settings/site" && init?.method === "PUT") {
      return Promise.resolve(JSON.parse(String(init.body)));
    }
    if (path === "/api/admin/settings/site") return Promise.resolve(settings);
    if (path === "/api/admin/settings/trending" && init?.method === "PUT") {
      return Promise.resolve(JSON.parse(String(init.body)));
    }
    if (path === "/api/admin/settings/trending") return Promise.resolve(trending);
    if (path === "/api/admin/media") return Promise.resolve(media);
    return Promise.reject(new Error(`Unexpected request: ${path}`));
  });
}

function renderPage() {
  const router = createMemoryRouter(
    [
      {
        path: "/admin/website",
        element: (
          <ToastProvider>
            <WebsiteSettingsPage />
          </ToastProvider>
        ),
      },
    ],
    { initialEntries: ["/admin/website"] },
  );
  render(<RouterProvider router={router} />);
  return router;
}

function renderWithDataRouter() {
  const router = createMemoryRouter(
    [
      {
        path: "/admin/website",
        element: (
          <ToastProvider>
            <Link to="/admin/articles">Ke artikel</Link>
            <WebsiteSettingsPage />
          </ToastProvider>
        ),
      },
      { path: "/admin/articles", element: <div>Halaman artikel</div> },
    ],
    { initialEntries: ["/admin/website"] },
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

describe("WebsiteSettingsPage", () => {
  it("loads the saved settings into the form", async () => {
    mockApi();

    renderPage();

    expect(await screen.findByLabelText("Nama Situs")).toHaveValue("AgroB");
    expect(screen.getByLabelText("Nama Brand")).toHaveValue("AgroB Tani");
    expect(screen.getByLabelText("Email Kontak")).toHaveValue("halo@agrob.id");
    expect(screen.getByLabelText("Judul SEO Default")).toHaveValue(
      "AgroB - Pertanian Modern",
    );
    expect(screen.getByText("https://cdn.test/logo.png")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Simpan" })).toBeDisabled();
  });

  it("starts with an empty form when the settings were never saved", async () => {
    mockApi(null, []);

    renderPage();

    expect(await screen.findByLabelText("Nama Situs")).toHaveValue("");
    expect(screen.getByLabelText("Deskripsi")).toHaveValue("");
    expect(screen.getByRole("button", { name: "Simpan" })).toBeDisabled();
  });

  it("saves the form with a PUT and shows a success toast", async () => {
    mockApi();

    renderPage();

    const siteName = await screen.findByLabelText("Nama Situs");
    fireEvent.change(siteName, { target: { value: "AgroB Baru" } });
    fireEvent.click(screen.getByRole("button", { name: "Simpan" }));

    expect(
      await screen.findByText("Pengaturan website berhasil disimpan."),
    ).toBeInTheDocument();

    const putCall = adminFetchMock.mock.calls.find(
      ([, init]) => init?.method === "PUT",
    );
    expect(putCall?.[0]).toBe("/api/admin/settings/site");
    expect(JSON.parse(String(putCall?.[1].body))).toMatchObject({
      siteName: "AgroB Baru",
      brandName: "AgroB Tani",
      logoMediaId: LOGO_ID,
      faviconMediaId: null,
      ogMediaId: null,
    });
    expect(screen.getByRole("button", { name: "Simpan" })).toBeDisabled();
  });

  it("saves the trending section with a PUT payload", async () => {
    mockApi();

    renderPage();

    fireEvent.change(await screen.findByLabelText("Judul Bagian Trending"), {
      target: { value: "Trending Baru" },
    });
    fireEvent.change(screen.getByLabelText("Batas Tampil"), {
      target: { value: "4" },
    });
    fireEvent.click(
      screen.getByRole("button", { name: "Simpan Bagian Trending" }),
    );

    expect(
      await screen.findByText("Pengaturan trending berhasil disimpan."),
    ).toBeInTheDocument();

    const putCall = adminFetchMock.mock.calls.find(
      ([path, init]) =>
        path === "/api/admin/settings/trending" && init?.method === "PUT",
    );
    expect(putCall?.[0]).toBe("/api/admin/settings/trending");
    expect(JSON.parse(String(putCall?.[1].body))).toEqual({
      heading: "Trending Baru",
      description: "Deskripsi trending",
      displayLimit: 4,
      visible: true,
    });
  });

  it("shows an error state and retries loading", async () => {
    adminFetchMock.mockRejectedValueOnce(new Error("network down"));
    mockApi();

    renderPage();

    expect(await screen.findByText(/gagal memuat/i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /coba lagi/i }));

    expect(await screen.findByLabelText("Nama Situs")).toHaveValue("AgroB");
  });

  it("blocks navigation while there are unsaved changes", async () => {
    mockApi();

    renderWithDataRouter();

    fireEvent.change(await screen.findByLabelText("Nama Situs"), {
      target: { value: "AgroB Baru" },
    });
    fireEvent.click(screen.getByRole("link", { name: "Ke artikel" }));

    expect(
      await screen.findByText("Perubahan belum disimpan"),
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Tinggalkan halaman" }));

    expect(await screen.findByText("Halaman artikel")).toBeInTheDocument();
  });

  it("keeps the page when the unsaved-changes dialog is cancelled", async () => {
    mockApi();

    renderWithDataRouter();

    fireEvent.change(await screen.findByLabelText("Nama Situs"), {
      target: { value: "AgroB Baru" },
    });
    fireEvent.click(screen.getByRole("link", { name: "Ke artikel" }));
    const dialog = await screen.findByRole("dialog");
    fireEvent.click(within(dialog).getByRole("button", { name: "Batal" }));

    await waitFor(() => {
      expect(
        screen.queryByText("Perubahan belum disimpan"),
      ).not.toBeInTheDocument();
    });
    expect(screen.queryByText("Halaman artikel")).not.toBeInTheDocument();
    expect(screen.getByLabelText("Nama Situs")).toHaveValue("AgroB Baru");
  });
});
