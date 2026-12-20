import {
  useEffect,
  useRef,
  useState,
  type ChangeEvent,
} from "react";
import { ApiRequestError, adminFetch } from "../../lib/api";
import ConfirmDialog from "../components/ConfirmDialog";
import PageHeader from "../components/PageHeader";
import { useToast } from "../components/Toast";

interface MediaItemDto {
  id: string;
  bucket: string;
  objectKey: string;
  alt: string;
  mimeType: string;
  sizeBytes: number;
  width: number | null;
  height: number | null;
  publicUrl: string;
  createdAt: string;
}

type UsageFilter = "all" | "unused";

const jsonHeaders = { "Content-Type": "application/json" };

const FILTERS: { value: UsageFilter; label: string }[] = [
  { value: "all", label: "Semua" },
  { value: "unused", label: "Tak terpakai" },
];

function fileNameOf(item: MediaItemDto): string {
  return item.objectKey.split("/").pop() || item.objectKey;
}

function formatSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${kb.toFixed(1).replace(".", ",")} KB`;
  return `${(kb / 1024).toFixed(1).replace(".", ",")} MB`;
}

function formatDate(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleDateString("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export default function MediaPage() {
  const toast = useToast();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [filter, setFilter] = useState<UsageFilter>("all");
  const [items, setItems] = useState<MediaItemDto[]>([]);
  const [unusedIds, setUnusedIds] = useState<Set<string>>(new Set());
  const [altDrafts, setAltDrafts] = useState<Record<string, string>>({});
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [isUploading, setIsUploading] = useState(false);
  const [savingAltId, setSavingAltId] = useState<string | null>(null);
  const [pendingDelete, setPendingDelete] = useState<MediaItemDto | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  useEffect(() => {
    let active = true;
    setIsLoading(true);
    setLoadError(null);

    const requests: Promise<MediaItemDto[]>[] =
      filter === "all"
        ? [
            adminFetch<MediaItemDto[]>("/api/admin/media"),
            adminFetch<MediaItemDto[]>("/api/admin/media?usage=unused"),
          ]
        : [adminFetch<MediaItemDto[]>("/api/admin/media?usage=unused")];

    Promise.all(requests)
      .then(([list, unused]) => {
        if (!active) return;
        setItems(list);
        setUnusedIds(new Set((unused ?? list).map((item) => item.id)));
        setAltDrafts(
          Object.fromEntries(list.map((item) => [item.id, item.alt])),
        );
      })
      .catch(() => {
        if (active) {
          setLoadError(
            "Gagal memuat media. Periksa koneksi Anda lalu coba lagi.",
          );
        }
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });

    return () => {
      active = false;
    };
  }, [filter, attempt]);

  function isUsed(item: MediaItemDto): boolean {
    return !unusedIds.has(item.id);
  }

  async function handleFileChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file || isUploading) return;
    setIsUploading(true);
    try {
      const form = new FormData();
      form.append("file", file);
      await adminFetch("/api/admin/media", { method: "POST", body: form });
      toast.success("Media berhasil diunggah.");
      setAttempt((current) => current + 1);
    } catch {
      toast.error("Gagal mengunggah media. Coba lagi.");
    } finally {
      setIsUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  }

  async function handleSaveAlt(item: MediaItemDto) {
    if (savingAltId !== null) return;
    const alt = altDrafts[item.id] ?? "";
    setSavingAltId(item.id);
    try {
      const saved = await adminFetch<MediaItemDto>(
        `/api/admin/media/${item.id}`,
        { method: "PATCH", headers: jsonHeaders, body: JSON.stringify({ alt }) },
      );
      const nextAlt = saved?.alt ?? alt;
      setItems((current) =>
        current.map((row) =>
          row.id === item.id ? { ...row, alt: nextAlt } : row,
        ),
      );
      setAltDrafts((current) => ({ ...current, [item.id]: nextAlt }));
      toast.success("Alt media berhasil disimpan.");
    } catch {
      toast.error("Gagal menyimpan alt media. Coba lagi.");
    } finally {
      setSavingAltId(null);
    }
  }

  async function handleConfirmDelete() {
    if (!pendingDelete || isDeleting) return;
    const target = pendingDelete;
    setIsDeleting(true);
    try {
      await adminFetch(`/api/admin/media/${target.id}`, { method: "DELETE" });
      setItems((current) => current.filter((row) => row.id !== target.id));
      setPendingDelete(null);
      toast.success("Media berhasil dihapus.");
    } catch (error) {
      if (error instanceof ApiRequestError && error.code === "media_in_use") {
        setPendingDelete(null);
        toast.error("Media masih dipakai konten.");
      } else {
        toast.error("Gagal menghapus media. Coba lagi.");
      }
    } finally {
      setIsDeleting(false);
    }
  }

  return (
    <div className="mx-auto max-w-5xl">
      <PageHeader
        title="Media"
        description="Galeri gambar yang dipakai di seluruh konten website."
        actions={
          <label
            className={`rounded-lg px-4 py-2 text-sm font-medium text-white transition-colors ${
              isUploading
                ? "cursor-not-allowed bg-brand opacity-40"
                : "cursor-pointer bg-brand hover:bg-brand-strong"
            }`}
          >
            {isUploading ? "Mengunggah..." : "Unggah media"}
            <input
              ref={fileInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp,image/avif,image/gif"
              className="sr-only"
              disabled={isUploading}
              onChange={handleFileChange}
            />
          </label>
        }
      />

      <div
        role="group"
        aria-label="Filter media"
        className="mb-4 flex flex-wrap gap-2"
      >
        {FILTERS.map((option) => (
          <button
            key={option.value}
            type="button"
            aria-pressed={filter === option.value}
            onClick={() => setFilter(option.value)}
            className={`rounded-lg px-4 py-2 text-sm font-medium transition-colors ${
              filter === option.value
                ? "bg-brand text-white"
                : "border border-line bg-surface text-ink-secondary hover:bg-surface-muted"
            }`}
          >
            {option.label}
          </button>
        ))}
      </div>

      {isLoading && (
        <div
          role="status"
          className="flex items-center gap-3 rounded-2xl border border-line bg-surface p-6 text-sm text-ink-secondary"
        >
          <span className="h-4 w-4 animate-spin rounded-full border-2 border-brand border-t-transparent" />
          Memuat media...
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
        <ul
          aria-label="Daftar media"
          className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3"
        >
          {items.length === 0 && (
            <li className="rounded-2xl border border-line bg-surface p-6 text-center text-sm text-ink-secondary sm:col-span-2 lg:col-span-3">
              {filter === "unused"
                ? "Tidak ada media tak terpakai."
                : "Belum ada media. Unggah gambar pertama Anda."}
            </li>
          )}
          {items.map((item) => {
            const fileName = fileNameOf(item);
            const used = isUsed(item);
            const draft = altDrafts[item.id] ?? "";
            return (
              <li
                key={item.id}
                className="flex flex-col overflow-hidden rounded-2xl border border-line bg-surface"
              >
                <img
                  src={item.publicUrl}
                  alt={item.alt || fileName}
                  className="h-40 w-full object-cover"
                />
                <div className="flex flex-1 flex-col gap-3 p-4">
                  <div className="flex items-start justify-between gap-2">
                    <p
                      title={fileName}
                      className="min-w-0 truncate text-xs font-medium text-ink"
                    >
                      {fileName}
                    </p>
                    {used && (
                      <span className="shrink-0 rounded-full bg-accent-orange-soft px-2 py-0.5 text-xs font-medium text-accent-orange">
                        Dipakai
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-ink-secondary">
                    {formatSize(item.sizeBytes)}
                    {item.width && item.height
                      ? ` · ${item.width}x${item.height}`
                      : ""}{" "}
                    · {formatDate(item.createdAt)}
                  </p>
                  <div>
                    <label
                      htmlFor={`media-alt-${item.id}`}
                      className="mb-1 block text-xs font-medium text-ink-secondary"
                    >
                      Alt
                    </label>
                    <div className="flex gap-2">
                      <input
                        id={`media-alt-${item.id}`}
                        aria-label={`Alt ${fileName}`}
                        className="w-full min-w-0 rounded-lg border border-line bg-surface px-3 py-1.5 text-sm text-ink outline-none transition-colors focus:border-brand focus:ring-2 focus:ring-brand-soft"
                        value={draft}
                        onChange={(event) =>
                          setAltDrafts((current) => ({
                            ...current,
                            [item.id]: event.target.value,
                          }))
                        }
                      />
                      <button
                        type="button"
                        aria-label={`Simpan alt ${fileName}`}
                        disabled={
                          savingAltId !== null || draft === item.alt
                        }
                        onClick={() => void handleSaveAlt(item)}
                        className="shrink-0 rounded-lg bg-brand px-3 py-1.5 text-xs font-medium text-white transition-colors hover:bg-brand-strong disabled:cursor-not-allowed disabled:opacity-40"
                      >
                        {savingAltId === item.id ? "..." : "Simpan"}
                      </button>
                    </div>
                  </div>
                  <span
                    title={used ? "Masih dipakai konten" : undefined}
                    className="mt-auto self-end"
                  >
                    <button
                      type="button"
                      aria-label={`Hapus ${fileName}`}
                      title={used ? "Masih dipakai konten" : "Hapus media"}
                      disabled={used}
                      onClick={() => setPendingDelete(item)}
                      className="rounded-lg border border-danger-line px-3 py-1 text-xs font-medium text-danger transition-colors hover:bg-danger-soft disabled:cursor-not-allowed disabled:border-line disabled:text-ink-muted disabled:hover:bg-transparent"
                    >
                      Hapus
                    </button>
                  </span>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      <ConfirmDialog
        open={pendingDelete !== null}
        title="Hapus media"
        description={
          pendingDelete
            ? `Media "${fileNameOf(pendingDelete)}" akan dihapus permanen.`
            : undefined
        }
        confirmLabel="Hapus"
        onConfirm={() => void handleConfirmDelete()}
        onCancel={() => setPendingDelete(null)}
      />
    </div>
  );
}
