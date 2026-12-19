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
import FaqPage from "./FaqPage";

const { adminFetchMock } = vi.hoisted(() => ({ adminFetchMock: vi.fn() }));

vi.mock("../../lib/api", async (importOriginal) => {
  const actual = await importOriginal<typeof import("../../lib/api")>();
  return { ...actual, adminFetch: adminFetchMock };
});

const SETTINGS = {
  heading: "Pertanyaan Umum",
  description: "Jawaban atas pertanyaan yang sering diajukan.",
  visible: true,
};

const ITEMS = [
  {
    id: "faq-1",
    question: "Apa itu AgroB?",
    answer: "Platform pertanian digital.",
    mediaId: null,
    sortOrder: 0,
    enabled: true,
    defaultOpen: false,
  },
  {
    id: "faq-2",
    question: "Bagaimana cara bergabung?",
    answer: "Daftar lewat halaman kontak.",
    mediaId: null,
    sortOrder: 1,
    enabled: false,
    defaultOpen: true,
  },
];

type Init = { method?: string; body?: unknown };

function mockApi() {
  adminFetchMock.mockImplementation((path: string, init?: Init) => {
    const method = init?.method ?? "GET";
    if (path === "/api/admin/settings/faq" && method === "GET") {
      return Promise.resolve(SETTINGS);
    }
    if (path === "/api/admin/faqs" && method === "GET") {
      return Promise.resolve(ITEMS);
    }
    if (path === "/api/admin/media" && method === "GET") {
      return Promise.resolve([]);
    }
    if (path === "/api/admin/faqs/order" && method === "PUT") {
      return Promise.resolve({
        ids: (JSON.parse(String(init?.body)) as { ids: string[] }).ids,
      });
    }
    if (
      path.startsWith("/api/admin/faqs/") &&
      path.endsWith("/status") &&
      method === "PATCH"
    ) {
      const id = path.split("/")[4];
      const body = JSON.parse(String(init?.body)) as { enabled: boolean };
      const item = ITEMS.find((row) => row.id === id);
      return Promise.resolve({ ...item, enabled: body.enabled });
    }
    return Promise.reject(new Error(`Unexpected request: ${method} ${path}`));
  });
}

function renderPage() {
  const router = createMemoryRouter(
    [
      {
        path: "/admin/faq",
        element: (
          <ToastProvider>
            <FaqPage />
          </ToastProvider>
        ),
      },
    ],
    { initialEntries: ["/admin/faq"] },
  );
  render(<RouterProvider router={router} />);
  return router;
}

async function findRows(): Promise<HTMLElement[]> {
  const list = await screen.findByRole("list", { name: "Daftar FAQ" });
  return within(list).getAllByRole("listitem");
}

beforeEach(() => {
  adminFetchMock.mockReset();
});

afterEach(() => {
  vi.clearAllMocks();
});

describe("FaqPage", () => {
  it("menampilkan pengaturan dan daftar FAQ dari API", async () => {
    mockApi();

    renderPage();

    expect(await screen.findByLabelText("Judul Bagian FAQ")).toHaveValue(
      "Pertanyaan Umum",
    );
    expect(screen.getByLabelText("Deskripsi Bagian FAQ")).toHaveValue(
      "Jawaban atas pertanyaan yang sering diajukan.",
    );

    const rows = await findRows();
    expect(rows).toHaveLength(2);
    expect(within(rows[0]).getByText("Apa itu AgroB?")).toBeInTheDocument();
    expect(
      within(rows[1]).getByText("Bagaimana cara bergabung?"),
    ).toBeInTheDocument();
    expect(within(rows[1]).getByText("Terbuka default")).toBeInTheDocument();
  });

  it("mengirim PATCH status dengan id yang benar saat toggle enabled", async () => {
    mockApi();

    renderPage();

    const rows = await findRows();
    const toggle = within(rows[1]).getByRole("checkbox", {
      name: "Aktifkan Bagaimana cara bergabung?",
    });
    expect(toggle).not.toBeChecked();

    fireEvent.click(toggle);

    await waitFor(() => {
      expect(adminFetchMock).toHaveBeenCalledWith(
        "/api/admin/faqs/faq-2/status",
        expect.objectContaining({
          method: "PATCH",
          body: JSON.stringify({ enabled: true }),
        }),
      );
    });

    await waitFor(() => {
      expect(
        screen.getByRole("checkbox", {
          name: "Aktifkan Bagaimana cara bergabung?",
        }),
      ).toBeChecked();
    });
  });

  it("mengirim seluruh daftar id saat urutan FAQ diubah", async () => {
    mockApi();

    renderPage();

    const rows = await findRows();
    fireEvent.click(
      within(rows[1]).getByRole("button", { name: "Naikkan urutan" }),
    );

    await waitFor(() => {
      const orderCall = adminFetchMock.mock.calls.find(
        ([path]) => path === "/api/admin/faqs/order",
      );
      expect(orderCall).toBeDefined();
      expect(orderCall?.[1]).toMatchObject({ method: "PUT" });
      expect(JSON.parse(String(orderCall?.[1].body))).toEqual({
        ids: ["faq-2", "faq-1"],
      });
    });

    const reordered = await findRows();
    expect(
      within(reordered[0]).getByText("Bagaimana cara bergabung?"),
    ).toBeInTheDocument();
  });
});
