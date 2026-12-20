import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import AdminLayout from "./AdminLayout";
import { ThemeProvider } from "./theme/ThemeProvider";

const { useSessionMock, signOutMock } = vi.hoisted(() => ({
  useSessionMock: vi.fn(),
  signOutMock: vi.fn(),
}));

vi.mock("../lib/auth-client", () => ({
  authClient: {
    useSession: useSessionMock,
    signOut: signOutMock,
  },
}));

function renderLayout(path: string) {
  render(
    <MemoryRouter initialEntries={[path]}>
      <ThemeProvider>
        <Routes>
          <Route path="/admin" element={<AdminLayout />}>
            <Route index element={<p>isi dashboard</p>} />
            <Route path="articles" element={<p>isi artikel</p>} />
          </Route>
        </Routes>
      </ThemeProvider>
    </MemoryRouter>,
  );
}

describe("AdminLayout", () => {
  beforeEach(() => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue({ ok: true }));
  });

  it("renders the shell with the session email", () => {
    useSessionMock.mockReturnValue({ data: { user: { email: "a@b.c" } } });
    renderLayout("/admin");
    expect(
      screen.getByRole("navigation", { name: /menu admin/i }),
    ).toBeInTheDocument();
    expect(screen.getAllByText("a@b.c").length).toBeGreaterThan(0);
    expect(screen.getByText(/all rights reserved/i)).toBeInTheDocument();
  });

  it("renders nested admin pages inside the shell", () => {
    useSessionMock.mockReturnValue({ data: null });
    renderLayout("/admin/articles");
    expect(screen.getByText("isi artikel")).toBeInTheDocument();
    expect(
      screen.getByRole("navigation", { name: /menu admin/i }),
    ).toBeInTheDocument();
  });
});
