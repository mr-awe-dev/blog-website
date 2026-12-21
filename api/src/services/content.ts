import { and, asc, count, eq, inArray, sql } from "drizzle-orm";
import type { NodePgDatabase } from "drizzle-orm/node-postgres";
import type {
  Paginated,
  PublicArticleDetail,
  PublicArticleSummary,
  PublicFaq,
  PublicFaqItem,
  PublicFooter,
  PublicHeader,
  PublicHero,
  PublicPage,
  PublicSiteContent,
  PublicSiteSettings,
  PublicTrending,
} from "../../../shared/types";
import type * as schema from "../db/schema";
import {
  articles,
  faqSettings,
  faqs,
  footerColumns,
  footerLinks,
  footerSettings,
  headerSettings,
  heroSettings,
  heroSlides,
  mediaAssets,
  navigationItems,
  newsletterSubscribers,
  pages,
  siteSettings,
  socialLinks,
  trendingSettings,
} from "../db/schema";
import { mediaUrl } from "../lib/media-url";

type Db = NodePgDatabase<typeof schema>;

async function mediaKeysById(
  db: Db,
  ids: ReadonlyArray<string | null>,
): Promise<Map<string, string>> {
  const uniqueIds = [...new Set(ids.filter((id): id is string => id !== null))];
  if (uniqueIds.length === 0) return new Map();
  const rows = await db
    .select({ id: mediaAssets.id, objectKey: mediaAssets.objectKey })
    .from(mediaAssets)
    .where(inArray(mediaAssets.id, uniqueIds));
  return new Map(rows.map((row) => [row.id, row.objectKey]));
}

function imageUrl(
  keys: Map<string, string>,
  mediaId: string | null,
): string | null {
  return mediaId ? mediaUrl(keys.get(mediaId)) : null;
}

function toFaqItems(
  rows: Array<{
    id: string;
    question: string;
    answer: string;
    mediaId: string | null;
    defaultOpen: boolean;
  }>,
  keys: Map<string, string>,
): PublicFaqItem[] {
  return rows.map((row) => ({
    id: row.id,
    question: row.question,
    answer: row.answer,
    imageUrl: imageUrl(keys, row.mediaId),
    defaultOpen: row.defaultOpen,
  }));
}

