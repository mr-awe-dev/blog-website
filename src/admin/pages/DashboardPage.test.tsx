import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import DashboardPage from "./DashboardPage";

const { adminFetchMock } = vi.hoisted(() => ({ adminFetchMock: vi.fn() }));

vi.mock("../../lib/api", async (importOriginal) => {
  const actual = await importOriginal<typeof import("../../lib/api")>();
  return { ...actual, adminFetch: adminFetchMock };
});

const STATS = {
  articlesTotal: 6,
  articlesPublished: 4,
  articlesDraft: 2,
  faqsTotal: 5,
  heroSlidesActive: 3,
  pagesTotal: 8,
  subscribersTotal: 9,
};

function renderPage() {
  return render(
    <MemoryRouter>
      <DashboardPage />
    </MemoryRouter>,
  );
}

beforeEach(() => {
  adminFetchMock.mockReset();
});

afterEach(() => {
  vi.clearAllMocks();
});

describe("DashboardPage", () => {
  it("renders the numbers from the stats API", async () => {
    adminFetchMock.mockResolvedValue(STATS);

    renderPage();

    expect(adminFetchMock).toHaveBeenCalledWith("/api/admin/stats");
    expect(await screen.findByText("Artikel")).toBeInTheDocument();
    expect(screen.getByText("6")).toBeInTheDocument();
    expect(screen.getByText("4 terbit · 2 draft")).toBeInTheDocument();
    expect(screen.getByText("Halaman")).toBeInTheDocument();
    expect(screen.getByText("8")).toBeInTheDocument();
    expect(screen.getByText("FAQ")).toBeInTheDocument();
    expect(screen.getByText("5")).toBeInTheDocument();
    expect(screen.getByText("Slide Hero Aktif")).toBeInTheDocument();
    expect(screen.getByText("3")).toBeInTheDocument();
    expect(screen.getByText("Subscriber")).toBeInTheDocument();
    expect(screen.getByText("9")).toBeInTheDocument();
  });

  it("shows an error state and retries the request", async () => {
    adminFetchMock.mockRejectedValueOnce(new Error("network down"));
    adminFetchMock.mockResolvedValueOnce(STATS);

    renderPage();

    expect(
      await screen.findByText(/gagal memuat ringkasan/i),
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /coba lagi/i }));

    expect(await screen.findByText("Artikel")).toBeInTheDocument();
    expect(adminFetchMock).toHaveBeenCalledTimes(2);
  });

  it("links to the admin modules", () => {
    adminFetchMock.mockResolvedValue(STATS);

    renderPage();

    expect(
      screen.getByRole("link", { name: /kelola artikel/i }),
    ).toHaveAttribute("href", "/admin/articles");
    expect(
      screen.getByRole("link", { name: /pengaturan website/i }),
    ).toHaveAttribute("href", "/admin/website");
  });

  it("shows no fabricated month-over-month percentages", async () => {
    adminFetchMock.mockResolvedValue(STATS);

    renderPage();

    await screen.findByText("Artikel");
    expect(screen.queryByText(/dari bulan lalu/)).not.toBeInTheDocument();
  });

  it("links Lihat Semua to the website hub", async () => {
    adminFetchMock.mockResolvedValue(STATS);

    renderPage();

    expect(
      await screen.findByRole("link", { name: /lihat semua/i }),
    ).toHaveAttribute("href", "/admin/website");
  });

  it("shows the page heading and subtitle", () => {
    adminFetchMock.mockResolvedValue(STATS);

    renderPage();

    expect(
      screen.getByRole("heading", { level: 1, name: /dashboard/i }),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/ringkasan konten dan aktivitas website anda/i),
    ).toBeInTheDocument();
  });
});
