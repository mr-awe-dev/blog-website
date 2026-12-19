import { describe, expect, it, vi } from "vitest";

vi.hoisted(() => {
  window.matchMedia =
    window.matchMedia ??
    ((query: string) =>
      ({
        matches: false,
        media: query,
        onchange: null,
        addListener: () => {},
        removeListener: () => {},
        addEventListener: () => {},
        removeEventListener: () => {},
        dispatchEvent: () => false,
      }) as unknown as MediaQueryList);
});

import { render } from "@testing-library/react";
import FAQSection from "./FAQSection";
import { defaultSiteContent } from "../content/defaults";

describe("FAQSection", () => {
  it("renders nothing when the CMS hides the section", () => {
    const { container } = render(
      <FAQSection section={{ ...defaultSiteContent.faq, visible: false }} />,
    );

    expect(container).toBeEmptyDOMElement();
  });
});
