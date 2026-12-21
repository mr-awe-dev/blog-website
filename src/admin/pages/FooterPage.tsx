import { useCallback, useEffect, useState } from "react";
import { useBeforeUnload, useBlocker } from "react-router-dom";
import { adminFetch } from "../../lib/api";
import ConfirmDialog from "../components/ConfirmDialog";
import FormActions from "../components/FormActions";
import FormField from "../components/FormField";
import PageHeader from "../components/PageHeader";
import ReorderButtons from "../components/ReorderButtons";
import { useToast } from "../components/Toast";

interface FooterSettingsDto {
  brandDescription: string;
  contactEmail: string;
  newsletterHeading: string;
  newsletterDescription: string;
  newsletterPlaceholder: string;
  newsletterButtonLabel: string;
  copyrightText: string;
  termsUrl: string;
  privacyUrl: string;
}

interface FooterColumnDto {
  id: string;
  title: string;
  sortOrder: number;
}

interface FooterLinkDto {
  id: string;
  columnId: string;
  label: string;
  href: string;
  sortOrder: number;
  visible: boolean;
}

interface ColumnEditorState {
  id: string | null;
  title: string;
}

interface LinkEditorState {
  id: string | null;
  columnId: string;
  label: string;
  href: string;
  visible: boolean;
}

const EMPTY_SETTINGS: FooterSettingsDto = {
  brandDescription: "",
  contactEmail: "",
  newsletterHeading: "",
  newsletterDescription: "",
  newsletterPlaceholder: "",
  newsletterButtonLabel: "",
  copyrightText: "",
  termsUrl: "",
  privacyUrl: "",
};

const inputClass =
  "w-full rounded-lg border border-line bg-surface px-3 py-2 text-sm text-ink outline-none transition-colors focus:border-brand focus:ring-2 focus:ring-brand-soft";

const checkboxClass =
  "h-4 w-4 rounded border-line text-brand-ink focus:ring-brand";

const jsonHeaders = { "Content-Type": "application/json" };

function toSettingsForm(settings: FooterSettingsDto | null): FooterSettingsDto {
  if (!settings) return EMPTY_SETTINGS;
  return {
    brandDescription: settings.brandDescription,
    contactEmail: settings.contactEmail,
    newsletterHeading: settings.newsletterHeading,
    newsletterDescription: settings.newsletterDescription,
    newsletterPlaceholder: settings.newsletterPlaceholder,
    newsletterButtonLabel: settings.newsletterButtonLabel,
    copyrightText: settings.copyrightText,
    termsUrl: settings.termsUrl,
    privacyUrl: settings.privacyUrl,
  };
}

function FooterBlocker({ when }: { when: boolean }) {
  const blocker = useBlocker(when);

  return (
    <ConfirmDialog
      open={blocker.state === "blocked"}
      title="Perubahan belum disimpan"
      description="Anda memiliki perubahan pada pengaturan footer yang belum disimpan. Yakin ingin meninggalkan halaman ini?"
      confirmLabel="Tinggalkan halaman"
      onConfirm={() => blocker.proceed?.()}
      onCancel={() => blocker.reset?.()}
    />
  );
}

