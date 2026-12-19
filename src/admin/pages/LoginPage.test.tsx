import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import LoginPage from "./LoginPage";

const { signInEmailMock } = vi.hoisted(() => ({ signInEmailMock: vi.fn() }));

vi.mock("../../lib/auth-client", () => ({
  authClient: { signIn: { email: signInEmailMock } },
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

  it("shows the server error message when sign in fails", async () => {
    signInEmailMock.mockResolvedValue({
      data: null,
      error: { message: "Email atau password salah", status: 401 },
    });

    renderPage();
    fillAndSubmit();

    expect(await screen.findByText("Email atau password salah")).toBeInTheDocument();
    expect(screen.queryByText("Dashboard admin")).not.toBeInTheDocument();
  });

  it("shows a banner when the session expired", () => {
    renderPage({ pathname: "/admin/login", state: { sessionExpired: true } });

    expect(
      screen.getByText("Sesi berakhir, silakan masuk lagi"),
    ).toBeInTheDocument();
  });
});
