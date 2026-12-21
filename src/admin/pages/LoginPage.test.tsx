import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import LoginPage from "./LoginPage";

const { signInEmailMock, getSessionMock, hydrateSessionMock } = vi.hoisted(
  () => ({
    signInEmailMock: vi.fn(),
    getSessionMock: vi.fn(),
    hydrateSessionMock: vi.fn(),
  }),
);

vi.mock("../../lib/auth-client", () => ({
  authClient: {
    signIn: { email: signInEmailMock },
    getSession: getSessionMock,
    hydrateSession: hydrateSessionMock,
  },
}));

function renderPage(
  entry: string | { pathname: string; state: unknown } = "/admin/login",
) {
  return render(
    <MemoryRouter initialEntries={[entry]}>
      <Routes>
        <Route path="/admin/login" element={<LoginPage />} />
        <Route path="/admin" element={<div>Dashboard admin</div>} />
      </Routes>
    </MemoryRouter>,
  );
}

function fillAndSubmit(email = "admin@example.com", password = "rahasia123") {
  fireEvent.change(screen.getByLabelText("Email"), {
    target: { value: email },
  });
  fireEvent.change(screen.getByLabelText("Password"), {
    target: { value: password },
  });
  fireEvent.click(screen.getByRole("button", { name: /masuk/i }));
}

beforeEach(() => {
  signInEmailMock.mockReset();
  getSessionMock.mockReset().mockResolvedValue({ data: null, error: null });
  hydrateSessionMock.mockReset();
});

afterEach(() => {
  vi.clearAllMocks();
});

describe("LoginPage", () => {
  it("signs in with the entered email and password", async () => {
    signInEmailMock.mockResolvedValue({ data: { user: {} }, error: null });

    renderPage();
    fillAndSubmit("admin@example.com", "rahasia123");

    expect(await screen.findByText("Dashboard admin")).toBeInTheDocument();
    expect(signInEmailMock).toHaveBeenCalledWith({
      email: "admin@example.com",
      password: "rahasia123",
    });
  });

  it("hydrates the session atom with the fetched session before navigating", async () => {
    const session = { session: { id: "session-1" }, user: { id: "user-1" } };
    signInEmailMock.mockResolvedValue({
      data: { redirect: false, token: "token-1", user: session.user },
      error: null,
    });
    getSessionMock.mockResolvedValue({ data: session, error: null });

    renderPage();
    fillAndSubmit();

    expect(await screen.findByText("Dashboard admin")).toBeInTheDocument();
    expect(hydrateSessionMock).toHaveBeenCalledWith(session);
  });

  it("shows the server error message when sign in fails", async () => {
    signInEmailMock.mockResolvedValue({
      data: null,
      error: { message: "Email atau password salah", status: 401 },
    });

    renderPage();
    fillAndSubmit();

    expect(
      await screen.findByText("Email atau password salah"),
    ).toBeInTheDocument();
    expect(screen.queryByText("Dashboard admin")).not.toBeInTheDocument();
  });

  it("shows a banner when the session expired", () => {
    renderPage({ pathname: "/admin/login", state: { sessionExpired: true } });

    expect(
      screen.getByText("Sesi berakhir, silakan masuk lagi"),
    ).toBeInTheDocument();
  });

  it("toggles password visibility", () => {
    renderPage();

    const input = screen.getByLabelText("Password");
    expect(input).toHaveAttribute("type", "password");

    fireEvent.click(
      screen.getByRole("button", { name: /tampilkan password/i }),
    );
    expect(input).toHaveAttribute("type", "text");

    fireEvent.click(
      screen.getByRole("button", { name: /sembunyikan password/i }),
    );
    expect(input).toHaveAttribute("type", "password");
  });
});
