interface StatusBadgeProps {
  status: "draft" | "published";
  visible?: boolean;
}

const BADGES = {
  draft: {
    label: "Draft",
    className: "border-accent-orange-line bg-accent-orange-soft text-ink",
  },
  published: {
    label: "Terbit",
    className: "border-brand-line bg-brand-soft text-brand-ink",
  },
  hidden: {
    label: "Tersembunyi",
    className: "border-line bg-surface-muted text-ink-secondary",
  },
} as const;

export default function StatusBadge({
  status,
  visible = true,
}: StatusBadgeProps) {
  const badge = visible ? BADGES[status] : BADGES.hidden;
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2 py-0.5 text-xs font-medium ${badge.className}`}
    >
      {badge.label}
    </span>
  );
}
