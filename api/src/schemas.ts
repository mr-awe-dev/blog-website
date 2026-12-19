import { z } from "zod";
import { isSafeHref } from "./lib/href";

const nullableUuid = z.uuid().nullable();
const safeHref = z.string().refine(isSafeHref);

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

export const socialLinkSchema = z.object({
  platform: z.string().min(1),
  url: safeHref,
  visible: z.boolean(),
});

export const navigationItemSchema = z.object({
  label: z.string().min(1),
  href: safeHref,
  isExternal: z.boolean(),
  visible: z.boolean(),
});

export const heroSlideSchema = z.object({
  mediaId: z.uuid(),
  alt: z.string(),
  visible: z.boolean(),
});

export const faqSchema = z.object({
  question: z.string().min(1),
  answer: z.string().min(1),
  mediaId: nullableUuid,
  enabled: z.boolean(),
  defaultOpen: z.boolean(),
});

export const footerColumnSchema = z.object({
  title: z.string().min(1),
});

export const footerLinkSchema = z.object({
  columnId: z.uuid(),
  label: z.string().min(1),
  href: safeHref,
  visible: z.boolean(),
});

export const visibleStatusSchema = z.object({ visible: z.boolean() });

export const enabledStatusSchema = z.object({ enabled: z.boolean() });

export const reorderSchema = z.object({ ids: z.array(z.uuid()) });
