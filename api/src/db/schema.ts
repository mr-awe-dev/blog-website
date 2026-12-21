import {
  boolean,
  index,
  integer,
  pgEnum,
  pgTable,
  smallint,
  text,
  timestamp,
  uuid,
} from "drizzle-orm/pg-core";

export const articleStatus = pgEnum("article_status", ["draft", "published"]);
export const pageStatus = pgEnum("page_status", ["draft", "published"]);

export const adminUsers = pgTable("admin_users", {
  userId: text("user_id").primaryKey(),
  createdAt: timestamp("created_at", { withTimezone: true })
    .defaultNow()
    .notNull(),
});

export const mediaAssets = pgTable("media_assets", {
  id: uuid("id").primaryKey().defaultRandom(),
  bucket: text("bucket").notNull(),
  objectKey: text("object_key").notNull().unique(),
  alt: text("alt").notNull().default(""),
  mimeType: text("mime_type").notNull(),
  sizeBytes: integer("size_bytes").notNull(),
  width: integer("width"),
  height: integer("height"),
  createdAt: timestamp("created_at", { withTimezone: true })
    .defaultNow()
    .notNull(),
});

export const siteSettings = pgTable("site_settings", {
  id: smallint("id").primaryKey().default(1),
  siteName: text("site_name").notNull().default(""),
  brandName: text("brand_name").notNull().default(""),
  logoMediaId: uuid("logo_media_id").references(() => mediaAssets.id, {
    onDelete: "restrict",
  }),
  faviconMediaId: uuid("favicon_media_id").references(() => mediaAssets.id, {
    onDelete: "restrict",
  }),
  description: text("description").notNull().default(""),
  contactEmail: text("contact_email").notNull().default(""),
  contactInfo: text("contact_info").notNull().default(""),
  defaultSeoTitle: text("default_seo_title").notNull().default(""),
  defaultSeoDescription: text("default_seo_description").notNull().default(""),
  ogMediaId: uuid("og_media_id").references(() => mediaAssets.id, {
    onDelete: "restrict",
  }),
  createdAt: timestamp("created_at", { withTimezone: true })
    .defaultNow()
    .notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .defaultNow()
    .notNull(),
});

export const socialLinks = pgTable(
  "social_links",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    platform: text("platform").notNull(),
    url: text("url").notNull(),
    sortOrder: integer("sort_order").notNull().default(0),
    visible: boolean("visible").notNull().default(true),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [index("social_links_sort_order_idx").on(table.sortOrder)],
);

export const navigationItems = pgTable(
  "navigation_items",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    label: text("label").notNull(),
    href: text("href").notNull(),
    isExternal: boolean("is_external").notNull().default(false),
    sortOrder: integer("sort_order").notNull().default(0),
    visible: boolean("visible").notNull().default(true),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [index("navigation_items_sort_order_idx").on(table.sortOrder)],
);

export const headerSettings = pgTable("header_settings", {
  id: smallint("id").primaryKey().default(1),
  contactLabel: text("contact_label").notNull().default(""),
  contactHref: text("contact_href").notNull().default(""),
  visible: boolean("visible").notNull().default(true),
  createdAt: timestamp("created_at", { withTimezone: true })
    .defaultNow()
    .notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .defaultNow()
    .notNull(),
});

export const heroSettings = pgTable("hero_settings", {
  id: smallint("id").primaryKey().default(1),
  heading: text("heading").notNull().default(""),
  description: text("description").notNull().default(""),
  ctaLabel: text("cta_label").notNull().default(""),
  ctaUrl: text("cta_url").notNull().default(""),
  autoplay: boolean("autoplay").notNull().default(true),
  intervalMs: integer("interval_ms").notNull().default(5000),
  showControls: boolean("show_controls").notNull().default(true),
  visible: boolean("visible").notNull().default(true),
  createdAt: timestamp("created_at", { withTimezone: true })
    .defaultNow()
    .notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .defaultNow()
    .notNull(),
});

export const heroSlides = pgTable(
  "hero_slides",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    mediaId: uuid("media_id").references(() => mediaAssets.id, {
      onDelete: "restrict",
    }),
    alt: text("alt").notNull().default(""),
    sortOrder: integer("sort_order").notNull().default(0),
    visible: boolean("visible").notNull().default(true),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [index("hero_slides_sort_order_idx").on(table.sortOrder)],
);

export const trendingSettings = pgTable("trending_settings", {
  id: smallint("id").primaryKey().default(1),
  heading: text("heading").notNull().default(""),
  description: text("description").notNull().default(""),
  displayLimit: integer("display_limit").notNull().default(6),
  visible: boolean("visible").notNull().default(true),
  createdAt: timestamp("created_at", { withTimezone: true })
    .defaultNow()
    .notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .defaultNow()
    .notNull(),
});

