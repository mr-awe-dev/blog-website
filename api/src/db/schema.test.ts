import { describe, expect, it } from "vitest";
import * as schema from "./schema";

describe("cms schema", () => {
  it("exports every table from the content model", () => {
    const tables = [
      schema.adminUsers,
      schema.mediaAssets,
      schema.siteSettings,
      schema.socialLinks,
      schema.navigationItems,
      schema.headerSettings,
      schema.heroSettings,
      schema.heroSlides,
      schema.trendingSettings,
      schema.articles,
      schema.pages,
      schema.faqSettings,
      schema.faqs,
      schema.footerSettings,
      schema.footerColumns,
      schema.footerLinks,
      schema.newsletterSubscribers,
    ];

    expect(tables).toHaveLength(17);
    expect(tables.every((table) => table !== undefined)).toBe(true);
  });

  it("exports the status enums with draft and published values", () => {
    expect(schema.articleStatus.enumValues).toEqual(["draft", "published"]);
    expect(schema.pageStatus.enumValues).toEqual(["draft", "published"]);
  });
});