export async function getSiteContent(db: Db): Promise<PublicSiteContent> {
  const [
    settingsRows,
    headerRows,
    navRows,
    heroRows,
    slideRows,
    trendingRows,
    faqSettingsRows,
    faqRows,
    footerRows,
    socialRows,
    columnRows,
    linkRows,
  ] = await Promise.all([
    db.select().from(siteSettings).where(eq(siteSettings.id, 1)).limit(1),
    db.select().from(headerSettings).where(eq(headerSettings.id, 1)).limit(1),
    db
      .select()
      .from(navigationItems)
      .where(eq(navigationItems.visible, true))
      .orderBy(asc(navigationItems.sortOrder)),
    db.select().from(heroSettings).where(eq(heroSettings.id, 1)).limit(1),
    db
      .select()
      .from(heroSlides)
      .where(eq(heroSlides.visible, true))
      .orderBy(asc(heroSlides.sortOrder)),
    db
      .select()
      .from(trendingSettings)
      .where(eq(trendingSettings.id, 1))
      .limit(1),
    db.select().from(faqSettings).where(eq(faqSettings.id, 1)).limit(1),
    db
      .select()
      .from(faqs)
      .where(eq(faqs.enabled, true))
      .orderBy(asc(faqs.sortOrder)),
    db.select().from(footerSettings).where(eq(footerSettings.id, 1)).limit(1),
    db
      .select()
      .from(socialLinks)
      .where(eq(socialLinks.visible, true))
      .orderBy(asc(socialLinks.sortOrder)),
    db.select().from(footerColumns).orderBy(asc(footerColumns.sortOrder)),
    db
      .select()
      .from(footerLinks)
      .where(eq(footerLinks.visible, true))
      .orderBy(asc(footerLinks.sortOrder)),
  ]);

  const settingsRow = settingsRows[0];
  const headerRow = headerRows[0];
  const heroRow = heroRows[0];
  const trendingRow = trendingRows[0];
  const faqSettingsRow = faqSettingsRows[0];
  const footerRow = footerRows[0];

  const keys = await mediaKeysById(db, [
    settingsRow?.logoMediaId ?? null,
    settingsRow?.faviconMediaId ?? null,
    settingsRow?.ogMediaId ?? null,
    ...slideRows.map((slide) => slide.mediaId),
    ...faqRows.map((faq) => faq.mediaId),
  ]);

  const settings: PublicSiteSettings = {
    siteName: settingsRow?.siteName ?? "",
    brandName: settingsRow?.brandName ?? "",
    logoUrl: imageUrl(keys, settingsRow?.logoMediaId ?? null),
    faviconUrl: imageUrl(keys, settingsRow?.faviconMediaId ?? null),
    description: settingsRow?.description ?? "",
    contactEmail: settingsRow?.contactEmail ?? "",
    contactInfo: settingsRow?.contactInfo ?? "",
    defaultSeoTitle: settingsRow?.defaultSeoTitle ?? "",
    defaultSeoDescription: settingsRow?.defaultSeoDescription ?? "",
    ogImageUrl: imageUrl(keys, settingsRow?.ogMediaId ?? null),
  };

  const header: PublicHeader = {
    contactLabel: headerRow?.contactLabel ?? "",
    contactHref: headerRow?.contactHref ?? "",
    visible: headerRow?.visible ?? true,
    navItems: navRows.map((item) => ({
      id: item.id,
      label: item.label,
      href: item.href,
      isExternal: item.isExternal,
    })),
  };

  const hero: PublicHero | null = heroRow
    ? {
        heading: heroRow.heading,
        description: heroRow.description,
        ctaLabel: heroRow.ctaLabel,
        ctaUrl: heroRow.ctaUrl,
        autoplay: heroRow.autoplay,
        intervalMs: heroRow.intervalMs,
        showControls: heroRow.showControls,
        visible: heroRow.visible,
        slides: slideRows.map((slide) => ({
          id: slide.id,
          imageUrl: imageUrl(keys, slide.mediaId),
          alt: slide.alt,
        })),
      }
    : null;

  const trending: PublicTrending = {
    heading: trendingRow?.heading ?? "",
    description: trendingRow?.description ?? "",
    displayLimit: trendingRow?.displayLimit ?? 6,
    visible: trendingRow?.visible ?? true,
  };

  const faq: PublicFaq = {
    heading: faqSettingsRow?.heading ?? "",
    description: faqSettingsRow?.description ?? "",
    visible: faqSettingsRow?.visible ?? true,
    items: toFaqItems(faqRows, keys),
  };

  const footer: PublicFooter = {
    brandDescription: footerRow?.brandDescription ?? "",
    contactEmail: footerRow?.contactEmail ?? "",
    newsletterHeading: footerRow?.newsletterHeading ?? "",
    newsletterDescription: footerRow?.newsletterDescription ?? "",
    newsletterPlaceholder: footerRow?.newsletterPlaceholder ?? "",
    newsletterButtonLabel: footerRow?.newsletterButtonLabel ?? "",
    copyrightText: footerRow?.copyrightText ?? "",
    termsUrl: footerRow?.termsUrl ?? "",
    privacyUrl: footerRow?.privacyUrl ?? "",
    socialLinks: socialRows.map((link) => ({
      id: link.id,
      platform: link.platform,
      url: link.url,
    })),
    columns: columnRows.map((column) => ({
      id: column.id,
      title: column.title,
      links: linkRows
        .filter((link) => link.columnId === column.id)
        .map((link) => ({ id: link.id, label: link.label, href: link.href })),
    })),
  };

  return { settings, header, hero, trending, faq, footer };
}

const publishedArticleFilter = and(
  eq(articles.status, "published"),
  eq(articles.visible, true),
);

export interface PublishedArticleOptions {
  trending?: boolean;
}

