import { existsSync } from "node:fs";
import { eq } from "drizzle-orm";
import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import * as schema from "../src/db/schema";

if (!process.env.DATABASE_URL_UNPOOLED) {
  if (!existsSync(".env.local")) {
    throw new Error(
      "DATABASE_URL_UNPOOLED is not set and .env.local was not found",
    );
  }
  process.loadEnvFile(".env.local");
}

const connectionString = process.env.DATABASE_URL_UNPOOLED;
if (!connectionString) {
  throw new Error("DATABASE_URL_UNPOOLED is not set");
}

const pool = new Pool({ connectionString, max: 1 });
const db = drizzle(pool, { schema });

const HERO_DESCRIPTION =
  "We share common trends and strategies for improving your rental making sure in high demand of service unique blocks, you can nd making sure you stay.";

const FAQ_ANSWER =
  "Lorem Ipsum is simply dummy text of the printing and typesetting industry. Lorem Ipsum has been the industry's standard dummy text ever since the 1500s, when an unknown printer took a galley of type and scrambled it to make a type specimen book. It has survived not only five centuries, but also the leap into electronic typesetting, remaining essentially unchanged. It was popularised in the 1960s with the release of Letraset sheets containing Lorem Ipsum passages and more recently with desktop publishing. software like Aldus PageMaker including versions of Lorem Ipsum.";

const FAQ_SHORT_ANSWER =
  "Lorem Ipsum is simply dummy text of the printing and typesetting industry.";

const ARTICLE_TITLE =
  "Delivery is reschedule for the next available time slot.";

const ARTICLE_EXCERPT =
  "Lorem ipsum dolor sit amet netussed consectetur. Enim viverra odio netus sed id. Consequat";

const ARTICLE_BODY = `# ${ARTICLE_TITLE}

${ARTICLE_EXCERPT}

We rebook the delivery to the next available time slot and send the new schedule by email.`;

const PAGE_BODY =
  "Halaman ini sedang dalam proses pembuatan. Kami sedang memprogramnya dengan kode terbaik!";

