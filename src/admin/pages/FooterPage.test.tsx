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
import FooterPage from "./FooterPage";

const { adminFetchMock } = vi.hoisted(() => ({ adminFetchMock: vi.fn() }));

vi.mock("../../lib/api", async (importOriginal) => {
  const actual = await importOriginal<typeof import("../../lib/api")>();
  return { ...actual, adminFetch: adminFetchMock };
});

const SETTINGS = {
  brandDescription: "AgroB membantu petani.",
  contactEmail: "halo@agrob.test",
  newsletterHeading: "Newsletter",
  newsletterDescription: "Dapatkan info terbaru.",
  newsletterPlaceholder: "Email Anda",
  newsletterButtonLabel: "Berlangganan",
  copyrightText: "2026 AgroB",
  termsUrl: "/syarat",
  privacyUrl: "/privasi",
};

const COLUMNS = [
  { id: "col-1", title: "Perusahaan", sortOrder: 0 },
  { id: "col-2", title: "Dukungan", sortOrder: 1 },
];

const LINKS = [
  {
    id: "link-1",
    columnId: "col-1",
    label: "Tentang",
    href: "/tentang",
    sortOrder: 0,
    visible: true,
  },
  {
    id: "link-2",
    columnId: "col-1",
    label: "Blog",
    href: "/blog",
    sortOrder: 1,
    visible: true,
  },
  {
    id: "link-3",
    columnId: "col-2",
    label: "Kontak",
    href: "/kontak",
    sortOrder: 2,
    visible: true,
  },
];

type Init = { method?: string; body?: unknown };

function mockApi() {
  adminFetchMock.mockImplementation((path: string, init?: Init) => {
    const method = init?.method ?? "GET";
    if (path === "/api/admin/settings/footer" && method === "GET") {
      return Promise.resolve(SETTINGS);
    }
    if (path === "/api/admin/footer-columns" && method === "GET") {
      return Promise.resolve(COLUMNS);
    }
    if (path === "/api/admin/footer-links" && method === "GET") {
      return Promise.resolve(LINKS);
    }
    if (path === "/api/admin/footer-links/order" && method === "PUT") {
      return Promise.resolve({
        ids: (JSON.parse(String(init?.body)) as { ids: string[] }).ids,
      });
    }
    if (
      path.startsWith("/api/admin/footer-links/") &&
      path.endsWith("/status") &&
      method === "PATCH"
    ) {
      const id = path.split("/")[4];
      const body = JSON.parse(String(init?.body)) as { visible: boolean };
      const link = LINKS.find((row) => row.id === id);
      return Promise.resolve({ ...link, visible: body.visible });
    }
    return Promise.reject(new Error(`Unexpected request: ${method} ${path}`));
  });
}

function renderPage() {
  const router = createMemoryRouter(
    [
      {
        path: "/admin/footer",
        element: (
          <ToastProvider>
            <FooterPage />
          </ToastProvider>
        ),
      },
    ],
    { initialEntries: ["/admin/footer"] },
  );
  render(<RouterProvider router={router} />);
  return router;
}

async function findLinkRows(columnTitle: string): Promise<HTMLElement[]> {
  const list = await screen.findByRole("list", {
    name: `Link kolom ${columnTitle}`,
  });
  return within(list).getAllByRole("listitem");
}

beforeEach(() => {
  adminFetchMock.mockReset();
});

afterEach(() => {
  vi.clearAllMocks();
});

describe("FooterPage", () => {
  it("menampilkan pengaturan footer, kolom, dan link dari API", async () => {
    mockApi();

    renderPage();

    expect(await screen.findByLabelText("Judul Newsletter")).toHaveValue(
      "Newsletter",
    );
    expect(screen.getByLabelText("Label Tombol Newsletter")).toHaveValue(
      "Berlangganan",
    );

    const columns = await screen.findByRole("list", {
      name: "Daftar kolom footer",
    });
    expect(
      within(columns).getByText("Perusahaan", { selector: "p" }),
    ).toBeInTheDocument();

    const rows = await findLinkRows("Perusahaan");
    expect(rows).toHaveLength(2);
    expect(within(rows[0]).getByText("Tentang")).toBeInTheDocument();
    expect(within(rows[1]).getByText("Blog")).toBeInTheDocument();
  });

  it("mengirim seluruh id koleksi saat urutan link dalam kolom diubah", async () => {
    mockApi();

    renderPage();

    const rows = await findLinkRows("Perusahaan");
    fireEvent.click(
      within(rows[1]).getByRole("button", { name: "Naikkan urutan" }),
    );

    await waitFor(() => {
      const orderCall = adminFetchMock.mock.calls.find(
        ([path]) => path === "/api/admin/footer-links/order",
      );
      expect(orderCall).toBeDefined();
      expect(orderCall?.[1]).toMatchObject({ method: "PUT" });
      expect(JSON.parse(String(orderCall?.[1].body))).toEqual({
        ids: ["link-2", "link-1", "link-3"],
      });
    });

    const reordered = await findLinkRows("Perusahaan");
    expect(within(reordered[0]).getByText("Blog")).toBeInTheDocument();
  });

  it("mengirim PATCH status dengan id link yang benar saat toggle visible", async () => {
    mockApi();

    renderPage();

    const rows = await findLinkRows("Dukungan");
    fireEvent.click(
      within(rows[0]).getByRole("checkbox", { name: "Tampilkan Kontak" }),
    );

    await waitFor(() => {
      expect(adminFetchMock).toHaveBeenCalledWith(
        "/api/admin/footer-links/link-3/status",
        expect.objectContaining({
          method: "PATCH",
          body: JSON.stringify({ visible: false }),
        }),
      );
    });
  });
});
