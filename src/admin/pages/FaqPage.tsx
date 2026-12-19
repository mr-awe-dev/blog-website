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

interface FaqSettingsDto {
  heading: string;
  description: string;
  visible: boolean;
}

interface FaqItemDto {
  id: string;
  question: string;
  answer: string;
  mediaId: string | null;
  sortOrder: number;
  enabled: boolean;
  defaultOpen: boolean;
}

interface MediaAsset {
  id: string;
  publicUrl: string;
}

interface FaqDraft {
  question: string;
  answer: string;
  image: ImageValue | null;
  enabled: boolean;
  defaultOpen: boolean;
}

interface FaqEditorState {
  id: string | null;
  draft: FaqDraft;
}

const EMPTY_SETTINGS: FaqSettingsDto = {
  heading: "",
  description: "",
  visible: true,
};

const EMPTY_DRAFT: FaqDraft = {
  question: "",
  answer: "",
  image: null,
  enabled: true,
  defaultOpen: false,
};

const inputClass =
  "w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 outline-none transition-colors focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20";

const checkboxClass =
  "h-4 w-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500";

const jsonHeaders = { "Content-Type": "application/json" };

function toSettingsForm(settings: FaqSettingsDto | null): FaqSettingsDto {
  if (!settings) return EMPTY_SETTINGS;
  return {
    heading: settings.heading,
    description: settings.description,
    visible: settings.visible,
  };
}

function FaqBlocker({ when }: { when: boolean }) {
  const blocker = useBlocker(when);

  return (
    <ConfirmDialog
      open={blocker.state === "blocked"}
      title="Perubahan belum disimpan"
      description="Anda memiliki perubahan pada pengaturan FAQ yang belum disimpan. Yakin ingin meninggalkan halaman ini?"
      confirmLabel="Tinggalkan halaman"
      onConfirm={() => blocker.proceed?.()}
      onCancel={() => blocker.reset?.()}
    />
  );
}

