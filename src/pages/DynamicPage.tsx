import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import type { PublicPage } from "../../shared/types";
import MarkdownContent from "../components/MarkdownContent";
import { ApiRequestError, apiGet } from "../lib/api";
import { useDocumentMeta } from "../lib/use-document-meta";
import NotFound from "./NotFound";

type LoadState = "loading" | "ready" | "notfound" | "error";

const DynamicPage = () => {
  const { slug } = useParams();
  const [page, setPage] = useState<PublicPage | null>(null);
  const [state, setState] = useState<LoadState>("loading");

  useDocumentMeta({
    title: page?.metaTitle || page?.title,
    description: page?.metaDescription,
    ogImage: page?.ogImageUrl,
  });

  useEffect(() => {
    if (!slug) {
      setState("notfound");
      return;
    }

    let active = true;
    setState("loading");
    setPage(null);

    apiGet<PublicPage>(`/api/public/pages/${encodeURIComponent(slug)}`)
      .then((data) => {
        if (!active) return;
        setPage(data);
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

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-10 sm:py-16">
      <Link
        to="/"
        className="inline-flex items-center gap-2 text-sm font-medium text-primary hover:text-primary-dark transition-colors"
      >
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
        Kembali ke Beranda
      </Link>

      {state === "error" && (
        <div className="glass rounded-3xl p-10 sm:p-16 text-center mt-6">
          <p className="text-sm text-slate-600 dark:text-slate-300">
            Gagal memuat halaman. Periksa koneksi Anda lalu coba lagi.
          </p>
        </div>
      )}

      {state === "loading" && (
        <p className="py-16 text-center text-sm text-slate-500 dark:text-slate-400">
          Memuat halaman...
        </p>
      )}

      {state === "ready" && page && (
        <div className="glass-strong rounded-3xl p-6 sm:p-10 shadow-sm mt-6">
          <h1 className="text-3xl sm:text-4xl font-bold text-slate-900 dark:text-white mb-6">
            {page.title}
          </h1>
          <MarkdownContent>{page.bodyMd}</MarkdownContent>
        </div>
      )}
    </div>
  );
};

export default DynamicPage;
