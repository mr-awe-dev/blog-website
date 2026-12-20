import { Link } from "react-router-dom";
import { ArrowRight, type LucideIcon } from "lucide-react";
import { TONE_CARD, TONE_ICON_TILE, type Tone } from "./tones";

interface QuickAccessCardProps {
  to: string;
  title: string;
  description: string;
  icon: LucideIcon;
  tone: Tone;
}

export default function QuickAccessCard({
  to,
  title,
  description,
  icon: Icon,
  tone,
}: QuickAccessCardProps) {
  return (
    <Link
      to={to}
      className={`group flex items-center gap-3 rounded-2xl border p-4 transition-colors hover:brightness-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand ${TONE_CARD[tone]}`}
    >
      <span
        className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${TONE_ICON_TILE[tone]}`}
      >
        <Icon className="h-5 w-5" aria-hidden="true" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-sm font-semibold text-ink">{title}</span>
        <span className="mt-0.5 block text-xs text-ink-muted">
          {description}
        </span>
      </span>
      <span
        aria-hidden="true"
        className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-line bg-surface text-ink-secondary transition-colors group-hover:text-brand"
      >
        <ArrowRight className="h-4 w-4" />
      </span>
    </Link>
  );
}