async function main(): Promise<void> {
  await db
    .insert(schema.siteSettings)
    .values({
      id: 1,
      siteName: "Agrob Blog",
      brandName: "Agrob",
      description: "Your one-stop solution to all needs!",
      contactEmail: "hello@agrob.com",
      contactInfo: "hello@agrob.com",
      defaultSeoTitle: "Agrob Blog",
      defaultSeoDescription: HERO_DESCRIPTION,
    })
    .onConflictDoNothing();

  await db
    .insert(schema.headerSettings)
    .values({
      id: 1,
      contactLabel: "Contact",
      contactHref: "#",
      visible: true,
    })
    .onConflictDoNothing();

  const navSeed = [
    { label: "Home", href: "/" },
    { label: "About", href: "/about" },
    { label: "Service", href: "/service" },
    { label: "Blog", href: "/blog" },
  ];
  const existingNavLabels = new Set(
    (
      await db
        .select({ label: schema.navigationItems.label })
        .from(schema.navigationItems)
    ).map((row) => row.label),
  );
  const missingNav = navSeed
    .map((item, index) => ({
      ...item,
      isExternal: false,
      sortOrder: index,
      visible: true,
    }))
    .filter((item) => !existingNavLabels.has(item.label));
  if (missingNav.length > 0) {
    await db.insert(schema.navigationItems).values(missingNav);
  }

  await db
    .insert(schema.heroSettings)
    .values({
      id: 1,
      heading: "Sustainable Future\nInsights",
      description: HERO_DESCRIPTION,
      ctaLabel: "Learn More",
      ctaUrl: "#",
      autoplay: true,
      intervalMs: 5000,
      showControls: true,
      visible: true,
    })
    .onConflictDoNothing();

  const slideSeed = [
    { alt: "Sustainable farming crop rows", sortOrder: 0 },
    { alt: "Green wheat field at sunset", sortOrder: 1 },
    { alt: "Golden wheat harvest", sortOrder: 2 },
  ];
  const existingSlideAlts = new Set(
    (
      await db.select({ alt: schema.heroSlides.alt }).from(schema.heroSlides)
    ).map((row) => row.alt),
  );
  const missingSlides = slideSeed
    .filter((slide) => !existingSlideAlts.has(slide.alt))
    .map((slide) => ({ ...slide, mediaId: null, visible: true }));
  if (missingSlides.length > 0) {
    await db.insert(schema.heroSlides).values(missingSlides);
  }

  await db
    .insert(schema.trendingSettings)
    .values({
      id: 1,
      heading: "Our Trending Article",
      description:
        "Common trends Lorem Ipsum is simply dummy text of the printing and typesetting industry. Lorem Ipsum has been the industry's standard dummy text ever since the 1500s, when an unknown printer took a galley",
      displayLimit: 6,
      visible: true,
    })
    .onConflictDoNothing();

  const articleSeed = Array.from({ length: 6 }, (_, index) => ({
    slug: `delivery-reschedule-slot-${index + 1}`,
    title: ARTICLE_TITLE,
    excerpt: ARTICLE_EXCERPT,
    bodyMd: ARTICLE_BODY,
    imageAlt: "",
    author: "",
    category: "",
    metaTitle: "",
    metaDescription: "",
    publishedAt: new Date(Date.now() - index * 86_400_000),
    status: "published" as const,
    isTrending: true,
    sortOrder: index,
    visible: true,
  }));
  for (const article of articleSeed) {
    await db
      .insert(schema.articles)
      .values(article)
      .onConflictDoNothing({ target: schema.articles.slug });
  }

  await db
    .insert(schema.faqSettings)
    .values({
      id: 1,
      heading: "Have a question?\nWe are here to answer.",
      description:
        "We share common trends and strategies for improving your rental making sure in high demand of service unique.",
      visible: true,
    })
    .onConflictDoNothing();

  const faqSeed = [
    { question: "Suppliers Mapping", answer: FAQ_ANSWER, defaultOpen: true },
    {
      question: "Risk Assessment?",
      answer: FAQ_SHORT_ANSWER,
      defaultOpen: false,
    },
    {
      question: "Who is companies be impacted by eudr?",
      answer: FAQ_SHORT_ANSWER,
      defaultOpen: false,
    },
    {
      question: "Can small companies there for non-penalties?",
      answer: FAQ_SHORT_ANSWER,
      defaultOpen: false,
    },
    {
      question: "Who is companies be impacted by eudr?",
      answer: FAQ_SHORT_ANSWER,
      defaultOpen: false,
    },
  ];
  const existingFaqKeys = new Set(
    (
      await db
        .select({
          question: schema.faqs.question,
          sortOrder: schema.faqs.sortOrder,
        })
        .from(schema.faqs)
    ).map((row) => `${row.sortOrder}:${row.question}`),
  );
  const missingFaqs = faqSeed
    .map((faq, index) => ({
      ...faq,
      sortOrder: index,
      enabled: true,
      mediaId: null,
    }))
    .filter((faq) => !existingFaqKeys.has(`${faq.sortOrder}:${faq.question}`));
  if (missingFaqs.length > 0) {
    await db.insert(schema.faqs).values(missingFaqs);
  }

  await db
    .insert(schema.footerSettings)
    .values({
      id: 1,
      brandDescription: "Your one-stop solution to all needs!",
      contactEmail: "hello@agrob.com",
      newsletterHeading: "Newsletter",
      newsletterDescription: "",
      newsletterPlaceholder: "Enter your email here",
      newsletterButtonLabel: "",
      copyrightText: "©2027, Agrob | All right reserved.",
      termsUrl: "#",
      privacyUrl: "#",
    })
    .onConflictDoNothing();

  const footerColumnSeed = [
    {
      title: "Company",
      links: ["Service", "About", "Blog", "Terms", "Cookie policy"],
    },
    { title: "Support", links: ["How it works", "Pricing", "Help centre"] },
  ];
  for (const [columnIndex, column] of footerColumnSeed.entries()) {
    const [existingColumn] = await db
      .select({ id: schema.footerColumns.id })
      .from(schema.footerColumns)
      .where(eq(schema.footerColumns.title, column.title))
      .limit(1);
    const columnId =
      existingColumn?.id ??
      (
        await db
          .insert(schema.footerColumns)
          .values({ title: column.title, sortOrder: columnIndex })
          .returning({ id: schema.footerColumns.id })
      )[0].id;

    const existingLinkLabels = new Set(
      (
        await db
          .select({ label: schema.footerLinks.label })
          .from(schema.footerLinks)
          .where(eq(schema.footerLinks.columnId, columnId))
      ).map((row) => row.label),
    );
    const missingLinks = column.links
      .map((label, index) => ({
        columnId,
        label,
        href: "#",
        sortOrder: index,
        visible: true,
      }))
      .filter((link) => !existingLinkLabels.has(link.label));
    if (missingLinks.length > 0) {
      await db.insert(schema.footerLinks).values(missingLinks);
    }
  }

  const socialSeed = ["discord", "facebook", "instagram", "linkedin"];
  const existingPlatforms = new Set(
    (
      await db
        .select({ platform: schema.socialLinks.platform })
        .from(schema.socialLinks)
    ).map((row) => row.platform),
  );
  const missingSocials = socialSeed
    .map((platform, index) => ({
      platform,
      url: "#",
      sortOrder: index,
      visible: true,
    }))
    .filter((link) => !existingPlatforms.has(link.platform));
  if (missingSocials.length > 0) {
    await db.insert(schema.socialLinks).values(missingSocials);
  }

  const pageSeed = [
    { slug: "about", title: "About Us", sortOrder: 0 },
    { slug: "service", title: "Our Services", sortOrder: 1 },
  ];
  for (const page of pageSeed) {
    await db
      .insert(schema.pages)
      .values({
        ...page,
        bodyMd: PAGE_BODY,
        metaTitle: page.title,
        metaDescription: PAGE_BODY,
        status: "published",
        visible: true,
      })
      .onConflictDoNothing({ target: schema.pages.slug });
  }

  console.log("Seed complete.");
}

main()
  .then(() => pool.end())
  .catch(async (error: unknown) => {
    console.error(error);
    process.exitCode = 1;
    await pool.end();
  });
