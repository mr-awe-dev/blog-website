export type Tone = "brand" | "violet" | "orange" | "blue" | "teal" | "neutral";

export const TONE_ICON_TILE: Record<Tone, string> = {
  brand: "bg-brand-soft text-brand",
  violet: "bg-accent-violet-soft text-accent-violet",
  orange: "bg-accent-orange-soft text-accent-orange",
  blue: "bg-accent-blue-soft text-accent-blue",
  teal: "bg-accent-teal-soft text-accent-teal",
  neutral: "bg-accent-neutral-soft text-ink-secondary",
};

export const TONE_CARD: Record<Tone, string> = {
  brand: "border-brand-line bg-brand-wash",
  violet: "border-accent-violet-line bg-accent-violet-wash",
  orange: "border-accent-orange-line bg-accent-orange-wash",
  blue: "border-accent-blue-line bg-accent-blue-wash",
  teal: "border-accent-teal-line bg-accent-teal-wash",
  neutral: "border-accent-neutral-line bg-accent-neutral-wash",
};

export const TONE_CHART: Record<Tone, string> = {
  brand: "text-brand",
  violet: "text-accent-violet",
  orange: "text-accent-orange",
  blue: "text-accent-blue",
  teal: "text-accent-teal",
  neutral: "text-ink-muted",
};
