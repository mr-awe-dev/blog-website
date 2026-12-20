import type { LucideIcon } from "lucide-react";
import MiniLineChart from "./MiniLineChart";
import { TONE_ICON_TILE, type Tone } from "./tones";

interface StatCardProps {
  label: string;
  value: number | string;
  detail?: string;
  icon: LucideIcon;
  tone: Tone;
  history: number[];
}

export default function StatCard({
  label,
  value,
  detail,
  icon: Icon,
  tone,
  history,
}: StatCardProps) {
  return (
    <div className="flex items-center gap-4 rounded-2xl border border-line bg-surface p-5 shadow-card">
      <span
        className={`flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl ${TONE_ICON_TILE[tone]}`}
      >
        <Icon className="h-6 w-6" aria-hidden="true" />
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-[13px] font-medium text-ink-secondary">{label}</p>
        <p className="mt-0.5 text-[26px] font-semibold leading-tight text-ink">
          {value}
        </p>
        <p className="mt-0.5 min-h-4 truncate text-xs text-ink-muted">
          {detail ?? ""}
        </p>
      </div>
      <span className="hidden shrink-0 xl:block">
        <MiniLineChart data={history} tone={tone} />
      </span>
    </div>
  );
}
