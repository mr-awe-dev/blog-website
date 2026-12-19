import { describe, expect, it } from "vitest";
import { defaultSiteContent } from "./defaults";

function collectStrings(
  value: unknown,
  path: string,
  out: { path: string; value: string }[],
): void {
  if (typeof value === "string") {
    out.push({ path, value });
    return;
  }
  if (Array.isArray(value)) {
    value.forEach((item, index) =>
      collectStrings(item, `${path}[${index}]`, out),
    );
    return;
  }
  if (value !== null && typeof value === "object") {
    for (const [key, child] of Object.entries(value)) {
      collectStrings(child, path ? `${path}.${key}` : key, out);
    }
  }
}

describe("defaultSiteContent", () => {
  it("has no empty string fields", () => {
    const strings: { path: string; value: string }[] = [];
    collectStrings(defaultSiteContent, "", strings);

    expect(strings.length).toBeGreaterThan(0);
    expect(strings.filter((entry) => entry.value.trim() === "")).toEqual([]);
  });

  it("provides a hero with three slides", () => {
    expect(defaultSiteContent.hero).not.toBeNull();
    expect(defaultSiteContent.hero?.slides).toHaveLength(3);
  });
});
