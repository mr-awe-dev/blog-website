export interface ApiError {
  error: {
    code: string;
    message: string;
  };
}

export interface Paginated<T> {
  items: T[];
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface PublicNavItem {
  id: string;
  label: string;
  href: string;
  isExternal: boolean;
}

export interface PublicSocialLink {
  id: string;
  platform: string;
  url: string;
}

export interface PublicSiteSettings {
  siteName: string;
  brandName: string;
  logoUrl: string | null;
  faviconUrl: string | null;
  description: string;
  contactEmail: string;
  contactInfo: string;
  defaultSeoTitle: string;
  defaultSeoDescription: string;
  ogImageUrl: string | null;
}

export interface PublicHeader {
  contactLabel: string;
  contactHref: string;
  visible: boolean;
  navItems: PublicNavItem[];
}

export interface PublicHeroSlide {
  id: string;
  imageUrl: string | null;
  alt: string;
}

export interface PublicHero {
  heading: string;
  description: string;
  ctaLabel: string;
  ctaUrl: string;
  autoplay: boolean;
  intervalMs: number;
  showControls: boolean;
  visible: boolean;
  slides: PublicHeroSlide[];
}

export interface PublicTrending {
  heading: string;
  description: string;
  displayLimit: number;
  visible: boolean;
}

export interface PublicFaqItem {
  id: string;
  question: string;
  answer: string;
  imageUrl: string | null;
  defaultOpen: boolean;
}

export interface PublicFaq {
  heading: string;
  description: string;
  visible: boolean;
  items: PublicFaqItem[];
}

export interface PublicFooterLink {
  id: string;
  label: string;
  href: string;
}

export interface PublicFooterColumn {
  id: string;
  title: string;
  links: PublicFooterLink[];
}

export interface PublicFooter {
  brandDescription: string;
  contactEmail: string;
  newsletterHeading: string;
  newsletterDescription: string;
  newsletterPlaceholder: string;
  newsletterButtonLabel: string;
  copyrightText: string;
  termsUrl: string;
  privacyUrl: string;
  socialLinks: PublicSocialLink[];
  columns: PublicFooterColumn[];
}

export interface PublicSiteContent {
  settings: PublicSiteSettings;
  header: PublicHeader;
  hero: PublicHero | null;
  trending: PublicTrending;
  faq: PublicFaq;
  footer: PublicFooter;
}

export interface PublicArticleSummary {
  id: string;
  slug: string;
  title: string;
  excerpt: string;
  imageUrl: string | null;
  imageAlt: string;
  author: string;
  category: string;
  publishedAt: string | null;
  isTrending: boolean;
}

export interface PublicArticleDetail extends PublicArticleSummary {
  bodyMd: string;
  metaTitle: string;
  metaDescription: string;
}

export interface PublicPage {
  id: string;
  slug: string;
  title: string;
  bodyMd: string;
  metaTitle: string;
  metaDescription: string;
  ogImageUrl: string | null;
}
