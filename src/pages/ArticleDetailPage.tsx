import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import type { PublicArticleDetail } from "../../shared/types";
import ImageWithFallback from "../components/ImageWithFallback";
import MarkdownContent from "../components/MarkdownContent";
import { ApiRequestError, apiGet } from "../lib/api";
import { useDocumentMeta } from "../lib/use-document-meta";
import NotFound from "./NotFound";

type LoadState = "loading" | "ready" | "notfound" | "error";

function formatDate(value: string | null): string | null {
  if (!value) return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  return date.toLocaleDateString("id-ID", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

const backLinkClassName =
  "inline-flex items-center gap-2 text-sm font-medium text-primary hover:text-primary-dark transition-colors";

const ArticleDetailPage = () => {
  const { slug } = useParams();
  const [article, setArticle] = useState<PublicArticleDetail | null>(null);
  const [state, setState] = useState<LoadState>("loading");

  useDocumentMeta({
    title: article?.metaTitle || article?.title,
    description: article?.metaDescription || article?.excerpt,
    ogImage: article?.imageUrl,
  });

  useEffect(() => {
    if (!slug) {
      setState("notfound");
      return;
    }

    let active = true;
    setState("loading");
    setArticle(null);

    apiGet<PublicArticleDetail>(
      `/api/public/articles/${encodeURIComponent(slug)}`,
    )
      .then((data) => {
        if (!active) return;
        setArticle(data);
        setState(data ? "ready" : "notfound");
      })
      .catch((error: unknown) => {
        if (!active) return;
        setState(
          error instanceof ApiRequestError && error.status === 404
            ? "notfound"
            : "error",
        );
      });

    return () => {
      active = false;
    };
  }, [slug]);

  if (state === "notfound") {
    return <NotFound />;
  }

  if (state === "error") {
    return (
      <div className="max-w-4xl mx-auto px-4 sm:px-6 py-10 sm:py-16">
        <div className="glass rounded-3xl p-10 sm:p-16 text-center">
          <p className="text-sm text-slate-600 dark:text-slate-300 mb-4">
            Gagal memuat artikel. Periksa koneksi Anda lalu coba lagi.
          </p>
          <Link to="/blog" className={backLinkClassName}>
            Kembali ke Blog
          </Link>
        </div>
      </div>
    );
  }

  if (state !== "ready" || !article) {
    return (
      <div className="max-w-4xl mx-auto px-4 sm:px-6 py-10 sm:py-16">
        <p className="py-16 text-center text-sm text-slate-500 dark:text-slate-400">
          Memuat artikel...
        </p>
      </div>
    );
  }

  const publishedLabel = formatDate(article.publishedAt);

  return (
    <article className="max-w-4xl mx-auto px-4 sm:px-6 py-10 sm:py-16">
      <Link to="/blog" className={`${backLinkClassName} mb-6`}>
        <svg
          width="16"
          height="16"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M19 12H5M12 19l-7-7 7-7" />
        </svg>
        Kembali ke Blog
      </Link>

      <header className="mb-6 sm:mb-8">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2 text-xs text-slate-500 dark:text-slate-400 mb-3">
          {article.category && (
            <span className="glass rounded-full px-3 py-1 font-medium text-primary">
              {article.category}
            </span>
          )}
          {article.author && <span>{article.author}</span>}
          {publishedLabel && (
            <time dateTime={article.publishedAt ?? undefined}>
              {publishedLabel}
            </time>
          )}
        </div>
        <h1 className="text-3xl sm:text-4xl lg:text-5xl font-bold text-slate-900 dark:text-white leading-tight">
          {article.title}
        </h1>
        {article.excerpt && (
          <p className="mt-4 text-sm sm:text-base text-slate-600 dark:text-slate-300 leading-relaxed">
            {article.excerpt}
          </p>
        )}
      </header>

      {article.imageUrl && (
        <div className="glass relative rounded-3xl overflow-hidden mb-8">
          <ImageWithFallback
            src={article.imageUrl}
            alt={article.imageAlt || article.title}
            className="w-full h-64 sm:h-96 object-cover"
          />
        </div>
      )}

      <div className="glass-strong rounded-3xl p-6 sm:p-10 shadow-sm">
        <MarkdownContent>{article.bodyMd}</MarkdownContent>
      </div>
    </article>
  );
};

export default ArticleDetailPage;
