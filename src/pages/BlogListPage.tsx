import { useEffect, useState } from "react";
import type { Paginated, PublicArticleSummary } from "../../shared/types";
import ArticleCard from "../components/ArticleCard";
import { apiGet } from "../lib/api";
import { useDocumentMeta } from "../lib/use-document-meta";

const PAGE_SIZE = 9;

const BlogListPage = () => {
  const [page, setPage] = useState(1);
  const [attempt, setAttempt] = useState(0);
  const [result, setResult] = useState<Paginated<PublicArticleSummary> | null>(
    null,
  );
  const [isLoading, setIsLoading] = useState(true);
  const [hasError, setHasError] = useState(false);

  useDocumentMeta({ title: "Blog" });

  useEffect(() => {
    let active = true;
    setIsLoading(true);
    setHasError(false);

    apiGet<Paginated<PublicArticleSummary>>(
      `/api/public/articles?page=${page}&limit=${PAGE_SIZE}`,
    )
      .then((data) => {
        if (active) setResult(data ?? null);
      })
      .catch(() => {
        if (active) {
          setResult(null);
          setHasError(true);
        }
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });

    return () => {
      active = false;
    };
  }, [page, attempt]);

  const articles = result?.items ?? [];
  const totalPages = result?.totalPages ?? 1;

  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-6 py-10 sm:py-16">
      <div className="mb-8 sm:mb-10">
        <h1 className="text-2xl sm:text-3xl lg:text-4xl font-bold text-slate-900 dark:text-white mb-3 sm:mb-4">
          Blog
        </h1>
        <p className="text-slate-600 dark:text-slate-300 text-xs sm:text-sm leading-relaxed max-w-3xl">
          Artikel dan wawasan seputar pertanian modern, tips bercocok tanam,
          dan cerita dari lapangan.
        </p>
      </div>

      {isLoading && (
        <p className="py-16 text-center text-sm text-slate-500 dark:text-slate-400">
          Memuat artikel...
        </p>
      )}

      {!isLoading && hasError && (
        <div className="glass rounded-3xl p-10 sm:p-16 text-center">
          <p className="text-sm text-slate-600 dark:text-slate-300 mb-4">
            Gagal memuat artikel. Periksa koneksi Anda lalu coba lagi.
          </p>
          <button
            type="button"
            onClick={() => setAttempt((current) => current + 1)}
            className="inline-flex items-center gap-2 px-6 py-3 glass border border-primary/30 text-primary rounded-full font-medium hover:bg-primary hover:text-white transition-all duration-300 shadow-sm"
          >
            Coba lagi
          </button>
        </div>
      )}

      {!isLoading && !hasError && articles.length === 0 && (
        <div className="glass rounded-3xl p-10 sm:p-16 text-center">
          <h2 className="text-lg font-semibold text-slate-900 dark:text-white mb-2">
            Belum ada artikel
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-300">
            Artikel baru akan segera tumbuh di kebun ini.
          </p>
        </div>
      )}

      {!isLoading && !hasError && articles.length > 0 && (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
            {articles.map((article) => (
              <ArticleCard
                key={article.id}
                image={article.imageUrl ?? ""}
                title={article.title}
                description={article.excerpt}
                href={`/blog/${article.slug}`}
              />
            ))}
          </div>

          {totalPages > 1 && (
            <nav
              aria-label="Navigasi halaman artikel"
              className="mt-10 flex items-center justify-center gap-3 sm:gap-4"
            >
              <button
                type="button"
                onClick={() =>
                  setPage((current) => Math.max(current - 1, 1))
                }
                disabled={page <= 1}
                className="glass rounded-full px-5 py-2.5 text-sm font-medium text-slate-700 dark:text-slate-200 transition-colors hover:text-primary disabled:cursor-not-allowed disabled:opacity-40"
              >
                Sebelumnya
              </button>
              <span className="text-xs sm:text-sm text-slate-600 dark:text-slate-300">
                Halaman {page} dari {totalPages}
              </span>
              <button
                type="button"
                onClick={() =>
                  setPage((current) => Math.min(current + 1, totalPages))
                }
                disabled={page >= totalPages}
                className="glass rounded-full px-5 py-2.5 text-sm font-medium text-slate-700 dark:text-slate-200 transition-colors hover:text-primary disabled:cursor-not-allowed disabled:opacity-40"
              >
                Berikutnya
              </button>
            </nav>
          )}
        </>
      )}
    </main>
  );
};

export default BlogListPage;
