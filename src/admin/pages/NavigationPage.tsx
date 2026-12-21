import { useCallback, useEffect, useState } from "react";
import { useBeforeUnload, useBlocker } from "react-router-dom";
import { adminFetch } from "../../lib/api";
import ConfirmDialog from "../components/ConfirmDialog";
import FormActions from "../components/FormActions";
import FormField from "../components/FormField";
import PageHeader from "../components/PageHeader";
import ReorderButtons from "../components/ReorderButtons";
import { useToast } from "../components/Toast";

interface HeaderSettingsDto {
  contactLabel: string;
  contactHref: string;
  visible: boolean;
}

interface NavigationItemDto {
  id: string;
  label: string;
  href: string;
  isExternal: boolean;
  sortOrder: number;
  visible: boolean;
}

interface NavItemDraft {
  label: string;
  href: string;
  isExternal: boolean;
  visible: boolean;
}

interface EditorState {
  id: string | null;
  draft: NavItemDraft;
}

const EMPTY_HEADER: HeaderSettingsDto = {
  contactLabel: "",
  contactHref: "",
  visible: true,
};

const EMPTY_DRAFT: NavItemDraft = {
  label: "",
  href: "",
  isExternal: false,
  visible: true,
};

const inputClass =
  "w-full rounded-lg border border-line bg-surface px-3 py-2 text-sm text-ink outline-none transition-colors focus:border-brand focus:ring-2 focus:ring-brand-soft";

const checkboxClass =
  "h-4 w-4 rounded border-line text-brand-ink focus:ring-brand";

const jsonHeaders = { "Content-Type": "application/json" };

function toHeaderForm(settings: HeaderSettingsDto | null): HeaderSettingsDto {
  if (!settings) return EMPTY_HEADER;
  return {
    contactLabel: settings.contactLabel,
    contactHref: settings.contactHref,
    visible: settings.visible,
  };
}

function NavigationBlocker({ when }: { when: boolean }) {
  const blocker = useBlocker(when);

  return (
    <ConfirmDialog
      open={blocker.state === "blocked"}
      title="Perubahan belum disimpan"
      description="Anda memiliki perubahan pada pengaturan header yang belum disimpan. Yakin ingin meninggalkan halaman ini?"
      confirmLabel="Tinggalkan halaman"
      onConfirm={() => blocker.proceed?.()}
      onCancel={() => blocker.reset?.()}
    />
  );
}

