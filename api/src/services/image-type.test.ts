import { describe, expect, it } from "vitest";
import { detectImageType } from "./image-type";

const bytes = (...values: number[]) => Uint8Array.from(values);

const jpeg = bytes(
  0xff,
  0xd8,
  0xff,
  0xe0,
  0x00,
  0x10,
  0x4a,
  0x46,
  0x49,
  0x46,
  0x00,
);
const png = bytes(
  0x89,
  0x50,
  0x4e,
  0x47,
  0x0d,
  0x0a,
  0x1a,
  0x0a,
  0x00,
  0x00,
  0x00,
  0x0d,
);
const gif = bytes(0x47, 0x49, 0x46, 0x38, 0x39, 0x61, 0x01, 0x00);
const webp = bytes(
  0x52,
  0x49,
  0x46,
  0x46,
  0x24,
  0x00,
  0x00,
  0x00,
  0x57,
  0x45,
  0x42,
  0x50,
);
const avif = bytes(
  0x00,
  0x00,
  0x00,
  0x20,
  0x66,
  0x74,
  0x79,
  0x70,
  0x61,
  0x76,
  0x69,
  0x66,
);
const exe = bytes(0x4d, 0x5a, 0x90, 0x00, 0x03, 0x00, 0x00, 0x00);

describe("detectImageType", () => {
  it("detects a JPEG buffer", () => {
    expect(detectImageType(jpeg)).toBe("image/jpeg");
  });

  it("detects PNG, GIF, WEBP and AVIF signatures", () => {
    expect(detectImageType(png)).toBe("image/png");
    expect(detectImageType(gif)).toBe("image/gif");
    expect(detectImageType(webp)).toBe("image/webp");
    expect(detectImageType(avif)).toBe("image/avif");
  });

  it("rejects an EXE buffer even when it was named .jpg", () => {
    expect(detectImageType(exe)).toBeNull();
  });

  it("rejects an empty buffer", () => {
    expect(detectImageType(new Uint8Array())).toBeNull();
  });

  it("rejects truncated signatures", () => {
    expect(detectImageType(png.slice(0, 4))).toBeNull();
    expect(detectImageType(webp.slice(0, 10))).toBeNull();
    expect(detectImageType(avif.slice(0, 8))).toBeNull();
  });

  it("rejects an SVG buffer", () => {
    const svg = new TextEncoder().encode(
      '<svg xmlns="http://www.w3.org/2000/svg"></svg>',
    );
    expect(detectImageType(svg)).toBeNull();
  });
});