export default function FaqPage() {
  const toast = useToast();
  const [settings, setSettings] = useState<FaqSettingsDto>(EMPTY_SETTINGS);
  const [baseline, setBaseline] = useState<FaqSettingsDto>(EMPTY_SETTINGS);
  const [items, setItems] = useState<FaqItemDto[]>([]);
  const [mediaUrlById, setMediaUrlById] = useState<Map<string, string>>(
    new Map(),
  );
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [isSavingSettings, setIsSavingSettings] = useState(false);
  const [attempt, setAttempt] = useState(0);

  const [editor, setEditor] = useState<FaqEditorState | null>(null);
  const [editorError, setEditorError] = useState<string | null>(null);
  const [isSavingItem, setIsSavingItem] = useState(false);
  const [busyStatusId, setBusyStatusId] = useState<string | null>(null);
  const [pendingDelete, setPendingDelete] = useState<FaqItemDto | null>(null);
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
      adminFetch<FaqSettingsDto | null>("/api/admin/settings/faq"),
      adminFetch<FaqItemDto[]>("/api/admin/faqs"),
      adminFetch<MediaAsset[]>("/api/admin/media"),
    ])
      .then(([faqSettings, faqItems, media]) => {
        if (!active) return;
        const next = toSettingsForm(faqSettings);
        setSettings(next);
        setBaseline(next);
        setItems(faqItems);
        setMediaUrlById(new Map(media.map((item) => [item.id, item.publicUrl])));
      })
      .catch(() => {
        if (active) {
          setLoadError(
            "Gagal memuat data FAQ. Periksa koneksi Anda lalu coba lagi.",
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

  function updateSettings(patch: Partial<FaqSettingsDto>) {
    setSettings((current) => ({ ...current, ...patch }));
  }

  async function handleSaveSettings() {
    if (isSavingSettings || !isDirty) return;
    setIsSavingSettings(true);
    try {
      await adminFetch<FaqSettingsDto>("/api/admin/settings/faq", {
        method: "PUT",
        headers: jsonHeaders,
        body: JSON.stringify(settings),
      });
      setBaseline(settings);
      toast.success("Pengaturan FAQ berhasil disimpan.");
    } catch {
      toast.error("Gagal menyimpan pengaturan FAQ. Coba lagi.");
    } finally {
      setIsSavingSettings(false);
    }
  }

  function openCreate() {
    setEditor({ id: null, draft: EMPTY_DRAFT });
    setEditorError(null);
  }

  function openEdit(item: FaqItemDto) {
    setEditor({
      id: item.id,
      draft: {
        question: item.question,
        answer: item.answer,
        image: item.mediaId
          ? { mediaId: item.mediaId, url: mediaUrlById.get(item.mediaId) ?? "" }
          : null,
        enabled: item.enabled,
        defaultOpen: item.defaultOpen,
      },
    });
    setEditorError(null);
  }

  function updateDraft(patch: Partial<FaqDraft>) {
    setEditor((current) =>
      current ? { ...current, draft: { ...current.draft, ...patch } } : current,
    );
  }

  async function handleSubmitItem() {
    if (!editor || isSavingItem) return;
    const { id, draft } = editor;
    if (!draft.question.trim() || !draft.answer.trim()) {
      setEditorError("Pertanyaan dan jawaban wajib diisi.");
      return;
    }
    const payload = {
      question: draft.question,
      answer: draft.answer,
      mediaId: draft.image?.mediaId ?? null,
      enabled: draft.enabled,
      defaultOpen: draft.defaultOpen,
    };
    setIsSavingItem(true);
    setEditorError(null);
    try {
      if (id) {
        const saved = await adminFetch<FaqItemDto>(`/api/admin/faqs/${id}`, {
          method: "PUT",
          headers: jsonHeaders,
          body: JSON.stringify(payload),
        });
        setItems((current) =>
          current.map((item) => (item.id === id ? saved : item)),
        );
        toast.success("FAQ berhasil diperbarui.");
      } else {
        const created = await adminFetch<FaqItemDto>("/api/admin/faqs", {
          method: "POST",
          headers: jsonHeaders,
          body: JSON.stringify(payload),
        });
        setItems((current) => [...current, created]);
        toast.success("FAQ berhasil ditambahkan.");
      }
      setEditor(null);
    } catch {
      setEditorError("Gagal menyimpan FAQ. Coba lagi.");
    } finally {
      setIsSavingItem(false);
    }
  }

  async function handleToggleEnabled(item: FaqItemDto) {
    if (busyStatusId !== null) return;
    const nextEnabled = !item.enabled;
    setBusyStatusId(item.id);
    try {
      const saved = await adminFetch<FaqItemDto>(
        `/api/admin/faqs/${item.id}/status`,
        {
          method: "PATCH",
          headers: jsonHeaders,
          body: JSON.stringify({ enabled: nextEnabled }),
        },
      );
      setItems((current) =>
        current.map((row) =>
          row.id === item.id
            ? { ...row, enabled: saved?.enabled ?? nextEnabled }
            : row,
        ),
      );
      toast.success(
        nextEnabled ? "FAQ berhasil diaktifkan." : "FAQ berhasil dinonaktifkan.",
      );
    } catch {
      toast.error("Gagal mengubah status FAQ. Coba lagi.");
    } finally {
      setBusyStatusId(null);
    }
  }

  async function handleConfirmDelete() {
    if (!pendingDelete || isDeleting) return;
    const target = pendingDelete;
    setIsDeleting(true);
    try {
      await adminFetch(`/api/admin/faqs/${target.id}`, { method: "DELETE" });
      setItems((current) => current.filter((item) => item.id !== target.id));
      setPendingDelete(null);
      toast.success("FAQ berhasil dihapus.");
    } catch {
      toast.error("Gagal menghapus FAQ. Coba lagi.");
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
      await adminFetch("/api/admin/faqs/order", {
        method: "PUT",
        headers: jsonHeaders,
        body: JSON.stringify({ ids: next.map((item) => item.id) }),
      });
      setItems(next);
      toast.success("Urutan FAQ berhasil diubah.");
    } catch {
      toast.error("Gagal mengubah urutan FAQ. Coba lagi.");
    }
  }

  return (
    <div className="mx-auto max-w-4xl">
      <PageHeader
        title="FAQ"
        description="Pengaturan bagian FAQ dan daftar pertanyaan yang tampil di website."
      />

      <FaqBlocker when={isDirty} />

      {isLoading && (
        <div
          role="status"
          className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-white p-6 text-sm text-slate-500"
        >
          <span className="h-4 w-4 animate-spin rounded-full border-2 border-emerald-500 border-t-transparent" />
          Memuat FAQ...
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
          <section className="rounded-2xl border border-slate-200 bg-white p-6">
            <h2 className="text-base font-semibold text-slate-900">
              Pengaturan FAQ
            </h2>
            <form
              className="mt-4 space-y-4"
              onSubmit={(event) => {
                event.preventDefault();
                void handleSaveSettings();
              }}
            >
              <FormField
                label="Judul Bagian FAQ"
                htmlFor="faq-heading"
                hint="Baris baru akan ditampilkan sebagai baris terpisah."
              >
                <textarea
                  id="faq-heading"
                  rows={2}
                  className={inputClass}
                  value={settings.heading}
                  onChange={(event) =>
                    updateSettings({ heading: event.target.value })
                  }
                />
              </FormField>
              <FormField
                label="Deskripsi Bagian FAQ"
                htmlFor="faq-description"
              >
                <textarea
                  id="faq-description"
                  rows={3}
                  className={inputClass}
                  value={settings.description}
                  onChange={(event) =>
                    updateSettings({ description: event.target.value })
                  }
                />
              </FormField>
              <label className="flex items-center gap-2 text-sm text-slate-700">
                <input
                  type="checkbox"
                  className={checkboxClass}
                  checked={settings.visible}
                  onChange={(event) =>
                    updateSettings({ visible: event.target.checked })
                  }
                />
                Tampilkan bagian FAQ di website
              </label>
              <FormActions
                onSave={handleSaveSettings}
                onCancel={() => setSettings(baseline)}
                isSaving={isSavingSettings}
                isDirty={isDirty}
              />
            </form>
          </section>

          <section className="rounded-2xl border border-slate-200 bg-white p-6">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 className="text-base font-semibold text-slate-900">
                  Daftar FAQ
                </h2>
                <p className="mt-1 text-sm text-slate-500">
                  Urutan di sini menentukan urutan tampil di website.
                </p>
              </div>
              <button
                type="button"
                onClick={openCreate}
                disabled={editor !== null}
                className="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-40"
              >
                Tambah FAQ
              </button>
            </div>

            {editor && (
              <form
                className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50/50 p-4"
                onSubmit={(event) => {
                  event.preventDefault();
                  void handleSubmitItem();
                }}
              >
                <h3 className="text-sm font-semibold text-slate-900">
                  {editor.id ? "Edit FAQ" : "FAQ baru"}
                </h3>
                <div className="mt-3 space-y-4">
                  <FormField label="Pertanyaan" htmlFor="faq-item-question">
                    <input
                      id="faq-item-question"
                      className={inputClass}
                      value={editor.draft.question}
                      onChange={(event) =>
                        updateDraft({ question: event.target.value })
                      }
                    />
                  </FormField>
                  <FormField label="Jawaban" htmlFor="faq-item-answer">
                    <textarea
                      id="faq-item-answer"
                      rows={4}
                      className={inputClass}
                      value={editor.draft.answer}
                      onChange={(event) =>
                        updateDraft({ answer: event.target.value })
                      }
                    />
                  </FormField>
                  <FormField
                    label="Gambar"
                    htmlFor="faq-item-image"
                    hint="Opsional. Gambar pendukung jawaban FAQ."
                  >
                    <div
                      id="faq-item-image"
                      role="group"
                      aria-labelledby="faq-item-image-label"
                      aria-describedby="faq-item-image-hint"
                    >
                      <ImageUploadField
                        value={editor.draft.image}
                        onChange={(image) => updateDraft({ image })}
                      />
                    </div>
                  </FormField>
                  <div className="flex flex-wrap gap-4">
                    <label className="flex items-center gap-2 text-sm text-slate-700">
                      <input
                        type="checkbox"
                        className={checkboxClass}
                        checked={editor.draft.enabled}
                        onChange={(event) =>
                          updateDraft({ enabled: event.target.checked })
                        }
                      />
                      Aktifkan FAQ
                    </label>
                    <label className="flex items-center gap-2 text-sm text-slate-700">
                      <input
                        type="checkbox"
                        className={checkboxClass}
                        checked={editor.draft.defaultOpen}
                        onChange={(event) =>
                          updateDraft({ defaultOpen: event.target.checked })
                        }
                      />
                      Buka jawaban secara default
                    </label>
                  </div>
                </div>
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
                    disabled={isSavingItem}
                    className="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    {isSavingItem ? "Menyimpan..." : "Simpan FAQ"}
                  </button>
                </div>
              </form>
            )}

            <ul
              aria-label="Daftar FAQ"
              className="mt-4 divide-y divide-slate-100"
            >
              {items.length === 0 && (
                <li className="py-6 text-center text-sm text-slate-500">
                  Belum ada FAQ.
                </li>
              )}
              {items.map((item, index) => {
                const imageUrl = item.mediaId
                  ? mediaUrlById.get(item.mediaId)
                  : undefined;
                return (
                  <li
                    key={item.id}
                    className="flex flex-wrap items-center gap-3 py-3"
                  >
                    <ReorderButtons
                      index={index}
                      count={items.length}
                      onMove={(toIndex) => void handleMove(index, toIndex)}
                    />
                    {imageUrl && (
                      <img
                        src={imageUrl}
                        alt=""
                        className="h-10 w-16 rounded-lg border border-slate-200 object-cover"
                      />
                    )}
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium text-slate-900">
                        {item.question}
                      </p>
                      <p className="truncate text-xs text-slate-500">
                        {item.answer}
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      {!item.enabled && (
                        <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-500">
                          Nonaktif
                        </span>
                      )}
                      {item.defaultOpen && (
                        <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-xs font-medium text-emerald-700">
                          Terbuka default
                        </span>
                      )}
                      <label className="flex items-center gap-1.5 text-xs text-slate-600">
                        <input
                          type="checkbox"
                          className={checkboxClass}
                          checked={item.enabled}
                          disabled={busyStatusId === item.id}
                          aria-label={`Aktifkan ${item.question}`}
                          onChange={() => void handleToggleEnabled(item)}
                        />
                        Aktif
                      </label>
                      <button
                        type="button"
                        onClick={() => openEdit(item)}
                        disabled={editor !== null}
                        aria-label={`Edit ${item.question}`}
                        className="rounded-lg border border-slate-200 px-3 py-1 text-xs font-medium text-slate-600 transition-colors hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-40"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => setPendingDelete(item)}
                        aria-label={`Hapus ${item.question}`}
                        className="rounded-lg border border-red-200 px-3 py-1 text-xs font-medium text-red-600 transition-colors hover:bg-red-50"
                      >
                        Hapus
                      </button>
                    </div>
                  </li>
                );
              })}
            </ul>
          </section>
        </div>
      )}

      <ConfirmDialog
        open={pendingDelete !== null}
        title="Hapus FAQ"
        description={
          pendingDelete
            ? `FAQ "${pendingDelete.question}" akan dihapus permanen.`
            : undefined
        }
        confirmLabel="Hapus"
        onConfirm={() => void handleConfirmDelete()}
        onCancel={() => setPendingDelete(null)}
      />
    </div>
  );
}
