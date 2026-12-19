import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import SetupPage from "./SetupPage";

const mocks = vi.hoisted(() => ({
  signUpEmail: vi.fn(),
  signInEmail: vi.fn(),
  getSession: vi.fn(),
  hydrateSession: vi.fn(),
  apiGet: vi.fn(),
  adminFetch: vi.fn(),
}));

vi.mock("../../lib/auth-client", () => ({
  authClient: {
    signUp: { email: mocks.signUpEmail },
    signIn: { email: mocks.signInEmail },
    getSession: mocks.getSession,
    hydrateSession: mocks.hydrateSession,
  },
}));

vi.mock("../../lib/api", () => ({
  apiGet: mocks.apiGet,
  adminFetch: mocks.adminFetch,
}));

function renderPage() {
  return render(
    <MemoryRouter initialEntries={["/admin/setup"]}>
      <Routes>
        <Route path="/admin/setup" element={<SetupPage />} />
        <Route path="/admin" element={<div>Dashboard admin</div>} />
      </Routes>
    </MemoryRouter>,
  );
}

async function fillAndSubmit() {
  fireEvent.change(await screen.findByLabelText("Nama"), {
    target: { value: "Admin" },
  });
  fireEvent.change(screen.getByLabelText("Email"), {
    target: { value: "admin@example.com" },
  });
  fireEvent.change(screen.getByLabelText("Password"), {
    target: { value: "rahasia123" },
  });
  fireEvent.change(screen.getByLabelText("Konfirmasi Password"), {
    target: { value: "rahasia123" },
  });
  fireEvent.click(screen.getByRole("button", { name: /buat akun admin/i }));
}

beforeEach(() => {
  for (const mock of Object.values(mocks)) mock.mockReset();
  mocks.apiGet.mockResolvedValue({ setupRequired: true });
  mocks.adminFetch.mockResolvedValue({ promoted: true });
  mocks.getSession.mockResolvedValue({ data: null, error: null });
});

afterEach(() => {
  vi.clearAllMocks();
});

describe("SetupPage", () => {
  it("hydrates the session when an existing account is signed in for bootstrap", async () => {
    const session = { session: { id: "session-1" }, user: { id: "user-1" } };
    mocks.signUpEmail.mockResolvedValue({
      data: null,
      error: { message: "Akun sudah ada" },
    });
    mocks.signInEmail.mockResolvedValue({ data: {}, error: null });
    mocks.getSession.mockResolvedValue({ data: session, error: null });

    renderPage();
    await fillAndSubmit();

    expect(await screen.findByText("Dashboard admin")).toBeInTheDocument();
    expect(mocks.hydrateSession).toHaveBeenCalledWith(session);
  });
});
