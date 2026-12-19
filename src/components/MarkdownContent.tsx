import type { Components } from "react-markdown";
import ReactMarkdown from "react-markdown";

const components: Components = {
  h1: ({ children }) => (
    <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white mt-8 mb-4 first:mt-0">
      {children}
    </h2>
  ),
  h2: ({ children }) => (
    <h3 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white mt-8 mb-3">
      {children}
    </h3>
  ),
  h3: ({ children }) => (
    <h4 className="text-lg font-semibold text-slate-900 dark:text-white mt-6 mb-2">
      {children}
    </h4>
  ),
  p: ({ children }) => <p className="mb-4 last:mb-0">{children}</p>,
  a: ({ href, children }) => (
    <a
      href={href}
      className="text-primary font-medium underline underline-offset-2 hover:text-primary-dark transition-colors"
    >
      {children}
    </a>
  ),
  ul: ({ children }) => (
    <ul className="mb-4 list-disc space-y-1.5 pl-6">{children}</ul>
  ),
  ol: ({ children }) => (
    <ol className="mb-4 list-decimal space-y-1.5 pl-6">{children}</ol>
  ),
  li: ({ children }) => <li className="pl-1">{children}</li>,
  blockquote: ({ children }) => (
    <blockquote className="my-4 border-l-4 border-primary/50 pl-4 italic text-slate-500 dark:text-slate-400">
      {children}
    </blockquote>
  ),
  pre: ({ children }) => (
    <pre className="my-4 overflow-x-auto rounded-xl bg-slate-900 p-4 text-xs sm:text-sm text-slate-100 dark:bg-slate-950">
      {children}
    </pre>
  ),
  code: ({ children }) => (
    <code className="rounded bg-slate-200/70 px-1.5 py-0.5 font-mono text-[0.85em] text-slate-800 dark:bg-slate-800 dark:text-slate-200">
      {children}
    </code>
  ),
  hr: () => <hr className="my-8 border-slate-200 dark:border-slate-700" />,
  img: ({ src, alt }) => (
    <img
      src={src}
      alt={alt ?? ""}
      loading="lazy"
      className="my-4 w-full rounded-2xl"
    />
  ),
  strong: ({ children }) => (
    <strong className="font-semibold text-slate-900 dark:text-white">
      {children}
    </strong>
  ),
};

interface MarkdownContentProps {
  children: string;
}

const MarkdownContent = ({ children }: MarkdownContentProps) => (
  <div className="text-sm sm:text-base leading-relaxed text-slate-600 dark:text-slate-300 [&_pre_code]:bg-transparent [&_pre_code]:p-0 [&_pre_code]:text-inherit">
    <ReactMarkdown components={components}>{children}</ReactMarkdown>
  </div>
);

export default MarkdownContent;