export const articles = pgTable(
  "articles",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    slug: text("slug").notNull().unique(),
    title: text("title").notNull(),
    excerpt: text("excerpt").notNull().default(""),
    bodyMd: text("body_md").notNull().default(""),
    thumbnailMediaId: uuid("thumbnail_media_id").references(
      () => mediaAssets.id,
      { onDelete: "restrict" },
    ),
    imageAlt: text("image_alt").notNull().default(""),
    author: text("author").notNull().default(""),
    category: text("category").notNull().default(""),
    metaTitle: text("meta_title").notNull().default(""),
    metaDescription: text("meta_description").notNull().default(""),
    publishedAt: timestamp("published_at", { withTimezone: true }),
    status: articleStatus("status").notNull().default("draft"),
    isTrending: boolean("is_trending").notNull().default(false),
    sortOrder: integer("sort_order").notNull().default(0),
    visible: boolean("visible").notNull().default(true),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    index("articles_published_idx").on(table.status, table.publishedAt.desc()),
    index("articles_sort_order_idx").on(table.sortOrder),
  ],
);

export const pages = pgTable(
  "pages",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    slug: text("slug").notNull().unique(),
    title: text("title").notNull(),
    bodyMd: text("body_md").notNull().default(""),
    metaTitle: text("meta_title").notNull().default(""),
    metaDescription: text("meta_description").notNull().default(""),
    ogMediaId: uuid("og_media_id").references(() => mediaAssets.id, {
      onDelete: "restrict",
    }),
    status: pageStatus("status").notNull().default("draft"),
    visible: boolean("visible").notNull().default(true),
    sortOrder: integer("sort_order").notNull().default(0),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [index("pages_sort_order_idx").on(table.sortOrder)],
);

export const faqSettings = pgTable("faq_settings", {
  id: smallint("id").primaryKey().default(1),
  heading: text("heading").notNull().default(""),
  description: text("description").notNull().default(""),
  visible: boolean("visible").notNull().default(true),
  createdAt: timestamp("created_at", { withTimezone: true })
    .defaultNow()
    .notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .defaultNow()
    .notNull(),
});

export const faqs = pgTable(
  "faqs",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    question: text("question").notNull(),
    answer: text("answer").notNull(),
    mediaId: uuid("media_id").references(() => mediaAssets.id, {
      onDelete: "restrict",
    }),
    sortOrder: integer("sort_order").notNull().default(0),
    enabled: boolean("enabled").notNull().default(true),
    defaultOpen: boolean("default_open").notNull().default(false),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [index("faqs_sort_order_idx").on(table.sortOrder)],
);

export const footerSettings = pgTable("footer_settings", {
  id: smallint("id").primaryKey().default(1),
  brandDescription: text("brand_description").notNull().default(""),
  contactEmail: text("contact_email").notNull().default(""),
  newsletterHeading: text("newsletter_heading").notNull().default(""),
  newsletterDescription: text("newsletter_description").notNull().default(""),
  newsletterPlaceholder: text("newsletter_placeholder").notNull().default(""),
  newsletterButtonLabel: text("newsletter_button_label").notNull().default(""),
  copyrightText: text("copyright_text").notNull().default(""),
  termsUrl: text("terms_url").notNull().default(""),
  privacyUrl: text("privacy_url").notNull().default(""),
  createdAt: timestamp("created_at", { withTimezone: true })
    .defaultNow()
    .notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .defaultNow()
    .notNull(),
});

export const footerColumns = pgTable(
  "footer_columns",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    title: text("title").notNull(),
    sortOrder: integer("sort_order").notNull().default(0),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [index("footer_columns_sort_order_idx").on(table.sortOrder)],
);

export const footerLinks = pgTable(
  "footer_links",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    columnId: uuid("column_id")
      .notNull()
      .references(() => footerColumns.id, { onDelete: "cascade" }),
    label: text("label").notNull(),
    href: text("href").notNull(),
    sortOrder: integer("sort_order").notNull().default(0),
    visible: boolean("visible").notNull().default(true),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [index("footer_links_sort_order_idx").on(table.sortOrder)],
);

export const newsletterSubscribers = pgTable("newsletter_subscribers", {
  id: uuid("id").primaryKey().defaultRandom(),
  email: text("email").notNull().unique(),
  createdAt: timestamp("created_at", { withTimezone: true })
    .defaultNow()
    .notNull(),
});
