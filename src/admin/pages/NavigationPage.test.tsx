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
import NavigationPage from "./NavigationPage";

const { adminFetchMock } = vi.hoisted(() => ({ adminFetchMock: vi.fn() }));

vi.mock("../../lib/api", async (importOriginal) => {
  const actual = await importOriginal<typeof import("../../lib/api")>();
  return { ...actual, adminFetch: adminFetchMock };
});

const HEADER = {
  contactLabel: "Hubungi Kami",
  contactHref: "/kontak",
  visible: true,
};

const NAV_ITEMS = [
  {
    id: "11111111-1111-4111-8111-111111111111",
    label: "Tentang",
    href: "/tentang",
    isExternal: false,
    sortOrder: 0,
    visible: true,
  },
  {
    id: "22222222-2222-4222-8222-222222222222",
    label: "Blog",
    href: "https://example.com/blog",
    isExternal: true,
    sortOrder: 1,
    visible: true,
  },
];

type Init = { method?: string; body?: unknown };

function mockApi() {
  adminFetchMock.mockImplementation((path: string, init?: Init) => {
    const method = init?.method ?? "GET";
    if (path === "/api/admin/settings/header" && method === "GET") {
      return Promise.resolve(HEADER);
    }
    if (path === "/api/admin/navigation" && method === "GET") {
      return Promise.resolve(NAV_ITEMS);
    }
    if (path === "/api/admin/navigation/order") {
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
        path: "/admin/navigation",
        element: (
          <ToastProvider>
            <NavigationPage />
          </ToastProvider>
        ),
      },
    ],
    { initialEntries: ["/admin/navigation"] },
  );
  render(<RouterProvider router={router} />);
  return router;
}

async function findRows(): Promise<HTMLElement[]> {
  const list = await screen.findByRole("list", { name: "Item navigasi" });
  return within(list).getAllByRole("listitem");
}

beforeEach(() => {
  adminFetchMock.mockReset();
});

afterEach(() => {
  vi.clearAllMocks();
});

describe("NavigationPage", () => {
  it("renders the navigation items and header settings from the API", async () => {
    mockApi();

    renderPage();

    expect(await screen.findByLabelText("Label Kontak")).toHaveValue(
      "Hubungi Kami",
    );
    expect(screen.getByLabelText("Tautan Kontak")).toHaveValue("/kontak");

    const rows = await findRows();
    expect(rows).toHaveLength(2);
    expect(within(rows[0]).getByText("Tentang")).toBeInTheDocument();
    expect(within(rows[1]).getByText("Blog")).toBeInTheDocument();
  });

  it("sends the full id list in the new order when an item is moved up", async () => {
    mockApi();

    renderPage();

    const rows = await findRows();
    fireEvent.click(
      within(rows[1]).getByRole("button", { name: "Naikkan urutan" }),
    );

    await waitFor(() => {
      const orderCall = adminFetchMock.mock.calls.find(
        ([path]) => path === "/api/admin/navigation/order",
      );
      expect(orderCall).toBeDefined();
      expect(orderCall?.[1]).toMatchObject({ method: "PUT" });
      expect(JSON.parse(String(orderCall?.[1].body))).toEqual({
        ids: [NAV_ITEMS[1].id, NAV_ITEMS[0].id],
      });
    });

    const reordered = await findRows();
    expect(within(reordered[0]).getByText("Blog")).toBeInTheDocument();
  });

  it("asks for confirmation before deleting an item", async () => {
    mockApi();

    renderPage();

    const rows = await findRows();
    fireEvent.click(
      within(rows[0]).getByRole("button", { name: "Hapus Tentang" }),
    );

    const dialog = await screen.findByRole("dialog");
    expect(dialog).toHaveTextContent("Hapus item navigasi");
    expect(
      adminFetchMock.mock.calls.some(
        ([path, init]) =>
          path === `/api/admin/navigation/${NAV_ITEMS[0].id}` &&
          (init as Init | undefined)?.method === "DELETE",
      ),
    ).toBe(false);

    adminFetchMock.mockResolvedValueOnce(undefined);
    fireEvent.click(within(dialog).getByRole("button", { name: "Hapus" }));

    await waitFor(() => {
      expect(adminFetchMock).toHaveBeenCalledWith(
        `/api/admin/navigation/${NAV_ITEMS[0].id}`,
        expect.objectContaining({ method: "DELETE" }),
      );
    });
    await waitFor(() => {
      expect(screen.queryByText("Tentang")).not.toBeInTheDocument();
    });
  });
});
