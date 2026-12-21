import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { adminFetch } from "../../lib/api";
import ConfirmDialog from "../components/ConfirmDialog";
import PageHeader from "../components/PageHeader";
import StatusBadge from "../components/StatusBadge";
import { useToast } from "../components/Toast";

interface ArticleDto {
  id: string;
  slug: string;
  title: string;
  excerpt: string;
  bodyMd: string;
  thumbnailMediaId: string | null;
  imageAlt: string;
  author: string;
  category: string;
  metaTitle: string;
  metaDescription: string;
  publishedAt: string | null;
  status: "draft" | "published";
  isTrending: boolean;
  visible: boolean;
  sortOrder: number;
}

interface Paginated<T> {
  items: T[];
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

const PAGE_LIMIT = 20;

const inputClass =
  "rounded-lg border border-line bg-surface px-3 py-2 text-sm text-ink outline-none transition-colors focus:border-brand focus:ring-2 focus:ring-brand-soft";

const jsonHeaders = { "Content-Type": "application/json" };

const dateFormatter = new Intl.DateTimeFormat("id-ID", {
  dateStyle: "medium",
});

function formatDate(iso: string | null): string {
  if (!iso) return "-";
  const date = new Date(iso);
  return Number.isNaN(date.getTime()) ? "-" : dateFormatter.format(date);
}

export default function ArticlesListPage() {
  const navigate = useNavigate();
  const toast = useToast();

  const [items, setItems] = useState<ArticleDto[]>([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [statusFilter, setStatusFilter] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [pendingDelete, setPendingDelete] = useState<ArticleDto | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    setIsLoading(true);
    setLoadError(null);

    adminFetch<Paginated<ArticleDto>>(
      `/api/admin/articles?status=${statusFilter}&page=${page}&limit=${PAGE_LIMIT}`,
    )
      .then((result) => {
        if (!active) return;
        setItems(result.items);
        setTotal(result.total);
        setTotalPages(Math.max(result.totalPages, 1));
      })
      .catch(() => {
        if (active) {
          setLoadError(
            "Gagal memuat daftar artikel. Periksa koneksi Anda lalu coba lagi.",
          );
        }
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });

    return () => {
      active = false;
    };
  }, [statusFilter, page, attempt]);

  async function handleToggleStatus(article: ArticleDto) {
    if (busyId) return;
    const nextStatus = article.status === "published" ? "draft" : "published";
    setBusyId(article.id);
    try {
      const updated = await adminFetch<ArticleDto>(
        `/api/admin/articles/${article.id}/status`,
        {
          method: "PATCH",
          headers: jsonHeaders,
          body: JSON.stringify({ status: nextStatus }),
        },
      );
      setItems((current) =>
        current.map((item) =>
          item.id === article.id ? { ...item, ...updated } : item,
        ),
      );
      toast.success(
        nextStatus === "published"
          ? "Artikel berhasil diterbitkan."
          : "Artikel kembali menjadi draft.",
      );
    } catch {
      toast.error("Gagal mengubah status artikel. Coba lagi.");
    } finally {
      setBusyId(null);
    }
  }

  async function handleConfirmDelete() {
    if (!pendingDelete || isDeleting) return;
    const target = pendingDelete;
    setIsDeleting(true);
    try {
      await adminFetch(`/api/admin/articles/${target.id}`, {
        method: "DELETE",
      });
      setPendingDelete(null);
      toast.success("Artikel berhasil dihapus.");
      setAttempt((current) => current + 1);
    } catch {
      toast.error("Gagal menghapus artikel. Coba lagi.");
    } finally {
      setIsDeleting(false);
    }
  }

  return (
    <div className="mx-auto max-w-5xl">
      <PageHeader
        title="Artikel"
        description="Kelola artikel blog, status terbit, dan konten trending."
        actions={
          <button
            type="button"
            onClick={() => navigate("/admin/articles/new")}
            className="rounded-lg bg-brand px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-brand-strong"
          >
            Artikel Baru
          </button>
        }
      />

      <div className="mb-4 flex flex-wrap items-center gap-3">
        <label
          htmlFor="article-status-filter"
          className="text-sm text-ink-secondary"
        >
          Filter status
        </label>
        <select
          id="article-status-filter"
          value={statusFilter}
          onChange={(event) => {
            setStatusFilter(event.target.value);
            setPage(1);
          }}
          className={inputClass}
        >
          <option value="">Semua status</option>
          <option value="draft">Draft</option>
          <option value="published">Terbit</option>
        </select>
      </div>

      {isLoading && (
        <div
          role="status"
          className="flex items-center gap-3 rounded-2xl border border-line bg-surface p-6 text-sm text-ink-secondary"
        >
          <span className="h-4 w-4 animate-spin rounded-full border-2 border-brand border-t-transparent" />
          Memuat artikel...
        </div>
      )}

      {!isLoading && loadError && (
        <div
          role="alert"
          className="rounded-2xl border border-danger-line bg-danger-soft p-6"
        >
          <p className="text-sm text-danger">{loadError}</p>
          <button
            type="button"
            onClick={() => setAttempt((current) => current + 1)}
            className="mt-4 rounded-lg bg-brand px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-brand-strong"
          >
            Coba lagi
          </button>
        </div>
      )}

      {!isLoading && !loadError && (
        <>
          <div className="overflow-hidden rounded-2xl border border-line bg-surface">
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-line text-sm">
                <thead className="bg-page">
                  <tr>
                    <th
                      scope="col"
                      className="px-4 py-3 text-left font-medium text-ink-secondary"
                    >
                      Judul
                    </th>
                    <th
                      scope="col"
                      className="px-4 py-3 text-left font-medium text-ink-secondary"
                    >
                      Status
                    </th>
                    <th
                      scope="col"
                      className="px-4 py-3 text-left font-medium text-ink-secondary"
                    >
                      Tanggal
                    </th>
                    <th
                      scope="col"
                      className="px-4 py-3 text-left font-medium text-ink-secondary"
                    >
                      Trending
                    </th>
                    <th
                      scope="col"
                      className="px-4 py-3 text-right font-medium text-ink-secondary"
                    >
                      Aksi
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {items.length === 0 && (
                    <tr>
                      <td
                        colSpan={5}
                        className="px-4 py-8 text-center text-ink-secondary"
                      >
                        Belum ada artikel.
                      </td>
                    </tr>
                  )}
                  {items.map((article) => (
                    <tr key={article.id}>
                      <td className="px-4 py-3">
                        <p className="font-medium text-ink">{article.title}</p>
                        <p className="text-xs text-ink-secondary">
                          /{article.slug}
                        </p>
                      </td>
                      <td className="px-4 py-3">
                        <StatusBadge
                          status={article.status}
                          visible={article.visible}
                        />
                      </td>
                      <td className="px-4 py-3 text-ink-secondary">
                        {formatDate(article.publishedAt)}
                      </td>
                      <td className="px-4 py-3">
                        {article.isTrending ? (
                          <span className="rounded-full bg-sky-50 px-2 py-0.5 text-xs font-medium text-sky-700">
                            Trending
                          </span>
                        ) : (
                          <span className="text-ink-muted">-</span>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex flex-wrap justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => void handleToggleStatus(article)}
                            disabled={busyId === article.id}
                            aria-label={
                              article.status === "published"
                                ? `Batalkan terbit ${article.title}`
                                : `Terbitkan ${article.title}`
                            }
                            className="rounded-lg border border-line px-3 py-1 text-xs font-medium text-ink-secondary transition-colors hover:bg-surface-muted disabled:cursor-not-allowed disabled:opacity-40"
                          >
                            {article.status === "published"
                              ? "Jadikan draft"
                              : "Terbitkan"}
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              navigate(`/admin/articles/${article.id}`)
                            }
                            aria-label={`Edit ${article.title}`}
                            className="rounded-lg border border-line px-3 py-1 text-xs font-medium text-ink-secondary transition-colors hover:bg-surface-muted"
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            onClick={() => setPendingDelete(article)}
                            aria-label={`Hapus ${article.title}`}
                            className="rounded-lg border border-danger-line px-3 py-1 text-xs font-medium text-danger transition-colors hover:bg-danger-soft"
                          >
                            Hapus
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <nav
            aria-label="Paginasi artikel"
            className="mt-4 flex flex-wrap items-center justify-between gap-3"
          >
            <p className="text-sm text-ink-secondary">
              Halaman {page} dari {totalPages} - {total} artikel
            </p>
            <div className="flex gap-2">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => setPage((current) => current - 1)}
                className="rounded-lg border border-line bg-surface px-3 py-1.5 text-sm font-medium text-ink-secondary transition-colors hover:bg-surface-muted disabled:cursor-not-allowed disabled:opacity-40"
              >
                Sebelumnya
              </button>
              <button
                type="button"
                disabled={page >= totalPages}
                onClick={() => setPage((current) => current + 1)}
                className="rounded-lg border border-line bg-surface px-3 py-1.5 text-sm font-medium text-ink-secondary transition-colors hover:bg-surface-muted disabled:cursor-not-allowed disabled:opacity-40"
              >
                Berikutnya
              </button>
            </div>
          </nav>
        </>
      )}

      <ConfirmDialog
        open={pendingDelete !== null}
        title="Hapus artikel"
        description={
          pendingDelete
            ? `Artikel "${pendingDelete.title}" akan dihapus permanen.`
            : undefined
        }
        confirmLabel="Hapus"
        onConfirm={() => void handleConfirmDelete()}
        onCancel={() => setPendingDelete(null)}
      />
    </div>
  );
}
