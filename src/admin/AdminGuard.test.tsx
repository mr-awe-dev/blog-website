import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import {
  Link,
  MemoryRouter,
  Outlet,
  Route,
  Routes,
  useLocation,
} from "react-router-dom";
import AdminGuard from "./AdminGuard";

const { useSessionMock, signOutMock, adminFetchMock } = vi.hoisted(() => ({
  useSessionMock: vi.fn(),
  signOutMock: vi.fn(),
  adminFetchMock: vi.fn(),
}));

vi.mock("../lib/auth-client", () => ({
  authClient: { useSession: useSessionMock, signOut: signOutMock },
}));

vi.mock("../lib/api", async (importOriginal) => {
  const actual = await importOriginal<typeof import("../lib/api")>();
  return { ...actual, adminFetch: adminFetchMock };
});

import { AdminUnauthorizedError, ApiRequestError } from "../lib/api";

function LoginStub() {
  const location = useLocation();
  const expired = Boolean(
    (location.state as { sessionExpired?: boolean } | null)?.sessionExpired,
  );
  return <div>{expired ? "Sesi berakhir" : "Halaman login"}</div>;
}

function renderGuard() {
  return render(
    <MemoryRouter initialEntries={["/admin"]}>
      <Routes>
        <Route
          path="/admin"
          element={
            <AdminGuard>
              <div>Konten admin</div>
            </AdminGuard>
          }
        />
        <Route path="/admin/login" element={<LoginStub />} />
      </Routes>
    </MemoryRouter>,
  );
}

beforeEach(() => {
  useSessionMock.mockReset();
  signOutMock.mockReset();
  adminFetchMock.mockReset();
});

afterEach(() => {
  vi.clearAllMocks();
});

describe("AdminGuard", () => {
  it("redirects to the login page when there is no session", () => {
    useSessionMock.mockReturnValue({ data: null, isPending: false });

    renderGuard();

    expect(screen.getByText("Halaman login")).toBeInTheDocument();
    expect(adminFetchMock).not.toHaveBeenCalled();
  });

  it("shows the not-admin screen when /api/admin/me returns 403", async () => {
    useSessionMock.mockReturnValue({
      data: { session: { id: "s1" }, user: { email: "user@example.com" } },
      isPending: false,
    });
    adminFetchMock.mockRejectedValue(
      new ApiRequestError("Forbidden", 403, "forbidden"),
    );

    renderGuard();

    expect(await screen.findByText(/bukan admin/i)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /keluar/i })).toBeInTheDocument();
  });

  it("renders the children when the user is an admin", async () => {
    useSessionMock.mockReturnValue({
      data: { session: { id: "s1" }, user: { email: "admin@example.com" } },
      isPending: false,
    });
    adminFetchMock.mockResolvedValue({ userId: "user-1" });

    renderGuard();

    expect(await screen.findByText("Konten admin")).toBeInTheDocument();
  });

  it("redirects to login with an expired-session state on 401", async () => {
    useSessionMock.mockReturnValue({
      data: { session: { id: "s1" }, user: { email: "admin@example.com" } },
      isPending: false,
    });
    adminFetchMock.mockRejectedValue(new AdminUnauthorizedError());

    renderGuard();

    expect(await screen.findByText("Sesi berakhir")).toBeInTheDocument();
  });

  it("waits while the session is still loading", () => {
    useSessionMock.mockReturnValue({ data: null, isPending: true });

    renderGuard();

    expect(screen.queryByText("Halaman login")).not.toBeInTheDocument();
    expect(screen.getByText(/memuat/i)).toBeInTheDocument();
  });

  it("checks admin access once, not on every navigation", async () => {
    useSessionMock.mockReturnValue({
      data: { session: { id: "s1" }, user: { email: "admin@example.com" } },
      isPending: false,
    });
    adminFetchMock.mockResolvedValue({ userId: "user-1" });

    render(
      <MemoryRouter initialEntries={["/admin/articles"]}>
        <Routes>
          <Route
            path="/admin"
            element={
              <AdminGuard>
                <Outlet />
              </AdminGuard>
            }
          >
            <Route
              path="articles"
              element={
                <p>
                  artikel <Link to="/admin/faq">ke faq</Link>
                </p>
              }
            />
            <Route path="faq" element={<p>faq</p>} />
          </Route>
          <Route path="/admin/login" element={<LoginStub />} />
        </Routes>
      </MemoryRouter>,
    );

    expect(await screen.findByText(/artikel/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("link", { name: "ke faq" }));
    expect(await screen.findByText("faq")).toBeInTheDocument();
    expect(adminFetchMock).toHaveBeenCalledTimes(1);
  });
});
