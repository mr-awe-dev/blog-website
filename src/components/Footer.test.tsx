import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import Footer from "./Footer";
import { defaultSiteContent } from "../content/defaults";

const { apiSendMock } = vi.hoisted(() => ({ apiSendMock: vi.fn() }));

vi.mock("../lib/api", async (importOriginal) => {
  const actual = await importOriginal<typeof import("../lib/api")>();
  return { ...actual, apiSend: apiSendMock };
});

class IntersectionObserverStub {
  readonly root = null;
  readonly rootMargin = "";
  readonly thresholds: number[] = [];
  observe() {}
  unobserve() {}
  disconnect() {}
  takeRecords() {
    return [];
  }
}

beforeEach(() => {
  apiSendMock.mockReset();
  vi.stubGlobal("IntersectionObserver", IntersectionObserverStub);
});

function renderFooter(
  footer: typeof defaultSiteContent.footer = defaultSiteContent.footer,
) {
  return render(
    <MemoryRouter>
      <Footer footer={footer} />
    </MemoryRouter>,
  );
}

function submitNewsletter(email: string) {
  const input = screen.getByPlaceholderText(
    defaultSiteContent.footer.newsletterPlaceholder,
  );
  fireEvent.change(input, { target: { value: email } });
  const form = input.closest("form");
  expect(form).not.toBeNull();
  fireEvent.submit(form!);
}

describe("Footer", () => {
  it("subscribes the newsletter email through the API", async () => {
    apiSendMock.mockResolvedValue({ subscribed: true });

    renderFooter();
    submitNewsletter("tani@example.com");

    await waitFor(() =>
      expect(apiSendMock).toHaveBeenCalledWith("/api/public/newsletter", {
        method: "POST",
        body: { email: "tani@example.com" },
      }),
    );
    expect(
      await screen.findByText("Terima kasih! Email Anda sudah terdaftar."),
    ).toBeInTheDocument();
  });

  it("shows an inline error when the subscription fails", async () => {
    apiSendMock.mockRejectedValue(new Error("network down"));

    renderFooter();
    submitNewsletter("tani@example.com");

    expect(
      await screen.findByText(
        "Gagal mendaftar. Periksa email Anda lalu coba lagi.",
      ),
    ).toBeInTheDocument();
  });

  it("renders the privacy policy link from the CMS", () => {
    renderFooter({ ...defaultSiteContent.footer, privacyUrl: "/privasi" });

    expect(screen.getByRole("link", { name: "Privacy Policy" })).toHaveAttribute(
      "href",
      "/privasi",
    );
  });
});
