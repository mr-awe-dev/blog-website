import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { adminFetch } from "../../lib/api";
import ConfirmDialog from "../components/ConfirmDialog";
import PageHeader from "../components/PageHeader";
import StatusBadge from "../components/StatusBadge";
import { useToast } from "../components/Toast";

interface PageDto {
  id: string;
  slug: string;
  title: string;
  bodyMd: string;
  metaTitle: string;
  metaDescription: string;
  ogMediaId: string | null;
  status: "draft" | "published";
  visible: boolean;
  sortOrder: number;
}

const jsonHeaders = { "Content-Type": "application/json" };

export default function PagesListPage() {
  const navigate = useNavigate();
  const toast = useToast();

  const [items, setItems] = useState<PageDto[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [pendingDelete, setPendingDelete] = useState<PageDto | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    setIsLoading(true);
    setLoadError(null);

    adminFetch<PageDto[]>("/api/admin/pages")
      .then((pages) => {
        if (active) setItems(pages);
      })
      .catch(() => {
        if (active) {
          setLoadError(
            "Gagal memuat daftar halaman. Periksa koneksi Anda lalu coba lagi.",
          );
        }
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });

    return () => {
      active = false;
    };
  }, [attempt]);

  async function handleToggleStatus(page: PageDto) {
    if (busyId) return;
    const nextStatus = page.status === "published" ? "draft" : "published";
    setBusyId(page.id);
    try {
      const updated = await adminFetch<PageDto>(
        `/api/admin/pages/${page.id}/status`,
        {
          method: "PATCH",
          headers: jsonHeaders,
          body: JSON.stringify({ status: nextStatus }),
        },
      );
      setItems((current) =>
        current.map((item) =>
          item.id === page.id ? { ...item, ...updated } : item,
        ),
      );
      toast.success(
        nextStatus === "published"
          ? "Halaman berhasil diterbitkan."
          : "Halaman kembali menjadi draft.",
      );
    } catch {
      toast.error("Gagal mengubah status halaman. Coba lagi.");
    } finally {
      setBusyId(null);
    }
  }

  async function handleConfirmDelete() {
    if (!pendingDelete || isDeleting) return;
    const target = pendingDelete;
    setIsDeleting(true);
    try {
      await adminFetch(`/api/admin/pages/${target.id}`, { method: "DELETE" });
      setPendingDelete(null);
      toast.success("Halaman berhasil dihapus.");
      setAttempt((current) => current + 1);
    } catch {
      toast.error("Gagal menghapus halaman. Coba lagi.");
    } finally {
      setIsDeleting(false);
    }
  }

  return (
    <div className="mx-auto max-w-5xl">
      <PageHeader
        title="Halaman"
        description="Kelola halaman statis website seperti tentang dan kontak."
        actions={
          <button
            type="button"
            onClick={() => navigate("/admin/pages/new")}
            className="rounded-lg bg-brand px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-brand-strong"
          >
            Halaman Baru
          </button>
        }
      />

      {isLoading && (
        <div
          role="status"
          className="flex items-center gap-3 rounded-2xl border border-line bg-surface p-6 text-sm text-ink-secondary"
        >
          <span className="h-4 w-4 animate-spin rounded-full border-2 border-brand border-t-transparent" />
          Memuat halaman...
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
                    Urutan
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
                      colSpan={4}
                      className="px-4 py-8 text-center text-ink-secondary"
                    >
                      Belum ada halaman.
                    </td>
                  </tr>
                )}
                {items.map((page) => (
                  <tr key={page.id}>
                    <td className="px-4 py-3">
                      <p className="font-medium text-ink">{page.title}</p>
                      <p className="text-xs text-ink-secondary">/{page.slug}</p>
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge
                        status={page.status}
                        visible={page.visible}
                      />
                    </td>
                    <td className="px-4 py-3 text-ink-secondary">
                      {page.sortOrder}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex flex-wrap justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => void handleToggleStatus(page)}
                          disabled={busyId === page.id}
                          aria-label={
                            page.status === "published"
                              ? `Batalkan terbit ${page.title}`
                              : `Terbitkan ${page.title}`
                          }
                          className="rounded-lg border border-line px-3 py-1 text-xs font-medium text-ink-secondary transition-colors hover:bg-surface-muted disabled:cursor-not-allowed disabled:opacity-40"
                        >
                          {page.status === "published"
                            ? "Jadikan draft"
                            : "Terbitkan"}
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            navigate(`/admin/pages/${page.id}`)
                          }
                          aria-label={`Edit ${page.title}`}
                          className="rounded-lg border border-line px-3 py-1 text-xs font-medium text-ink-secondary transition-colors hover:bg-surface-muted"
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => setPendingDelete(page)}
                          aria-label={`Hapus ${page.title}`}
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
      )}

      <ConfirmDialog
        open={pendingDelete !== null}
        title="Hapus halaman"
        description={
          pendingDelete
            ? `Halaman "${pendingDelete.title}" akan dihapus permanen.`
            : undefined
        }
        confirmLabel="Hapus"
        onConfirm={() => void handleConfirmDelete()}
        onCancel={() => setPendingDelete(null)}
      />
    </div>
  );
}