export async function listPublishedArticles(
  db: Db,
  page: number,
  limit: number,
  options: PublishedArticleOptions = {},
): Promise<Paginated<PublicArticleSummary>> {
  const filter = options.trending
    ? and(publishedArticleFilter, eq(articles.isTrending, true))
    : publishedArticleFilter;
  const [rows, totalRows] = await Promise.all([
    db
      .select({
        id: articles.id,
        slug: articles.slug,
        title: articles.title,
        excerpt: articles.excerpt,
        thumbnailMediaId: articles.thumbnailMediaId,
        imageAlt: articles.imageAlt,
        author: articles.author,
        category: articles.category,
        publishedAt: articles.publishedAt,
        isTrending: articles.isTrending,
      })
      .from(articles)
      .where(filter)
      .orderBy(
        ...(options.trending
          ? [
              asc(articles.sortOrder),
              sql`${articles.publishedAt} desc nulls last`,
            ]
          : [sql`${articles.publishedAt} desc nulls last`]),
      )
      .limit(limit)
      .offset((page - 1) * limit),
    db.select({ value: count() }).from(articles).where(filter),
  ]);

  const keys = await mediaKeysById(
    db,
    rows.map((row) => row.thumbnailMediaId),
  );
  const total = Number(totalRows[0]?.value ?? 0);

  return {
    items: rows.map((row) => ({
      id: row.id,
      slug: row.slug,
      title: row.title,
      excerpt: row.excerpt,
      imageUrl: imageUrl(keys, row.thumbnailMediaId),
      imageAlt: row.imageAlt,
      author: row.author,
      category: row.category,
      publishedAt: row.publishedAt ? row.publishedAt.toISOString() : null,
      isTrending: row.isTrending,
    })),
    page,
    limit,
    total,
    totalPages: Math.ceil(total / limit),
  };
}

export async function getPublishedArticleBySlug(
  db: Db,
  slug: string,
): Promise<PublicArticleDetail | null> {
  const [row] = await db
    .select({
      id: articles.id,
      slug: articles.slug,
      title: articles.title,
      excerpt: articles.excerpt,
      thumbnailMediaId: articles.thumbnailMediaId,
      imageAlt: articles.imageAlt,
      author: articles.author,
      category: articles.category,
      publishedAt: articles.publishedAt,
      isTrending: articles.isTrending,
      bodyMd: articles.bodyMd,
      metaTitle: articles.metaTitle,
      metaDescription: articles.metaDescription,
    })
    .from(articles)
    .where(and(eq(articles.slug, slug), publishedArticleFilter))
    .limit(1);
  if (!row) return null;

  const keys = await mediaKeysById(db, [row.thumbnailMediaId]);

  return {
    id: row.id,
    slug: row.slug,
    title: row.title,
    excerpt: row.excerpt,
    imageUrl: imageUrl(keys, row.thumbnailMediaId),
    imageAlt: row.imageAlt,
    author: row.author,
    category: row.category,
    publishedAt: row.publishedAt ? row.publishedAt.toISOString() : null,
    isTrending: row.isTrending,
    bodyMd: row.bodyMd,
    metaTitle: row.metaTitle,
    metaDescription: row.metaDescription,
  };
}

export async function listEnabledFaqs(db: Db): Promise<PublicFaqItem[]> {
  const rows = await db
    .select({
      id: faqs.id,
      question: faqs.question,
      answer: faqs.answer,
      mediaId: faqs.mediaId,
      defaultOpen: faqs.defaultOpen,
    })
    .from(faqs)
    .where(eq(faqs.enabled, true))
    .orderBy(asc(faqs.sortOrder));
  const keys = await mediaKeysById(
    db,
    rows.map((row) => row.mediaId),
  );
  return toFaqItems(rows, keys);
}

export async function getPublishedPageBySlug(
  db: Db,
  slug: string,
): Promise<PublicPage | null> {
  const [row] = await db
    .select({
      id: pages.id,
      slug: pages.slug,
      title: pages.title,
      bodyMd: pages.bodyMd,
      metaTitle: pages.metaTitle,
      metaDescription: pages.metaDescription,
      ogMediaId: pages.ogMediaId,
    })
    .from(pages)
    .where(
      and(
        eq(pages.slug, slug),
        eq(pages.status, "published"),
        eq(pages.visible, true),
      ),
    )
    .limit(1);
  if (!row) return null;

  const keys = await mediaKeysById(db, [row.ogMediaId]);

  return {
    id: row.id,
    slug: row.slug,
    title: row.title,
    bodyMd: row.bodyMd,
    metaTitle: row.metaTitle,
    metaDescription: row.metaDescription,
    ogImageUrl: imageUrl(keys, row.ogMediaId),
  };
}

export async function subscribeNewsletter(
  db: Db,
  email: string,
): Promise<void> {
  await db
    .insert(newsletterSubscribers)
    .values({ email })
    .onConflictDoNothing();
}
