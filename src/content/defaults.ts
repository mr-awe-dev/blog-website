import type { PublicSiteContent } from "../../shared/types";

const HERO_DESCRIPTION =
  "We share common trends and strategies for improving your rental making sure in high demand of service unique blocks, you can nd making sure you stay.";

const FAQ_ANSWER =
  "Lorem Ipsum is simply dummy text of the printing and typesetting industry. Lorem Ipsum has been the industry's standard dummy text ever since the 1500s, when an unknown printer took a galley of type and scrambled it to make a type specimen book. It has survived not only five centuries, but also the leap into electronic typesetting, remaining essentially unchanged. It was popularised in the 1960s with the release of Letraset sheets containing Lorem Ipsum passages and more recently with desktop publishing. software like Aldus PageMaker including versions of Lorem Ipsum.";

const FAQ_SHORT_ANSWER =
  "Lorem Ipsum is simply dummy text of the printing and typesetting industry.";

export const defaultSiteContent: PublicSiteContent = {
  settings: {
    siteName: "Agrob Blog",
    brandName: "Agrob",
    logoUrl: null,
    faviconUrl: null,
    description: "Your one-stop solution to all needs!",
    contactEmail: "hello@agrob.com",
    contactInfo: "hello@agrob.com",
    defaultSeoTitle: "Agrob Blog",
    defaultSeoDescription: HERO_DESCRIPTION,
    ogImageUrl: null,
  },
  header: {
    contactLabel: "Contact",
    contactHref: "#",
    visible: true,
    navItems: [
      { id: "home", label: "Home", href: "/", isExternal: false },
      { id: "about", label: "About", href: "/about", isExternal: false },
      { id: "service", label: "Service", href: "/service", isExternal: false },
      { id: "blog", label: "Blog", href: "/blog", isExternal: false },
    ],
  },
  hero: {
    heading: "Sustainable Future\nInsights",
    description: HERO_DESCRIPTION,
    ctaLabel: "Learn More",
    ctaUrl: "#",
    autoplay: true,
    intervalMs: 5000,
    showControls: true,
    visible: true,
    slides: [
      {
        id: "slide-1",
        imageUrl:
          "https://images.unsplash.com/photo-1625246333195-78d9c38ad449?w=1200&h=500&fit=crop",
        alt: "Sustainable farming crop rows",
      },
      {
        id: "slide-2",
        imageUrl:
          "https://images.unsplash.com/photo-1500382017468-9049fed747ef?w=1200&h=500&fit=crop",
        alt: "Green wheat field at sunset",
      },
      {
        id: "slide-3",
        imageUrl:
          "https://images.unsplash.com/photo-1574323347407-f5e1ad6d020b?w=1200&h=500&fit=crop",
        alt: "Golden wheat harvest",
      },
    ],
  },
  trending: {
    heading: "Our Trending Article",
    description:
      "Common trends Lorem Ipsum is simply dummy text of the printing and typesetting industry. Lorem Ipsum has been the industry's standard dummy text ever since the 1500s, when an unknown printer took a galley",
    displayLimit: 6,
    visible: true,
  },
  faq: {
    heading: "Have a question?\nWe are here to answer.",
    description:
      "We share common trends and strategies for improving your rental making sure in high demand of service unique.",
    visible: true,
    items: [
      {
        id: "suppliers-mapping",
        question: "Suppliers Mapping",
        answer: FAQ_ANSWER,
        imageUrl:
          "https://images.unsplash.com/photo-1500382017468-9049fed747ef?w=400&h=250&fit=crop",
        defaultOpen: true,
      },
      {
        id: "risk-assessment",
        question: "Risk Assessment?",
        answer: FAQ_SHORT_ANSWER,
        imageUrl: null,
        defaultOpen: false,
      },
      {
        id: "eudr-impacted-companies",
        question: "Who is companies be impacted by eudr?",
        answer: FAQ_SHORT_ANSWER,
        imageUrl: null,
        defaultOpen: false,
      },
      {
        id: "small-companies-non-penalties",
        question: "Can small companies there for non-penalties?",
        answer: FAQ_SHORT_ANSWER,
        imageUrl: null,
        defaultOpen: false,
      },
      {
        id: "eudr-impacted-companies-2",
        question: "Who is companies be impacted by eudr?",
        answer: FAQ_SHORT_ANSWER,
        imageUrl: null,
        defaultOpen: false,
      },
    ],
  },
  footer: {
    brandDescription: "Your one-stop solution to all needs!",
    contactEmail: "hello@agrob.com",
    newsletterHeading: "Newsletter",
    newsletterDescription: "Get the latest Agrob insights in your inbox.",
    newsletterPlaceholder: "Enter your email here",
    newsletterButtonLabel: "Subscribe",
    copyrightText: "©2027, Agrob | All right reserved.",
    termsUrl: "#",
    privacyUrl: "#",
    socialLinks: [
      { id: "discord", platform: "discord", url: "#" },
      { id: "facebook", platform: "facebook", url: "#" },
      { id: "instagram", platform: "instagram", url: "#" },
      { id: "linkedin", platform: "linkedin", url: "#" },
    ],
    columns: [
      {
        id: "company",
        title: "Company",
        links: [
          { id: "company-service", label: "Service", href: "#" },
          { id: "company-about", label: "About", href: "#" },
          { id: "company-blog", label: "Blog", href: "#" },
          { id: "company-terms", label: "Terms", href: "#" },
          { id: "company-cookie-policy", label: "Cookie policy", href: "#" },
        ],
      },
      {
        id: "support",
        title: "Support",
        links: [
          { id: "support-how-it-works", label: "How it works", href: "#" },
          { id: "support-pricing", label: "Pricing", href: "#" },
          { id: "support-help-centre", label: "Help centre", href: "#" },
        ],
      },
    ],
  },
};
