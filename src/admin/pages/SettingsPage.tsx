import { useCallback, useEffect, useState } from "react";
import { useBeforeUnload, useBlocker } from "react-router-dom";
import { adminFetch } from "../../lib/api";
import ConfirmDialog from "../components/ConfirmDialog";
import FormActions from "../components/FormActions";
import FormField from "../components/FormField";
import ImageUploadField, {
  type ImageValue,
} from "../components/ImageUploadField";
import PageHeader from "../components/PageHeader";
import ReorderButtons from "../components/ReorderButtons";
import { useToast } from "../components/Toast";

interface SiteSettingsDto {
  siteName: string;
  brandName: string;
  logoMediaId: string | null;
  faviconMediaId: string | null;
  description: string;
  contactEmail: string;
  contactInfo: string;
  defaultSeoTitle: string;
  defaultSeoDescription: string;
  ogMediaId: string | null;
}

interface MediaAsset {
  id: string;
  publicUrl: string;
}

interface SocialLinkDto {
  id: string;
  platform: string;
  url: string;
  sortOrder: number;
  visible: boolean;
}

interface SeoForm {
  title: string;
  description: string;
  og: ImageValue | null;
}

interface SocialDraft {
  platform: string;
  url: string;
  visible: boolean;
}

interface SocialEditorState {
  id: string | null;
  draft: SocialDraft;
}

const EMPTY_SITE: SiteSettingsDto = {
  siteName: "",
  brandName: "",
  logoMediaId: null,
  faviconMediaId: null,
  description: "",
  contactEmail: "",
  contactInfo: "",
  defaultSeoTitle: "",
  defaultSeoDescription: "",
  ogMediaId: null,
};

const EMPTY_SEO: SeoForm = { title: "", description: "", og: null };

const EMPTY_DRAFT: SocialDraft = { platform: "", url: "", visible: true };

const inputClass =
  "w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 outline-none transition-colors focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20";

const checkboxClass =
  "h-4 w-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500";

const jsonHeaders = { "Content-Type": "application/json" };

function toSiteFields(settings: SiteSettingsDto | null): SiteSettingsDto {
  if (!settings) return EMPTY_SITE;
  return {
    siteName: settings.siteName,
    brandName: settings.brandName,
    logoMediaId: settings.logoMediaId,
    faviconMediaId: settings.faviconMediaId,
    description: settings.description,
    contactEmail: settings.contactEmail,
    contactInfo: settings.contactInfo,
    defaultSeoTitle: settings.defaultSeoTitle,
    defaultSeoDescription: settings.defaultSeoDescription,
    ogMediaId: settings.ogMediaId,
  };
}

function toSeoForm(
  settings: SiteSettingsDto | null,
  mediaUrlById: Map<string, string>,
): SeoForm {
  if (!settings) return EMPTY_SEO;
  const og = settings.ogMediaId
    ? {
        mediaId: settings.ogMediaId,
        url: mediaUrlById.get(settings.ogMediaId) ?? "",
      }
    : null;
  return {
    title: settings.defaultSeoTitle,
    description: settings.defaultSeoDescription,
    og,
  };
}

function toSitePayload(
  settings: SiteSettingsDto | null,
  seo: SeoForm,
): SiteSettingsDto {
  return {
    ...toSiteFields(settings),
    defaultSeoTitle: seo.title,
    defaultSeoDescription: seo.description,
    ogMediaId: seo.og?.mediaId ?? null,
  };
}

function SettingsBlocker({ when }: { when: boolean }) {
  const blocker = useBlocker(when);

  return (
    <ConfirmDialog
      open={blocker.state === "blocked"}
      title="Perubahan belum disimpan"
      description="Anda memiliki perubahan pada pengaturan SEO yang belum disimpan. Yakin ingin meninggalkan halaman ini?"
      confirmLabel="Tinggalkan halaman"
      onConfirm={() => blocker.proceed?.()}
      onCancel={() => blocker.reset?.()}
    />
  );
}

