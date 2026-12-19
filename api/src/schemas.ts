import { z } from "zod";

const nullableUuid = z.uuid().nullable();

export const siteSettingsSchema = z.object({
  siteName: z.string(),
  brandName: z.string(),
  logoMediaId: nullableUuid,
  faviconMediaId: nullableUuid,
  description: z.string(),
  contactEmail: z.string(),
  contactInfo: z.string(),
  defaultSeoTitle: z.string(),
  defaultSeoDescription: z.string(),
  ogMediaId: nullableUuid,
});

export const headerSettingsSchema = z.object({
  contactLabel: z.string(),
  contactHref: z.string(),
  visible: z.boolean(),
});

export const heroSettingsSchema = z.object({
  heading: z.string(),
  description: z.string(),
  ctaLabel: z.string(),
  ctaUrl: z.string(),
  autoplay: z.boolean(),
  intervalMs: z.number().int().positive(),
  showControls: z.boolean(),
  visible: z.boolean(),
});

export const trendingSettingsSchema = z.object({
  heading: z.string(),
  description: z.string(),
  displayLimit: z.number().int().positive(),
  visible: z.boolean(),
});

export const faqSettingsSchema = z.object({
  heading: z.string(),
  description: z.string(),
  visible: z.boolean(),
});

export const footerSettingsSchema = z.object({
  brandDescription: z.string(),
  contactEmail: z.string(),
  newsletterHeading: z.string(),
  newsletterDescription: z.string(),
  newsletterPlaceholder: z.string(),
  newsletterButtonLabel: z.string(),
  copyrightText: z.string(),
  termsUrl: z.string(),
  privacyUrl: z.string(),
});