export default function NavigationPage() {
  const toast = useToast();
  const [header, setHeader] = useState<HeaderSettingsDto>(EMPTY_HEADER);
  const [headerBaseline, setHeaderBaseline] =
    useState<HeaderSettingsDto>(EMPTY_HEADER);
  const [items, setItems] = useState<NavigationItemDto[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [isSavingHeader, setIsSavingHeader] = useState(false);
  const [attempt, setAttempt] = useState(0);

  const [editor, setEditor] = useState<EditorState | null>(null);
  const [editorError, setEditorError] = useState<string | null>(null);
  const [isSavingItem, setIsSavingItem] = useState(false);
  const [pendingDelete, setPendingDelete] = useState<NavigationItemDto | null>(
    null,
  );
  const [isDeleting, setIsDeleting] = useState(false);

  const isHeaderDirty =
    !isLoading && JSON.stringify(header) !== JSON.stringify(headerBaseline);

  const handleBeforeUnload = useCallback(
    (event: BeforeUnloadEvent) => {
      if (!isHeaderDirty) return;
      event.preventDefault();
      event.returnValue = "";
    },
    [isHeaderDirty],
  );

  useBeforeUnload(handleBeforeUnload);

  useEffect(() => {
    let active = true;
    setIsLoading(true);
    setLoadError(null);

    Promise.all([
      adminFetch<HeaderSettingsDto | null>("/api/admin/settings/header"),
      adminFetch<NavigationItemDto[]>("/api/admin/navigation"),
    ])
      .then(([headerSettings, navItems]) => {
        if (!active) return;
        const nextHeader = toHeaderForm(headerSettings);
        setHeader(nextHeader);
        setHeaderBaseline(nextHeader);
        setItems(navItems);
      })
      .catch(() => {
        if (active) {
          setLoadError(
            "Gagal memuat data navigasi. Periksa koneksi Anda lalu coba lagi.",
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

  function updateHeader(patch: Partial<HeaderSettingsDto>) {
    setHeader((current) => ({ ...current, ...patch }));
  }

  async function handleSaveHeader() {
    if (isSavingHeader || !isHeaderDirty) return;
    setIsSavingHeader(true);
    try {
      await adminFetch<HeaderSettingsDto>("/api/admin/settings/header", {
        method: "PUT",
        headers: jsonHeaders,
        body: JSON.stringify(header),
      });
      setHeaderBaseline(header);
      toast.success("Pengaturan header berhasil disimpan.");
    } catch {
      toast.error("Gagal menyimpan pengaturan header. Coba lagi.");
    } finally {
      setIsSavingHeader(false);
    }
  }

  function openCreate() {
    setEditor({ id: null, draft: EMPTY_DRAFT });
    setEditorError(null);
  }

  function openEdit(item: NavigationItemDto) {
    setEditor({
      id: item.id,
      draft: {
        label: item.label,
        href: item.href,
        isExternal: item.isExternal,
        visible: item.visible,
      },
    });
    setEditorError(null);
  }

  function updateDraft(patch: Partial<NavItemDraft>) {
    setEditor((current) =>
      current ? { ...current, draft: { ...current.draft, ...patch } } : current,
    );
  }

  async function handleSubmitItem() {
    if (!editor || isSavingItem) return;
    const { id, draft } = editor;
    if (!draft.label.trim() || !draft.href.trim()) {
      setEditorError("Label dan tautan wajib diisi.");
      return;
    }
    setIsSavingItem(true);
    setEditorError(null);
    try {
      if (id) {
        const saved = await adminFetch<NavigationItemDto>(
          `/api/admin/navigation/${id}`,
          { method: "PUT", headers: jsonHeaders, body: JSON.stringify(draft) },
        );
        setItems((current) =>
          current.map((item) => (item.id === id ? saved : item)),
        );
        toast.success("Item navigasi berhasil diperbarui.");
      } else {
        const created = await adminFetch<NavigationItemDto>(
          "/api/admin/navigation",
          { method: "POST", headers: jsonHeaders, body: JSON.stringify(draft) },
        );
        setItems((current) => [...current, created]);
        toast.success("Item navigasi berhasil ditambahkan.");
      }
      setEditor(null);
    } catch {
      setEditorError("Gagal menyimpan item navigasi. Coba lagi.");
    } finally {
      setIsSavingItem(false);
    }
  }

  async function handleConfirmDelete() {
    if (!pendingDelete || isDeleting) return;
    const target = pendingDelete;
    setIsDeleting(true);
    try {
      await adminFetch(`/api/admin/navigation/${target.id}`, {
        method: "DELETE",
      });
      setItems((current) => current.filter((item) => item.id !== target.id));
      setPendingDelete(null);
      toast.success("Item navigasi berhasil dihapus.");
    } catch {
      toast.error("Gagal menghapus item navigasi. Coba lagi.");
    } finally {
      setIsDeleting(false);
    }
  }

  async function handleMove(index: number, toIndex: number) {
    if (toIndex < 0 || toIndex >= items.length) return;
    const next = [...items];
    const [moved] = next.splice(index, 1);
    next.splice(toIndex, 0, moved);
    try {
      await adminFetch("/api/admin/navigation/order", {
        method: "PUT",
        headers: jsonHeaders,
        body: JSON.stringify({ ids: next.map((item) => item.id) }),
      });
      setItems(next);
      toast.success("Urutan navigasi berhasil diubah.");
    } catch {
      toast.error("Gagal mengubah urutan navigasi. Coba lagi.");
    }
  }

  return (
    <div className="mx-auto max-w-4xl">
      <PageHeader
        title="Navigasi"
        description="Pengaturan tombol kontak di header dan item menu navigasi website."
      />

      <NavigationBlocker when={isHeaderDirty} />

      {isLoading && (
        <div
          role="status"
          className="flex items-center gap-3 rounded-2xl border border-line bg-surface p-6 text-sm text-ink-secondary"
        >
          <span className="h-4 w-4 animate-spin rounded-full border-2 border-brand border-t-transparent" />
          Memuat navigasi...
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
        <div className="space-y-6">
          <section className="rounded-2xl border border-line bg-surface p-6">
            <h2 className="text-base font-semibold text-ink">Header</h2>
            <p className="mt-1 text-sm text-ink-secondary">
              Tombol kontak yang tampil di bagian atas website.
            </p>
            <form
              className="mt-4 space-y-4"
              onSubmit={(event) => {
                event.preventDefault();
                void handleSaveHeader();
              }}
            >
              <div className="grid gap-4 sm:grid-cols-2">
                <FormField label="Label Kontak" htmlFor="header-contact-label">
                  <input
                    id="header-contact-label"
                    className={inputClass}
                    value={header.contactLabel}
                    onChange={(event) =>
                      updateHeader({ contactLabel: event.target.value })
                    }
                  />
                </FormField>
                <FormField
                  label="Tautan Kontak"
                  htmlFor="header-contact-href"
                  hint="Contoh: /kontak atau https://wa.me/6281234567890"
                >
                  <input
                    id="header-contact-href"
                    className={inputClass}
                    value={header.contactHref}
                    onChange={(event) =>
                      updateHeader({ contactHref: event.target.value })
                    }
                  />
                </FormField>
              </div>
              <label className="flex items-center gap-2 text-sm text-ink">
                <input
                  type="checkbox"
                  className={checkboxClass}
                  checked={header.visible}
                  onChange={(event) =>
                    updateHeader({ visible: event.target.checked })
                  }
                />
                Tampilkan tombol kontak di header
              </label>
              <FormActions
                onSave={handleSaveHeader}
                onCancel={() => setHeader(headerBaseline)}
                isSaving={isSavingHeader}
                isDirty={isHeaderDirty}
              />
            </form>
          </section>

          <section className="rounded-2xl border border-line bg-surface p-6">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 className="text-base font-semibold text-ink">
                  Item Navigasi
                </h2>
                <p className="mt-1 text-sm text-ink-secondary">
                  Urutan item menentukan urutan menu di header.
                </p>
              </div>
              <button
                type="button"
                onClick={openCreate}
                disabled={editor !== null}
                className="rounded-lg bg-brand px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-brand-strong disabled:cursor-not-allowed disabled:opacity-40"
              >
                Tambah item
              </button>
            </div>

            {editor && (
              <form
                className="mt-4 rounded-xl border border-brand-line bg-brand-wash p-4"
                onSubmit={(event) => {
                  event.preventDefault();
                  void handleSubmitItem();
                }}
              >
                <h3 className="text-sm font-semibold text-ink">
                  {editor.id ? "Edit item" : "Item baru"}
                </h3>
                <div className="mt-3 grid gap-4 sm:grid-cols-2">
                  <FormField label="Label" htmlFor="nav-item-label">
                    <input
                      id="nav-item-label"
                      className={inputClass}
                      value={editor.draft.label}
                      onChange={(event) =>
                        updateDraft({ label: event.target.value })
                      }
                    />
                  </FormField>
                  <FormField label="Tautan" htmlFor="nav-item-href">
                    <input
                      id="nav-item-href"
                      className={inputClass}
                      value={editor.draft.href}
                      onChange={(event) =>
                        updateDraft({ href: event.target.value })
                      }
                    />
                  </FormField>
                </div>
                <div className="mt-3 flex flex-wrap gap-4">
                  <label className="flex items-center gap-2 text-sm text-ink">
                    <input
                      type="checkbox"
                      className={checkboxClass}
                      checked={editor.draft.isExternal}
                      onChange={(event) =>
                        updateDraft({ isExternal: event.target.checked })
                      }
                    />
                    Tautan eksternal
                  </label>
                  <label className="flex items-center gap-2 text-sm text-ink">
                    <input
                      type="checkbox"
                      className={checkboxClass}
                      checked={editor.draft.visible}
                      onChange={(event) =>
                        updateDraft({ visible: event.target.checked })
                      }
                    />
                    Tampilkan di menu
                  </label>
                </div>
                {editorError && (
                  <p role="alert" className="mt-3 text-sm text-danger">
                    {editorError}
                  </p>
                )}
                <div className="mt-4 flex justify-end gap-3">
                  <button
                    type="button"
                    onClick={() => setEditor(null)}
                    className="rounded-lg border border-line px-4 py-2 text-sm font-medium text-ink-secondary transition-colors hover:bg-surface-muted"
                  >
                    Batal
                  </button>
                  <button
                    type="submit"
                    disabled={isSavingItem}
                    className="rounded-lg bg-brand px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-brand-strong disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    {isSavingItem ? "Menyimpan..." : "Simpan item"}
                  </button>
                </div>
              </form>
            )}

            <ul
              aria-label="Item navigasi"
              className="mt-4 divide-y divide-line"
            >
              {items.length === 0 && (
                <li className="py-6 text-center text-sm text-ink-secondary">
                  Belum ada item navigasi.
                </li>
              )}
              {items.map((item, index) => (
                <li
                  key={item.id}
                  className="flex flex-wrap items-center gap-3 py-3"
                >
                  <ReorderButtons
                    index={index}
                    count={items.length}
                    onMove={(toIndex) => void handleMove(index, toIndex)}
                  />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-ink">
                      {item.label}
                    </p>
                    <p className="truncate text-xs text-ink-secondary">
                      {item.href}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    {item.isExternal && (
                      <span className="rounded-full bg-sky-50 px-2 py-0.5 text-xs font-medium text-sky-700">
                        Eksternal
                      </span>
                    )}
                    {!item.visible && (
                      <span className="rounded-full bg-surface-muted px-2 py-0.5 text-xs font-medium text-ink-secondary">
                        Tersembunyi
                      </span>
                    )}
                    <button
                      type="button"
                      onClick={() => openEdit(item)}
                      disabled={editor !== null}
                      aria-label={`Edit ${item.label}`}
                      className="rounded-lg border border-line px-3 py-1 text-xs font-medium text-ink-secondary transition-colors hover:bg-surface-muted disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => setPendingDelete(item)}
                      aria-label={`Hapus ${item.label}`}
                      className="rounded-lg border border-danger-line px-3 py-1 text-xs font-medium text-danger transition-colors hover:bg-danger-soft"
                    >
                      Hapus
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          </section>
        </div>
      )}

      <ConfirmDialog
        open={pendingDelete !== null}
        title="Hapus item navigasi"
        description={
          pendingDelete
            ? `Item "${pendingDelete.label}" akan dihapus permanen dari menu navigasi.`
            : undefined
        }
        confirmLabel="Hapus"
        onConfirm={() => void handleConfirmDelete()}
        onCancel={() => setPendingDelete(null)}
      />
    </div>
  );
}
