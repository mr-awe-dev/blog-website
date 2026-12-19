import { useState } from "react";
import ReactMarkdown from "react-markdown";

interface MarkdownEditorProps {
  id: string;
  value: string;
  onChange: (value: string) => void;
  rows?: number;
  placeholder?: string;
}

export default function MarkdownEditor({
  id,
  value,
  onChange,
  rows = 14,
  placeholder,
}: MarkdownEditorProps) {
  const [mode, setMode] = useState<"write" | "preview">("write");

  const tabClass = (active: boolean) =>
    `rounded-lg px-3 py-1.5 text-sm font-medium transition-colors ${
      active
        ? "bg-emerald-600 text-white"
        : "text-slate-600 hover:bg-slate-100"
    }`;

  return (
    <div className="overflow-hidden rounded-xl border border-slate-200">
      <div
        role="toolbar"
        aria-label="Mode editor markdown"
        className="flex items-center gap-1 border-b border-slate-200 bg-slate-50 px-2 py-1.5"
      >
        <button
          type="button"
          aria-pressed={mode === "write"}
          onClick={() => setMode("write")}
          className={tabClass(mode === "write")}
        >
          Tulis
        </button>
        <button
          type="button"
          aria-pressed={mode === "preview"}
          onClick={() => setMode("preview")}
          className={tabClass(mode === "preview")}
        >
          Preview
        </button>
      </div>

      {mode === "write" ? (
        <textarea
          id={id}
          rows={rows}
          value={value}
          placeholder={placeholder}
          onChange={(event) => onChange(event.target.value)}
          className="w-full resize-y bg-white px-3 py-2 font-mono text-sm text-slate-900 outline-none focus:ring-2 focus:ring-inset focus:ring-emerald-500/30"
        />
      ) : (
        <div
          role="region"
          aria-label="Pratinjau markdown"
          className="min-h-[200px] px-4 py-3 text-sm text-slate-700 [&_a]:text-emerald-600 [&_a]:underline [&_blockquote]:border-l-2 [&_blockquote]:border-slate-200 [&_blockquote]:pl-3 [&_blockquote]:text-slate-500 [&_code]:rounded [&_code]:bg-slate-100 [&_code]:px-1 [&_h1]:text-xl [&_h1]:font-semibold [&_h2]:text-lg [&_h2]:font-semibold [&_h3]:font-semibold [&_li]:ml-5 [&_ol]:list-decimal [&_p]:my-2 [&_ul]:list-disc"
        >
          {value.trim() ? (
            <ReactMarkdown>{value}</ReactMarkdown>
          ) : (
            <p className="text-slate-400">Belum ada konten untuk dipratinjau.</p>
          )}
        </div>
      )}
    </div>
  );
}
