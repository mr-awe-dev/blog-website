import { describe, expect, it } from "vitest";
import { allowedIssuers, isAllowedIssuer } from "./verify";

const BASE_URL = "https://example.neon.tech/auth";

describe("issuer validation", () => {
  it("accepts both the origin and the full base URL", () => {
    expect(allowedIssuers(BASE_URL)).toEqual(
      expect.arrayContaining([
        "https://example.neon.tech",
        "https://example.neon.tech/auth",
      ]),
    );
    expect(isAllowedIssuer("https://example.neon.tech", BASE_URL)).toBe(true);
    expect(isAllowedIssuer("https://example.neon.tech/auth", BASE_URL)).toBe(
      true,
    );
  });

  it("ignores trailing slashes on the base URL", () => {
    const issuers = allowedIssuers(`${BASE_URL}/`);
    expect(issuers).toContain("https://example.neon.tech/auth");
    expect(issuers).not.toContain("https://example.neon.tech/auth/");
    expect(
      isAllowedIssuer("https://example.neon.tech/auth", `${BASE_URL}/`),
    ).toBe(true);
  });

  it("rejects other issuers and non-string claims", () => {
    expect(isAllowedIssuer("https://evil.example", BASE_URL)).toBe(false);
    expect(isAllowedIssuer("https://example.neon.tech/other", BASE_URL)).toBe(
      false,
    );
    expect(isAllowedIssuer(undefined, BASE_URL)).toBe(false);
    expect(isAllowedIssuer(42, BASE_URL)).toBe(false);
  });
});
