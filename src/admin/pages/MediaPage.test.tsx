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
import MediaPage from "./MediaPage";

const { adminFetchMock } = vi.hoisted(() => ({ adminFetchMock: vi.fn() }));

vi.mock("../../lib/api", async (importOriginal) => {
  const actual = await importOriginal<typeof import("../../lib/api")>();
  return { ...actual, adminFetch: adminFetchMock };
});

const USED = {
  id: "media-used",
  bucket: "media",
  objectKey: "media/hero.jpg",
  alt: "Gambar hero",
  mimeType: "image/jpeg",
  sizeBytes: 204800,
  width: 1200,
  height: 800,
  publicUrl: "https://cdn.test/hero.jpg",
  createdAt: "2026-12-01T10:00:00.000Z",
};

const UNUSED = {
  id: "media-unused",
  bucket: "media",
  objectKey: "media/logo.png",
  alt: "",
  mimeType: "image/png",
  sizeBytes: 15360,
  width: null,
  height: null,
  publicUrl: "https://cdn.test/logo.png",
  createdAt: "2026-12-02T10:00:00.000Z",
};

type Init = { method?: string; body?: unknown };

function mockApi() {
  adminFetchMock.mockImplementation((path: string, init?: Init) => {
    const method = init?.method ?? "GET";
    if (path === "/api/admin/media" && method === "GET") {
      return Promise.resolve([USED, UNUSED]);
    }
    if (path === "/api/admin/media?usage=unused" && method === "GET") {
      return Promise.resolve([UNUSED]);
    }
    if (path === "/api/admin/media" && method === "POST") {
      return Promise.resolve({
        id: "media-new",
        publicUrl: "https://cdn.test/new.jpg",
        mimeType: "image/jpeg",
        sizeBytes: 1024,
      });
    }
    if (path === `/api/admin/media/${UNUSED.id}` && method === "PATCH") {
      const body = JSON.parse(String(init?.body)) as { alt: string };
      return Promise.resolve({ ...UNUSED, alt: body.alt });
    }
    if (path === `/api/admin/media/${UNUSED.id}` && method === "DELETE") {
      return Promise.resolve(undefined);
    }
    return Promise.reject(new Error(`Unexpected request: ${method} ${path}`));
  });
}

function renderPage() {
  const router = createMemoryRouter(
    [
      {
        path: "/admin/media",
        element: (
          <ToastProvider>
            <MediaPage />
          </ToastProvider>
        ),
      },
    ],
    { initialEntries: ["/admin/media"] },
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

describe("MediaPage", () => {
  it("menonaktifkan hapus untuk media terpakai dan mengaktifkannya untuk media tak terpakai", async () => {
    mockApi();

    renderPage();

    const usedDelete = await screen.findByRole("button", {
      name: "Hapus hero.jpg",
    });
    expect(usedDelete).toBeDisabled();
    expect(usedDelete).toHaveAttribute("title", "Masih dipakai konten");

    const unusedDelete = screen.getByRole("button", { name: "Hapus logo.png" });
    expect(unusedDelete).toBeEnabled();
  });

  it("memfilter media tak terpakai lewat parameter usage", async () => {
    mockApi();

    renderPage();

    await screen.findByRole("button", { name: "Hapus hero.jpg" });
    adminFetchMock.mockClear();
    fireEvent.click(screen.getByRole("button", { name: "Tak terpakai" }));

    await waitFor(() => {
      expect(
        screen.queryByRole("button", { name: "Hapus hero.jpg" }),
      ).not.toBeInTheDocument();
    });
    expect(
      screen.getByRole("button", { name: "Hapus logo.png" }),
    ).toBeEnabled();
    expect(adminFetchMock).toHaveBeenCalledWith(
      "/api/admin/media?usage=unused",
    );
    expect(adminFetchMock).not.toHaveBeenCalledWith("/api/admin/media");
  });

  it("menyimpan alt media lewat PATCH", async () => {
    mockApi();

    renderPage();

    const altInput = await screen.findByLabelText("Alt logo.png");
    fireEvent.change(altInput, { target: { value: "Logo AgroB" } });
    fireEvent.click(
      screen.getByRole("button", { name: "Simpan alt logo.png" }),
    );

    await waitFor(() => {
      expect(adminFetchMock).toHaveBeenCalledWith(
        `/api/admin/media/${UNUSED.id}`,
        expect.objectContaining({
          method: "PATCH",
          body: JSON.stringify({ alt: "Logo AgroB" }),
        }),
      );
    });
  });

  it("menghapus media tak terpakai setelah konfirmasi", async () => {
    mockApi();

    renderPage();

    fireEvent.click(
      await screen.findByRole("button", { name: "Hapus logo.png" }),
    );
    const dialog = await screen.findByRole("dialog");
    fireEvent.click(within(dialog).getByRole("button", { name: "Hapus" }));

    await waitFor(() => {
      expect(adminFetchMock).toHaveBeenCalledWith(
        `/api/admin/media/${UNUSED.id}`,
        expect.objectContaining({ method: "DELETE" }),
      );
    });
    await waitFor(() => {
      expect(
        screen.queryByRole("button", { name: "Hapus logo.png" }),
      ).not.toBeInTheDocument();
    });
  });

  it("mengunggah media lewat input file", async () => {
    mockApi();

    renderPage();

    const fileInput = (await screen.findByLabelText(
      "Unggah media",
    )) as HTMLInputElement;
    const file = new File(["gambar"], "baru.jpg", { type: "image/jpeg" });
    fireEvent.change(fileInput, { target: { files: [file] } });

    await waitFor(() => {
      const postCall = adminFetchMock.mock.calls.find(
        ([path, init]) =>
          path === "/api/admin/media" && init?.method === "POST",
      );
      expect(postCall).toBeDefined();
      expect(postCall?.[1].body).toBeInstanceOf(FormData);
    });
  });
});