export default function FooterPage() {
  const toast = useToast();
  const [settings, setSettings] = useState<FooterSettingsDto>(EMPTY_SETTINGS);
  const [baseline, setBaseline] = useState<FooterSettingsDto>(EMPTY_SETTINGS);
  const [columns, setColumns] = useState<FooterColumnDto[]>([]);
  const [links, setLinks] = useState<FooterLinkDto[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [isSavingSettings, setIsSavingSettings] = useState(false);
  const [attempt, setAttempt] = useState(0);

  const [columnEditor, setColumnEditor] = useState<ColumnEditorState | null>(
    null,
  );
  const [columnError, setColumnError] = useState<string | null>(null);
  const [isSavingColumn, setIsSavingColumn] = useState(false);

  const [linkEditor, setLinkEditor] = useState<LinkEditorState | null>(null);
  const [linkError, setLinkError] = useState<string | null>(null);
  const [isSavingLink, setIsSavingLink] = useState(false);
  const [busyLinkStatusId, setBusyLinkStatusId] = useState<string | null>(null);

  const [pendingDeleteColumn, setPendingDeleteColumn] =
    useState<FooterColumnDto | null>(null);
  const [pendingDeleteLink, setPendingDeleteLink] =
    useState<FooterLinkDto | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const isDirty =
    !isLoading && JSON.stringify(settings) !== JSON.stringify(baseline);

  const handleBeforeUnload = useCallback(
    (event: BeforeUnloadEvent) => {
      if (!isDirty) return;
      event.preventDefault();
      event.returnValue = "";
    },
    [isDirty],
  );

  useBeforeUnload(handleBeforeUnload);

  useEffect(() => {
    let active = true;
    setIsLoading(true);
    setLoadError(null);

    Promise.all([
      adminFetch<FooterSettingsDto | null>("/api/admin/settings/footer"),
      adminFetch<FooterColumnDto[]>("/api/admin/footer-columns"),
      adminFetch<FooterLinkDto[]>("/api/admin/footer-links"),
    ])
      .then(([footerSettings, columnRows, linkRows]) => {
        if (!active) return;
        const next = toSettingsForm(footerSettings);
        setSettings(next);
        setBaseline(next);
        setColumns(columnRows);
        setLinks(linkRows);
      })
      .catch(() => {
        if (active) {
          setLoadError(
            "Gagal memuat data footer. Periksa koneksi Anda lalu coba lagi.",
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

  function updateSettings(patch: Partial<FooterSettingsDto>) {
    setSettings((current) => ({ ...current, ...patch }));
  }

  async function handleSaveSettings() {
    if (isSavingSettings || !isDirty) return;
    setIsSavingSettings(true);
    try {
      await adminFetch<FooterSettingsDto>("/api/admin/settings/footer", {
        method: "PUT",
        headers: jsonHeaders,
        body: JSON.stringify(settings),
      });
      setBaseline(settings);
      toast.success("Pengaturan footer berhasil disimpan.");
    } catch {
      toast.error("Gagal menyimpan pengaturan footer. Coba lagi.");
    } finally {
      setIsSavingSettings(false);
    }
  }

  function openCreateColumn() {
    setColumnEditor({ id: null, title: "" });
    setColumnError(null);
  }

  function openEditColumn(column: FooterColumnDto) {
    setColumnEditor({ id: column.id, title: column.title });
    setColumnError(null);
  }

  async function handleSubmitColumn() {
    if (!columnEditor || isSavingColumn) return;
    const { id, title } = columnEditor;
    if (!title.trim()) {
      setColumnError("Judul kolom wajib diisi.");
      return;
    }
    setIsSavingColumn(true);
    setColumnError(null);
    try {
      if (id) {
        const saved = await adminFetch<FooterColumnDto>(
          `/api/admin/footer-columns/${id}`,
          {
            method: "PUT",
            headers: jsonHeaders,
            body: JSON.stringify({ title }),
          },
        );
        setColumns((current) =>
          current.map((column) => (column.id === id ? saved : column)),
        );
        toast.success("Kolom footer berhasil diperbarui.");
      } else {
        const created = await adminFetch<FooterColumnDto>(
          "/api/admin/footer-columns",
          {
            method: "POST",
            headers: jsonHeaders,
            body: JSON.stringify({ title }),
          },
        );
        setColumns((current) => [...current, created]);
        toast.success("Kolom footer berhasil ditambahkan.");
      }
      setColumnEditor(null);
    } catch {
      setColumnError("Gagal menyimpan kolom footer. Coba lagi.");
    } finally {
      setIsSavingColumn(false);
    }
  }

  async function handleConfirmDeleteColumn() {
    if (!pendingDeleteColumn || isDeleting) return;
    const target = pendingDeleteColumn;
    setIsDeleting(true);
    try {
      await adminFetch(`/api/admin/footer-columns/${target.id}`, {
        method: "DELETE",
      });
      setColumns((current) =>
        current.filter((column) => column.id !== target.id),
      );
      setLinks((current) =>
        current.filter((link) => link.columnId !== target.id),
      );
      if (linkEditor?.columnId === target.id) setLinkEditor(null);
      setPendingDeleteColumn(null);
      toast.success("Kolom footer berhasil dihapus.");
    } catch {
      toast.error("Gagal menghapus kolom footer. Coba lagi.");
    } finally {
      setIsDeleting(false);
    }
  }

  async function handleMoveColumn(index: number, toIndex: number) {
    if (toIndex < 0 || toIndex >= columns.length) return;
    const next = [...columns];
    const [moved] = next.splice(index, 1);
    next.splice(toIndex, 0, moved);
    try {
      await adminFetch("/api/admin/footer-columns/order", {
        method: "PUT",
        headers: jsonHeaders,
        body: JSON.stringify({ ids: next.map((column) => column.id) }),
      });
      setColumns(next);
      toast.success("Urutan kolom footer berhasil diubah.");
    } catch {
      toast.error("Gagal mengubah urutan kolom footer. Coba lagi.");
    }
  }

  function openCreateLink(columnId: string) {
    setLinkEditor({ id: null, columnId, label: "", href: "", visible: true });
    setLinkError(null);
  }

  function openEditLink(link: FooterLinkDto) {
    setLinkEditor({
      id: link.id,
      columnId: link.columnId,
      label: link.label,
      href: link.href,
      visible: link.visible,
    });
    setLinkError(null);
  }

  async function handleSubmitLink() {
    if (!linkEditor || isSavingLink) return;
    const { id, columnId, label, href, visible } = linkEditor;
    if (!label.trim() || !href.trim()) {
      setLinkError("Label dan tautan wajib diisi.");
      return;
    }
    const payload = { columnId, label, href, visible };
    setIsSavingLink(true);
    setLinkError(null);
    try {
      if (id) {
        const saved = await adminFetch<FooterLinkDto>(
          `/api/admin/footer-links/${id}`,
          {
            method: "PUT",
            headers: jsonHeaders,
            body: JSON.stringify(payload),
          },
        );
        setLinks((current) =>
          current.map((link) => (link.id === id ? saved : link)),
        );
        toast.success("Link footer berhasil diperbarui.");
      } else {
        const created = await adminFetch<FooterLinkDto>(
          "/api/admin/footer-links",
          {
            method: "POST",
            headers: jsonHeaders,
            body: JSON.stringify(payload),
          },
        );
        setLinks((current) => [...current, created]);
        toast.success("Link footer berhasil ditambahkan.");
      }
      setLinkEditor(null);
    } catch {
      setLinkError("Gagal menyimpan link footer. Coba lagi.");
    } finally {
      setIsSavingLink(false);
    }
  }

  async function handleToggleLinkVisible(link: FooterLinkDto) {
    if (busyLinkStatusId !== null) return;
    const nextVisible = !link.visible;
    setBusyLinkStatusId(link.id);
    try {
      const saved = await adminFetch<FooterLinkDto>(
        `/api/admin/footer-links/${link.id}/status`,
        {
          method: "PATCH",
          headers: jsonHeaders,
          body: JSON.stringify({ visible: nextVisible }),
        },
      );
      setLinks((current) =>
        current.map((row) =>
          row.id === link.id
            ? { ...row, visible: saved?.visible ?? nextVisible }
            : row,
        ),
      );
      toast.success(
        nextVisible ? "Link footer ditampilkan." : "Link footer disembunyikan.",
      );
    } catch {
      toast.error("Gagal mengubah status link footer. Coba lagi.");
    } finally {
      setBusyLinkStatusId(null);
    }
  }

  async function handleConfirmDeleteLink() {
    if (!pendingDeleteLink || isDeleting) return;
    const target = pendingDeleteLink;
    setIsDeleting(true);
    try {
      await adminFetch(`/api/admin/footer-links/${target.id}`, {
        method: "DELETE",
      });
      setLinks((current) => current.filter((link) => link.id !== target.id));
      if (linkEditor?.id === target.id) setLinkEditor(null);
      setPendingDeleteLink(null);
      toast.success("Link footer berhasil dihapus.");
    } catch {
      toast.error("Gagal menghapus link footer. Coba lagi.");
    } finally {
      setIsDeleting(false);
    }
  }

  async function handleMoveLink(
    columnId: string,
    index: number,
    toIndex: number,
  ) {
    const columnLinks = links.filter((link) => link.columnId === columnId);
    if (toIndex < 0 || toIndex >= columnLinks.length) return;
    const nextColumnLinks = [...columnLinks];
    const [moved] = nextColumnLinks.splice(index, 1);
    nextColumnLinks.splice(toIndex, 0, moved);
    let cursor = 0;
    const nextLinks = links.map((link) => {
      if (link.columnId !== columnId) return link;
      const replacement = nextColumnLinks[cursor];
      cursor += 1;
      return replacement;
    });
    try {
      await adminFetch("/api/admin/footer-links/order", {
        method: "PUT",
        headers: jsonHeaders,
        body: JSON.stringify({ ids: nextLinks.map((link) => link.id) }),
      });
      setLinks(nextLinks);
      toast.success("Urutan link footer berhasil diubah.");
    } catch {
      toast.error("Gagal mengubah urutan link footer. Coba lagi.");
    }
  }

  return (
    <div className="mx-auto max-w-4xl">
      <PageHeader
        title="Footer"
        description="Pengaturan isi footer, kolom tautan, dan newsletter."
      />

      <FooterBlocker when={isDirty} />

      {isLoading && (
        <div
          role="status"
          className="flex items-center gap-3 rounded-2xl border border-line bg-surface p-6 text-sm text-ink-secondary"
        >
          <span className="h-4 w-4 animate-spin rounded-full border-2 border-brand border-t-transparent" />
          Memuat footer...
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
          <form
            className="space-y-6"
            onSubmit={(event) => {
              event.preventDefault();
              void handleSaveSettings();
            }}
          >
            <section className="rounded-2xl border border-line bg-surface p-6">
              <h2 className="text-base font-semibold text-ink">
                Identitas Footer
              </h2>
              <div className="mt-4 space-y-4">
                <FormField
                  label="Deskripsi Brand"
                  htmlFor="footer-brand-description"
                >
                  <textarea
                    id="footer-brand-description"
                    rows={3}
                    className={inputClass}
                    value={settings.brandDescription}
                    onChange={(event) =>
                      updateSettings({ brandDescription: event.target.value })
                    }
                  />
                </FormField>
                <div className="grid gap-4 sm:grid-cols-2">
                  <FormField
                    label="Email Kontak"
                    htmlFor="footer-contact-email"
                  >
                    <input
                      id="footer-contact-email"
                      type="email"
                      className={inputClass}
                      value={settings.contactEmail}
                      onChange={(event) =>
                        updateSettings({ contactEmail: event.target.value })
                      }
                    />
                  </FormField>
                  <FormField label="Teks Hak Cipta" htmlFor="footer-copyright">
                    <input
                      id="footer-copyright"
                      className={inputClass}
                      value={settings.copyrightText}
                      onChange={(event) =>
                        updateSettings({ copyrightText: event.target.value })
                      }
                    />
                  </FormField>
                  <FormField
                    label="URL Syarat & Ketentuan"
                    htmlFor="footer-terms-url"
                  >
                    <input
                      id="footer-terms-url"
                      className={inputClass}
                      value={settings.termsUrl}
                      onChange={(event) =>
                        updateSettings({ termsUrl: event.target.value })
                      }
                    />
                  </FormField>
                  <FormField
                    label="URL Kebijakan Privasi"
                    htmlFor="footer-privacy-url"
                  >
                    <input
                      id="footer-privacy-url"
                      className={inputClass}
                      value={settings.privacyUrl}
                      onChange={(event) =>
                        updateSettings({ privacyUrl: event.target.value })
                      }
                    />
                  </FormField>
                </div>
              </div>
            </section>

            <section className="rounded-2xl border border-line bg-surface p-6">
              <h2 className="text-base font-semibold text-ink">Newsletter</h2>
              <p className="mt-1 text-sm text-ink-secondary">
                Label dan teks pada formulir berlangganan di footer.
              </p>
              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                <FormField
                  label="Judul Newsletter"
                  htmlFor="footer-newsletter-heading"
                >
                  <input
                    id="footer-newsletter-heading"
                    className={inputClass}
                    value={settings.newsletterHeading}
                    onChange={(event) =>
                      updateSettings({ newsletterHeading: event.target.value })
                    }
                  />
                </FormField>
                <FormField
                  label="Deskripsi Newsletter"
                  htmlFor="footer-newsletter-description"
                >
                  <input
                    id="footer-newsletter-description"
                    className={inputClass}
                    value={settings.newsletterDescription}
                    onChange={(event) =>
                      updateSettings({
                        newsletterDescription: event.target.value,
                      })
                    }
                  />
                </FormField>
                <FormField
                  label="Placeholder Email"
                  htmlFor="footer-newsletter-placeholder"
                >
                  <input
                    id="footer-newsletter-placeholder"
                    className={inputClass}
                    value={settings.newsletterPlaceholder}
                    onChange={(event) =>
                      updateSettings({
                        newsletterPlaceholder: event.target.value,
                      })
                    }
                  />
                </FormField>
                <FormField
                  label="Label Tombol Newsletter"
                  htmlFor="footer-newsletter-button"
                >
                  <input
                    id="footer-newsletter-button"
                    className={inputClass}
                    value={settings.newsletterButtonLabel}
                    onChange={(event) =>
                      updateSettings({
                        newsletterButtonLabel: event.target.value,
                      })
                    }
                  />
                </FormField>
              </div>
            </section>

            <FormActions
              onSave={handleSaveSettings}
              onCancel={() => setSettings(baseline)}
              isSaving={isSavingSettings}
              isDirty={isDirty}
            />
          </form>

          <section className="rounded-2xl border border-line bg-surface p-6">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 className="text-base font-semibold text-ink">
                  Kolom Footer
                </h2>
                <p className="mt-1 text-sm text-ink-secondary">
                  Setiap kolom berisi daftar tautan yang tampil di footer.
                </p>
              </div>
              <button
                type="button"
                onClick={openCreateColumn}
                disabled={columnEditor !== null}
                className="rounded-lg bg-brand px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-brand-strong disabled:cursor-not-allowed disabled:opacity-40"
              >
                Tambah kolom
              </button>
            </div>

            {columnEditor && (
              <form
                className="mt-4 rounded-xl border border-brand-line bg-brand-wash p-4"
                onSubmit={(event) => {
                  event.preventDefault();
                  void handleSubmitColumn();
                }}
              >
                <h3 className="text-sm font-semibold text-ink">
                  {columnEditor.id ? "Edit kolom" : "Kolom baru"}
                </h3>
                <div className="mt-3">
                  <FormField label="Judul Kolom" htmlFor="footer-column-title">
                    <input
                      id="footer-column-title"
                      className={inputClass}
                      value={columnEditor.title}
                      onChange={(event) =>
                        setColumnEditor((current) =>
                          current
                            ? { ...current, title: event.target.value }
                            : current,
                        )
                      }
                    />
                  </FormField>
                </div>
                {columnError && (
                  <p role="alert" className="mt-3 text-sm text-danger">
                    {columnError}
                  </p>
                )}
                <div className="mt-4 flex justify-end gap-3">
                  <button
                    type="button"
                    onClick={() => setColumnEditor(null)}
                    className="rounded-lg border border-line px-4 py-2 text-sm font-medium text-ink-secondary transition-colors hover:bg-surface-muted"
                  >
                    Batal
                  </button>
                  <button
                    type="submit"
                    disabled={isSavingColumn}
                    className="rounded-lg bg-brand px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-brand-strong disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    {isSavingColumn ? "Menyimpan..." : "Simpan kolom"}
                  </button>
                </div>
              </form>
            )}

            <ul
              aria-label="Daftar kolom footer"
              className="mt-4 divide-y divide-line"
            >
              {columns.length === 0 && (
                <li className="py-6 text-center text-sm text-ink-secondary">
                  Belum ada kolom footer.
                </li>
              )}
              {columns.map((column, columnIndex) => {
                const columnLinks = links.filter(
                  (link) => link.columnId === column.id,
                );
                return (
                  <li key={column.id} className="py-4">
                    <div className="flex flex-wrap items-center gap-3">
                      <ReorderButtons
                        index={columnIndex}
                        count={columns.length}
                        onMove={(toIndex) =>
                          void handleMoveColumn(columnIndex, toIndex)
                        }
                      />
                      <p className="min-w-0 flex-1 truncate text-sm font-medium text-ink">
                        {column.title}
                      </p>
                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={() => openEditColumn(column)}
                          disabled={columnEditor !== null}
                          aria-label={`Edit kolom ${column.title}`}
                          className="rounded-lg border border-line px-3 py-1 text-xs font-medium text-ink-secondary transition-colors hover:bg-surface-muted disabled:cursor-not-allowed disabled:opacity-40"
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => setPendingDeleteColumn(column)}
                          aria-label={`Hapus kolom ${column.title}`}
                          className="rounded-lg border border-danger-line px-3 py-1 text-xs font-medium text-danger transition-colors hover:bg-danger-soft"
                        >
                          Hapus
                        </button>
                      </div>
                    </div>

                    {linkEditor && linkEditor.columnId === column.id && (
                      <form
                        className="mt-3 rounded-xl border border-brand-line bg-brand-wash p-4"
                        onSubmit={(event) => {
                          event.preventDefault();
                          void handleSubmitLink();
                        }}
                      >
                        <h3 className="text-sm font-semibold text-ink">
                          {linkEditor.id
                            ? `Edit link - ${column.title}`
                            : `Link baru - ${column.title}`}
                        </h3>
                        <div className="mt-3 grid gap-4 sm:grid-cols-2">
                          <FormField
                            label="Label Link"
                            htmlFor="footer-link-label"
                          >
                            <input
                              id="footer-link-label"
                              className={inputClass}
                              value={linkEditor.label}
                              onChange={(event) =>
                                setLinkEditor((current) =>
                                  current
                                    ? { ...current, label: event.target.value }
                                    : current,
                                )
                              }
                            />
                          </FormField>
                          <FormField
                            label="Tautan Link"
                            htmlFor="footer-link-href"
                          >
                            <input
                              id="footer-link-href"
                              className={inputClass}
                              value={linkEditor.href}
                              onChange={(event) =>
                                setLinkEditor((current) =>
                                  current
                                    ? { ...current, href: event.target.value }
                                    : current,
                                )
                              }
                            />
                          </FormField>
                        </div>
                        <label className="mt-3 flex items-center gap-2 text-sm text-ink">
                          <input
                            type="checkbox"
                            className={checkboxClass}
                            checked={linkEditor.visible}
                            onChange={(event) =>
                              setLinkEditor((current) =>
                                current
                                  ? {
                                      ...current,
                                      visible: event.target.checked,
                                    }
                                  : current,
                              )
                            }
                          />
                          Tampilkan link di footer
                        </label>
                        {linkError && (
                          <p role="alert" className="mt-3 text-sm text-danger">
                            {linkError}
                          </p>
                        )}
                        <div className="mt-4 flex justify-end gap-3">
                          <button
                            type="button"
                            onClick={() => setLinkEditor(null)}
                            className="rounded-lg border border-line px-4 py-2 text-sm font-medium text-ink-secondary transition-colors hover:bg-surface-muted"
                          >
                            Batal
                          </button>
                          <button
                            type="submit"
                            disabled={isSavingLink}
                            className="rounded-lg bg-brand px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-brand-strong disabled:cursor-not-allowed disabled:opacity-40"
                          >
                            {isSavingLink ? "Menyimpan..." : "Simpan link"}
                          </button>
                        </div>
                      </form>
                    )}

                    <div className="mt-2 sm:pl-11">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <p className="text-xs font-medium uppercase tracking-wide text-ink-muted">
                          Link
                        </p>
                        <button
                          type="button"
                          onClick={() => openCreateLink(column.id)}
                          disabled={linkEditor !== null}
                          aria-label={`Tambah link di kolom ${column.title}`}
                          className="rounded-lg border border-line px-3 py-1 text-xs font-medium text-ink-secondary transition-colors hover:bg-surface-muted disabled:cursor-not-allowed disabled:opacity-40"
                        >
                          Tambah link
                        </button>
                      </div>
                      <ul
                        aria-label={`Link kolom ${column.title}`}
                        className="mt-2 divide-y divide-line"
                      >
                        {columnLinks.length === 0 && (
                          <li className="py-3 text-sm text-ink-secondary">
                            Belum ada link di kolom ini.
                          </li>
                        )}
                        {columnLinks.map((link, linkIndex) => (
                          <li
                            key={link.id}
                            className="flex flex-wrap items-center gap-3 py-2"
                          >
                            <ReorderButtons
                              index={linkIndex}
                              count={columnLinks.length}
                              onMove={(toIndex) =>
                                void handleMoveLink(
                                  column.id,
                                  linkIndex,
                                  toIndex,
                                )
                              }
                            />
                            <div className="min-w-0 flex-1">
                              <p className="truncate text-sm text-ink">
                                {link.label}
                              </p>
                              <p className="truncate text-xs text-ink-secondary">
                                {link.href}
                              </p>
                            </div>
                            <div className="flex flex-wrap items-center gap-2">
                              {!link.visible && (
                                <span className="rounded-full bg-surface-muted px-2 py-0.5 text-xs font-medium text-ink-secondary">
                                  Tersembunyi
                                </span>
                              )}
                              <label className="flex items-center gap-1.5 text-xs text-ink-secondary">
                                <input
                                  type="checkbox"
                                  className={checkboxClass}
                                  checked={link.visible}
                                  disabled={busyLinkStatusId === link.id}
                                  aria-label={`Tampilkan ${link.label}`}
                                  onChange={() =>
                                    void handleToggleLinkVisible(link)
                                  }
                                />
                                Tampil
                              </label>
                              <button
                                type="button"
                                onClick={() => openEditLink(link)}
                                disabled={linkEditor !== null}
                                aria-label={`Edit link ${link.label}`}
                                className="rounded-lg border border-line px-3 py-1 text-xs font-medium text-ink-secondary transition-colors hover:bg-surface-muted disabled:cursor-not-allowed disabled:opacity-40"
                              >
                                Edit
                              </button>
                              <button
                                type="button"
                                onClick={() => setPendingDeleteLink(link)}
                                aria-label={`Hapus link ${link.label}`}
                                className="rounded-lg border border-danger-line px-3 py-1 text-xs font-medium text-danger transition-colors hover:bg-danger-soft"
                              >
                                Hapus
                              </button>
                            </div>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </li>
                );
              })}
            </ul>
          </section>
        </div>
      )}

      <ConfirmDialog
        open={pendingDeleteColumn !== null}
        title="Hapus kolom footer"
        description={
          pendingDeleteColumn
            ? `Kolom "${pendingDeleteColumn.title}" beserta seluruh link di dalamnya akan dihapus permanen.`
            : undefined
        }
        confirmLabel="Hapus"
        onConfirm={() => void handleConfirmDeleteColumn()}
        onCancel={() => setPendingDeleteColumn(null)}
      />

      <ConfirmDialog
        open={pendingDeleteLink !== null}
        title="Hapus link footer"
        description={
          pendingDeleteLink
            ? `Link "${pendingDeleteLink.label}" akan dihapus permanen dari footer.`
            : undefined
        }
        confirmLabel="Hapus"
        onConfirm={() => void handleConfirmDeleteLink()}
        onCancel={() => setPendingDeleteLink(null)}
      />
    </div>
  );
}
