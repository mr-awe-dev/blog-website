interface StatusBadgeProps {
  status: "draft" | "published";
  visible?: boolean;
}

const BADGES = {
  draft: {
    label: "Draft",
    className: "border-amber-200 bg-amber-50 text-amber-700",
  },
  published: {
    label: "Terbit",
    className: "border-emerald-200 bg-emerald-50 text-emerald-700",
  },
  hidden: {
    label: "Tersembunyi",
    className: "border-slate-200 bg-slate-100 text-slate-600",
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
