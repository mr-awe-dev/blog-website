import { describe, expect, it } from "vitest";
import { heroSlideSchema } from "./schemas";

const MEDIA_ID = "11111111-1111-4111-8111-111111111111";

describe("heroSlideSchema", () => {
  it("accepts a slide without an image", () => {
    expect(
      heroSlideSchema.safeParse({ mediaId: null, alt: "", visible: true })
        .success,
    ).toBe(true);
  });

  it("accepts a slide with a media id", () => {
    expect(
      heroSlideSchema.safeParse({
        mediaId: MEDIA_ID,
        alt: "Slide",
        visible: true,
      }).success,
    ).toBe(true);
  });

  it("rejects a media id that is not a uuid", () => {
    expect(
      heroSlideSchema.safeParse({
        mediaId: "bukan-uuid",
        alt: "",
        visible: true,
      }).success,
    ).toBe(false);
  });
});
