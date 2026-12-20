import { useId } from "react";
import { TONE_CHART, type Tone } from "./tones";

const VIEW_WIDTH = 120;
const VIEW_HEIGHT = 48;
const TOP = 8;
const BOTTOM = 40;

function smoothPath(points: [number, number][]): string {
  if (points.length < 2) return "";
  let path = `M ${points[0][0]},${points[0][1]}`;
  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[i - 1] ?? points[i];
    const p1 = points[i];
    const p2 = points[i + 1];
    const p3 = points[i + 2] ?? p2;
    const cp1x = p1[0] + (p2[0] - p0[0]) / 6;
    const cp1y = p1[1] + (p2[1] - p0[1]) / 6;
    const cp2x = p2[0] - (p3[0] - p1[0]) / 6;
    const cp2y = p2[1] - (p3[1] - p1[1]) / 6;
    path += ` C ${cp1x},${cp1y} ${cp2x},${cp2y} ${p2[0]},${p2[1]}`;
  }
  return path;
}

export default function MiniLineChart({
  data,
  tone,
}: {
  data: number[];
  tone: Tone;
}) {
  const gradientId = `chart-${useId().replace(/:/g, "")}`;

  if (data.length === 0) return null;

  const min = Math.min(...data);
  const max = Math.max(...data);
  const span = max - min;

  const points: [number, number][] = data.map((value, index) => {
    const x =
      data.length === 1 ? 0 : (index / (data.length - 1)) * VIEW_WIDTH;
    const y =
      span === 0
        ? VIEW_HEIGHT / 2
        : BOTTOM - ((value - min) / span) * (BOTTOM - TOP);
    return [Math.round(x * 10) / 10, Math.round(y * 10) / 10];
  });

  const line = smoothPath(points);
  const area = `${line} L ${VIEW_WIDTH},${VIEW_HEIGHT} L 0,${VIEW_HEIGHT} Z`;

  return (
    <svg
      viewBox={`0 0 ${VIEW_WIDTH} ${VIEW_HEIGHT}`}
      className={`h-16 w-40 shrink-0 ${TONE_CHART[tone]}`}
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="currentColor" stopOpacity="0.16" />
          <stop offset="100%" stopColor="currentColor" stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d={area} fill={`url(#${gradientId})`} />
      <path
        d={line}
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