export default function SettingsPage() {
  const toast = useToast();
  const [site, setSite] = useState<SiteSettingsDto | null>(null);
  const [seo, setSeo] = useState<SeoForm>(EMPTY_SEO);
  const [seoBaseline, setSeoBaseline] = useState<SeoForm>(EMPTY_SEO);
  const [links, setLinks] = useState<SocialLinkDto[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [isSavingSeo, setIsSavingSeo] = useState(false);
  const [attempt, setAttempt] = useState(0);

  const [editor, setEditor] = useState<SocialEditorState | null>(null);
  const [editorError, setEditorError] = useState<string | null>(null);
  const [isSavingLink, setIsSavingLink] = useState(false);
  const [pendingDelete, setPendingDelete] = useState<SocialLinkDto | null>(
    null,
  );
  const [isDeleting, setIsDeleting] = useState(false);

  const isDirty = !isLoading && JSON.stringify(seo) !== JSON.stringify(seoBaseline);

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
      adminFetch<SiteSettingsDto | null>("/api/admin/settings/site"),
      adminFetch<MediaAsset[]>("/api/admin/media"),
      adminFetch<SocialLinkDto[]>("/api/admin/social-links"),
    ])
      .then(([settings, media, socialLinks]) => {
        if (!active) return;
        const urlById = new Map(
          media.map((item) => [item.id, item.publicUrl]),
        );
        const nextSeo = toSeoForm(settings, urlById);
        setSite(toSiteFields(settings));
        setSeo(nextSeo);
        setSeoBaseline(nextSeo);
        setLinks(socialLinks);
      })
      .catch(() => {
        if (active) {
          setLoadError(
            "Gagal memuat pengaturan. Periksa koneksi Anda lalu coba lagi.",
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

  function updateSeo(patch: Partial<SeoForm>) {
    setSeo((current) => ({ ...current, ...patch }));
  }

  async function handleSaveSeo() {
    if (isSavingSeo || !isDirty) return;
    setIsSavingSeo(true);
    try {
      const payload = toSitePayload(site, seo);
      const saved = await adminFetch<SiteSettingsDto>(
        "/api/admin/settings/site",
        { method: "PUT", headers: jsonHeaders, body: JSON.stringify(payload) },
      );
      setSite(toSiteFields(saved ?? payload));
      setSeoBaseline(seo);
      toast.success("Pengaturan SEO berhasil disimpan.");
    } catch {
      toast.error("Gagal menyimpan pengaturan SEO. Coba lagi.");
    } finally {
      setIsSavingSeo(false);
    }
  }

  function openCreateLink() {
    setEditor({ id: null, draft: EMPTY_DRAFT });
    setEditorError(null);
  }

  function openEditLink(link: SocialLinkDto) {
    setEditor({
      id: link.id,
      draft: {
        platform: link.platform,
        url: link.url,
        visible: link.visible,
      },
    });
    setEditorError(null);
  }

  function updateDraft(patch: Partial<SocialDraft>) {
    setEditor((current) =>
      current ? { ...current, draft: { ...current.draft, ...patch } } : current,
    );
  }

  async function handleSubmitLink() {
    if (!editor || isSavingLink) return;
    const { id, draft } = editor;
    if (!draft.platform.trim() || !draft.url.trim()) {
      setEditorError("Platform dan URL wajib diisi.");
      return;
    }
    setIsSavingLink(true);
    setEditorError(null);
    try {
      if (id) {
        const saved = await adminFetch<SocialLinkDto>(
          `/api/admin/social-links/${id}`,
          { method: "PUT", headers: jsonHeaders, body: JSON.stringify(draft) },
        );
        setLinks((current) =>
          current.map((link) => (link.id === id ? saved : link)),
        );
        toast.success("Tautan sosial berhasil diperbarui.");
      } else {
        const created = await adminFetch<SocialLinkDto>(
          "/api/admin/social-links",
          { method: "POST", headers: jsonHeaders, body: JSON.stringify(draft) },
        );
        setLinks((current) => [...current, created]);
        toast.success("Tautan sosial berhasil ditambahkan.");
      }
      setEditor(null);
    } catch {
      setEditorError("Gagal menyimpan tautan sosial. Coba lagi.");
    } finally {
      setIsSavingLink(false);
    }
  }

  async function handleMove(index: number, toIndex: number) {
    if (toIndex < 0 || toIndex >= links.length) return;
    const next = [...links];
    const [moved] = next.splice(index, 1);
    next.splice(toIndex, 0, moved);
    try {
      await adminFetch("/api/admin/social-links/order", {
        method: "PUT",
        headers: jsonHeaders,
        body: JSON.stringify({ ids: next.map((link) => link.id) }),
      });
      setLinks(next);
      toast.success("Urutan tautan sosial berhasil diubah.");
    } catch {
      toast.error("Gagal mengubah urutan tautan sosial. Coba lagi.");
    }
  }

  async function handleConfirmDelete() {
    if (!pendingDelete || isDeleting) return;
    const target = pendingDelete;
    setIsDeleting(true);
    try {
      await adminFetch(`/api/admin/social-links/${target.id}`, {
        method: "DELETE",
      });
      setLinks((current) => current.filter((link) => link.id !== target.id));
      if (editor?.id === target.id) setEditor(null);
      setPendingDelete(null);
      toast.success("Tautan sosial berhasil dihapus.");
    } catch {
      toast.error("Gagal menghapus tautan sosial. Coba lagi.");
    } finally {
      setIsDeleting(false);
    }
  }

  return (
    <div className="mx-auto max-w-4xl">
      <PageHeader
        title="Pengaturan"
        description="SEO default dan tautan media sosial website."
      />

      <SettingsBlocker when={isDirty} />

      {isLoading && (
        <div
          role="status"
          className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-white p-6 text-sm text-slate-500"
        >
          <span className="h-4 w-4 animate-spin rounded-full border-2 border-emerald-500 border-t-transparent" />
          Memuat pengaturan...
        </div>
      )}

      {!isLoading && loadError && (
        <div
          role="alert"
          className="rounded-2xl border border-red-200 bg-red-50 p-6"
        >
          <p className="text-sm text-red-700">{loadError}</p>
          <button
            type="button"
            onClick={() => setAttempt((current) => current + 1)}
            className="mt-4 rounded-lg bg-emerald-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-emerald-700"
          >
            Coba lagi
          </button>
        </div>
      )}

      {!isLoading && !loadError && (
        <div className="space-y-6">
          <form
            onSubmit={(event) => {
              event.preventDefault();
              void handleSaveSeo();
            }}
          >
            <section className="rounded-2xl border border-slate-200 bg-white p-6">
              <h2 className="text-base font-semibold text-slate-900">
                SEO Default
              </h2>
              <p className="mt-1 text-sm text-slate-500">
                Meta default untuk halaman yang tidak memiliki SEO sendiri.
              </p>
              <div className="mt-4 space-y-4">
                <FormField label="Judul SEO Default" htmlFor="settings-seo-title">
                  <input
                    id="settings-seo-title"
                    className={inputClass}
                    value={seo.title}
                    onChange={(event) => updateSeo({ title: event.target.value })}
                  />
                </FormField>
                <FormField
                  label="Deskripsi SEO Default"
                  htmlFor="settings-seo-description"
                >
                  <textarea
                    id="settings-seo-description"
                    rows={3}
                    className={inputClass}
                    value={seo.description}
                    onChange={(event) =>
                      updateSeo({ description: event.target.value })
                    }
                  />
                </FormField>
                <FormField
                  label="Gambar OG"
                  htmlFor="settings-og"
                  hint="Gambar pratinjau saat tautan dibagikan di media sosial."
                >
                  <div
                    id="settings-og"
                    role="group"
                    aria-labelledby="settings-og-label"
                    aria-describedby="settings-og-hint"
                  >
                    <ImageUploadField
                      value={seo.og}
                      onChange={(og) => updateSeo({ og })}
                    />
                  </div>
                </FormField>
              </div>
              <div className="mt-4">
                <FormActions
                  onSave={handleSaveSeo}
                  onCancel={() => setSeo(seoBaseline)}
                  isSaving={isSavingSeo}
                  isDirty={isDirty}
                />
              </div>
            </section>
          </form>

          <section className="rounded-2xl border border-slate-200 bg-white p-6">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 className="text-base font-semibold text-slate-900">
                  Tautan Sosial
                </h2>
                <p className="mt-1 text-sm text-slate-500">
                  Tautan media sosial yang tampil di footer website.
                </p>
              </div>
              <button
                type="button"
                onClick={openCreateLink}
                disabled={editor !== null}
                className="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-40"
              >
                Tambah tautan
              </button>
            </div>

            {editor && (
              <form
                className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50/50 p-4"
                onSubmit={(event) => {
                  event.preventDefault();
                  void handleSubmitLink();
                }}
              >
                <h3 className="text-sm font-semibold text-slate-900">
                  {editor.id ? "Edit tautan" : "Tautan baru"}
                </h3>
                <div className="mt-3 grid gap-4 sm:grid-cols-2">
                  <FormField label="Platform" htmlFor="social-platform">
                    <input
                      id="social-platform"
                      className={inputClass}
                      value={editor.draft.platform}
                      onChange={(event) =>
                        updateDraft({ platform: event.target.value })
                      }
                    />
                  </FormField>
                  <FormField
                    label="URL"
                    htmlFor="social-url"
                    hint="Contoh: https://instagram.com/namaanda"
                  >
                    <input
                      id="social-url"
                      className={inputClass}
                      value={editor.draft.url}
                      onChange={(event) =>
                        updateDraft({ url: event.target.value })
                      }
                    />
                  </FormField>
                </div>
                <label className="mt-3 flex items-center gap-2 text-sm text-slate-700">
                  <input
                    type="checkbox"
                    className={checkboxClass}
                    checked={editor.draft.visible}
                    onChange={(event) =>
                      updateDraft({ visible: event.target.checked })
                    }
                  />
                  Tampilkan di footer
                </label>
                {editorError && (
                  <p role="alert" className="mt-3 text-sm text-red-600">
                    {editorError}
                  </p>
                )}
                <div className="mt-4 flex justify-end gap-3">
                  <button
                    type="button"
                    onClick={() => setEditor(null)}
                    className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-600 transition-colors hover:bg-slate-100"
                  >
                    Batal
                  </button>
                  <button
                    type="submit"
                    disabled={isSavingLink}
                    className="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    {isSavingLink ? "Menyimpan..." : "Simpan tautan"}
                  </button>
                </div>
              </form>
            )}

            <ul
              aria-label="Daftar tautan sosial"
              className="mt-4 divide-y divide-slate-100"
            >
              {links.length === 0 && (
                <li className="py-6 text-center text-sm text-slate-500">
                  Belum ada tautan sosial.
                </li>
              )}
              {links.map((link, index) => (
                <li
                  key={link.id}
                  className="flex flex-wrap items-center gap-3 py-3"
                >
                  <ReorderButtons
                    index={index}
                    count={links.length}
                    onMove={(toIndex) => void handleMove(index, toIndex)}
                  />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-slate-900">
                      {link.platform}
                    </p>
                    <p className="truncate text-xs text-slate-500">{link.url}</p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    {!link.visible && (
                      <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-500">
                        Tersembunyi
                      </span>
                    )}
                    <button
                      type="button"
                      onClick={() => openEditLink(link)}
                      disabled={editor !== null}
                      aria-label={`Edit ${link.platform}`}
                      className="rounded-lg border border-slate-200 px-3 py-1 text-xs font-medium text-slate-600 transition-colors hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => setPendingDelete(link)}
                      aria-label={`Hapus ${link.platform}`}
                      className="rounded-lg border border-red-200 px-3 py-1 text-xs font-medium text-red-600 transition-colors hover:bg-red-50"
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
        title="Hapus tautan sosial"
        description={
          pendingDelete
            ? `Tautan "${pendingDelete.platform}" akan dihapus permanen dari footer.`
            : undefined
        }
        confirmLabel="Hapus"
        onConfirm={() => void handleConfirmDelete()}
        onCancel={() => setPendingDelete(null)}
      />
    </div>
  );
}
