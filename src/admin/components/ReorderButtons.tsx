interface ReorderButtonsProps {
  index: number;
  count: number;
  onMove: (toIndex: number) => void;
}

const buttonClass =
  "flex h-8 w-8 items-center justify-center rounded-lg border border-line text-ink-secondary transition-colors hover:bg-surface-muted disabled:cursor-not-allowed disabled:opacity-40";

export default function ReorderButtons({
  index,
  count,
  onMove,
}: ReorderButtonsProps) {
  return (
    <div className="flex items-center gap-1">
      <button
        type="button"
        aria-label="Naikkan urutan"
        title="Naik"
        disabled={index <= 0}
        onClick={() => onMove(index - 1)}
        className={buttonClass}
      >
        <svg
          aria-hidden="true"
          viewBox="0 0 20 20"
          fill="currentColor"
          className="h-4 w-4"
        >
          <path
            fillRule="evenodd"
            d="M10 17a.75.75 0 0 1-.75-.75V5.56L5.53 9.28a.75.75 0 0 1-1.06-1.06l5.25-5.25a.75.75 0 0 1 1.06 0l5.25 5.25a.75.75 0 0 1-1.06 1.06L10.75 5.56v10.69A.75.75 0 0 1 10 17Z"
            clipRule="evenodd"
          />
        </svg>
      </button>
      <button
        type="button"
        aria-label="Turunkan urutan"
        title="Turun"
        disabled={index >= count - 1}
        onClick={() => onMove(index + 1)}
        className={buttonClass}
      >
        <svg
          aria-hidden="true"
          viewBox="0 0 20 20"
          fill="currentColor"
          className="h-4 w-4"
        >
          <path
            fillRule="evenodd"
            d="M10 3a.75.75 0 0 1 .75.75v10.69l3.72-3.72a.75.75 0 1 1 1.06 1.06l-5.25 5.25a.75.75 0 0 1-1.06 0L3.97 11.78a.75.75 0 1 1 1.06-1.06l3.72 3.72V3.75A.75.75 0 0 1 10 3Z"
            clipRule="evenodd"
          />
        </svg>
      </button>
    </div>
  );
}
