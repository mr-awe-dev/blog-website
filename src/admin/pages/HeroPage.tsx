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

interface HeroSettingsDto {
  heading: string;
  description: string;
  ctaLabel: string;
  ctaUrl: string;
  autoplay: boolean;
  intervalMs: number;
  showControls: boolean;
  visible: boolean;
}

interface HeroSlideDto {
  id: string;
  mediaId: string | null;
  alt: string;
  sortOrder: number;
  visible: boolean;
}

interface MediaAsset {
  id: string;
  publicUrl: string;
}

interface HeroForm {
  heading: string;
  description: string;
  ctaLabel: string;
  ctaUrl: string;
  autoplay: boolean;
  intervalMs: string;
  showControls: boolean;
  visible: boolean;
}

interface SlideDraft {
  image: ImageValue | null;
  alt: string;
  visible: boolean;
}

interface SlideEditorState {
  id: string | null;
  draft: SlideDraft;
}

const DEFAULT_INTERVAL_MS = 5000;

const EMPTY_FORM: HeroForm = {
  heading: "",
  description: "",
  ctaLabel: "",
  ctaUrl: "",
  autoplay: true,
  intervalMs: String(DEFAULT_INTERVAL_MS),
  showControls: true,
  visible: true,
};

const EMPTY_DRAFT: SlideDraft = { image: null, alt: "", visible: true };

const inputClass =
  "w-full rounded-lg border border-line bg-surface px-3 py-2 text-sm text-ink outline-none transition-colors focus:border-brand focus:ring-2 focus:ring-brand-soft";

const checkboxClass =
  "h-4 w-4 rounded border-line text-brand-ink focus:ring-brand";

const jsonHeaders = { "Content-Type": "application/json" };

function toForm(settings: HeroSettingsDto | null): HeroForm {
  if (!settings) return EMPTY_FORM;
  return {
    heading: settings.heading,
    description: settings.description,
    ctaLabel: settings.ctaLabel,
    ctaUrl: settings.ctaUrl,
    autoplay: settings.autoplay,
    intervalMs: String(settings.intervalMs),
    showControls: settings.showControls,
    visible: settings.visible,
  };
}

function toPayload(form: HeroForm, intervalMs: number): HeroSettingsDto {
  return {
    heading: form.heading,
    description: form.description,
    ctaLabel: form.ctaLabel,
    ctaUrl: form.ctaUrl,
    autoplay: form.autoplay,
    intervalMs,
    showControls: form.showControls,
    visible: form.visible,
  };
}

function HeroBlocker({ when }: { when: boolean }) {
  const blocker = useBlocker(when);

  return (
    <ConfirmDialog
      open={blocker.state === "blocked"}
      title="Perubahan belum disimpan"
      description="Anda memiliki perubahan pada pengaturan hero yang belum disimpan. Yakin ingin meninggalkan halaman ini?"
      confirmLabel="Tinggalkan halaman"
      onConfirm={() => blocker.proceed?.()}
      onCancel={() => blocker.reset?.()}
    />
  );
}

export default function HeroPage() {
  const toast = useToast();
  const [form, setForm] = useState<HeroForm>(EMPTY_FORM);
  const [baseline, setBaseline] = useState<HeroForm>(EMPTY_FORM);
  const [slides, setSlides] = useState<HeroSlideDto[]>([]);
  const [mediaUrlById, setMediaUrlById] = useState<Map<string, string>>(
    new Map(),
  );
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [isSavingSettings, setIsSavingSettings] = useState(false);
  const [intervalError, setIntervalError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);

  const [editor, setEditor] = useState<SlideEditorState | null>(null);
  const [editorError, setEditorError] = useState<string | null>(null);
  const [isSavingSlide, setIsSavingSlide] = useState(false);
  const [pendingDelete, setPendingDelete] = useState<HeroSlideDto | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const isDirty =
    !isLoading && JSON.stringify(form) !== JSON.stringify(baseline);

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
      adminFetch<HeroSettingsDto | null>("/api/admin/settings/hero"),
      adminFetch<HeroSlideDto[]>("/api/admin/hero-slides"),
      adminFetch<MediaAsset[]>("/api/admin/media"),
    ])
      .then(([settings, slideRows, media]) => {
        if (!active) return;
        const next = toForm(settings);
        setForm(next);
        setBaseline(next);
        setSlides(slideRows);
        setMediaUrlById(
          new Map(media.map((item) => [item.id, item.publicUrl])),
        );
      })
      .catch(() => {
        if (active) {
          setLoadError(
            "Gagal memuat data hero. Periksa koneksi Anda lalu coba lagi.",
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

  function update(patch: Partial<HeroForm>) {
    setForm((current) => ({ ...current, ...patch }));
  }

  async function handleSaveSettings() {
    if (isSavingSettings || !isDirty) return;
    const intervalMs = Number.parseInt(form.intervalMs, 10);
    if (!Number.isFinite(intervalMs) || intervalMs <= 0) {
      setIntervalError("Interval harus berupa angka positif (milidetik).");
      return;
    }
    setIntervalError(null);
    setIsSavingSettings(true);
    try {
      await adminFetch<HeroSettingsDto>("/api/admin/settings/hero", {
        method: "PUT",
        headers: jsonHeaders,
        body: JSON.stringify(toPayload(form, intervalMs)),
      });
      setBaseline(form);
      toast.success("Pengaturan hero berhasil disimpan.");
    } catch {
      toast.error("Gagal menyimpan pengaturan hero. Coba lagi.");
    } finally {
      setIsSavingSettings(false);
    }
  }

  function openCreate() {
    setEditor({ id: null, draft: EMPTY_DRAFT });
    setEditorError(null);
  }

  function openEdit(slide: HeroSlideDto) {
    setEditor({
      id: slide.id,
      draft: {
        image: slide.mediaId
          ? {
              mediaId: slide.mediaId,
              url: mediaUrlById.get(slide.mediaId) ?? "",
            }
          : null,
        alt: slide.alt,
        visible: slide.visible,
      },
    });
    setEditorError(null);
  }

  function updateDraft(patch: Partial<SlideDraft>) {
    setEditor((current) =>
      current ? { ...current, draft: { ...current.draft, ...patch } } : current,
    );
  }

  async function handleSubmitSlide() {
    if (!editor || isSavingSlide) return;
    const { id, draft } = editor;
    const payload = {
      mediaId: draft.image?.mediaId ?? null,
      alt: draft.alt,
      visible: draft.visible,
    };
    setIsSavingSlide(true);
    setEditorError(null);
    try {
      if (id) {
        const saved = await adminFetch<HeroSlideDto>(
          `/api/admin/hero-slides/${id}`,
          {
            method: "PUT",
            headers: jsonHeaders,
            body: JSON.stringify(payload),
          },
        );
        setSlides((current) =>
          current.map((slide) => (slide.id === id ? saved : slide)),
        );
        toast.success("Slide berhasil diperbarui.");
      } else {
        const created = await adminFetch<HeroSlideDto>(
          "/api/admin/hero-slides",
          {
            method: "POST",
            headers: jsonHeaders,
            body: JSON.stringify(payload),
          },
        );
        setSlides((current) => [...current, created]);
        toast.success("Slide berhasil ditambahkan.");
      }
      setEditor(null);
    } catch {
      setEditorError("Gagal menyimpan slide. Coba lagi.");
    } finally {
      setIsSavingSlide(false);
    }
  }

  async function handleConfirmDelete() {
    if (!pendingDelete || isDeleting) return;
    const target = pendingDelete;
    setIsDeleting(true);
    try {
      await adminFetch(`/api/admin/hero-slides/${target.id}`, {
        method: "DELETE",
      });
      setSlides((current) => current.filter((slide) => slide.id !== target.id));
      setPendingDelete(null);
      toast.success("Slide berhasil dihapus.");
    } catch {
      toast.error("Gagal menghapus slide. Coba lagi.");
    } finally {
      setIsDeleting(false);
    }
  }

  async function handleMove(index: number, toIndex: number) {
    if (toIndex < 0 || toIndex >= slides.length) return;
    const next = [...slides];
    const [moved] = next.splice(index, 1);
    next.splice(toIndex, 0, moved);
    try {
      await adminFetch("/api/admin/hero-slides/order", {
        method: "PUT",
        headers: jsonHeaders,
        body: JSON.stringify({ ids: next.map((slide) => slide.id) }),
      });
      setSlides(next);
      toast.success("Urutan slide berhasil diubah.");
    } catch {
      toast.error("Gagal mengubah urutan slide. Coba lagi.");
    }
  }

  return (
    <div className="mx-auto max-w-4xl">
      <PageHeader
        title="Hero"
        description="Pengaturan bagian hero dan slide gambar di halaman utama."
      />

      <HeroBlocker when={isDirty} />

      {isLoading && (
        <div
          role="status"
          className="flex items-center gap-3 rounded-2xl border border-line bg-surface p-6 text-sm text-ink-secondary"
        >
          <span className="h-4 w-4 animate-spin rounded-full border-2 border-brand border-t-transparent" />
          Memuat hero...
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
            <h2 className="text-base font-semibold text-ink">
              Pengaturan Hero
            </h2>
            <form
              className="mt-4 space-y-4"
              onSubmit={(event) => {
                event.preventDefault();
                void handleSaveSettings();
              }}
            >
              <FormField label="Judul Hero" htmlFor="hero-heading">
                <input
                  id="hero-heading"
                  className={inputClass}
                  value={form.heading}
                  onChange={(event) => update({ heading: event.target.value })}
                />
              </FormField>
              <FormField label="Deskripsi Hero" htmlFor="hero-description">
                <textarea
                  id="hero-description"
                  rows={3}
                  className={inputClass}
                  value={form.description}
                  onChange={(event) =>
                    update({ description: event.target.value })
                  }
                />
              </FormField>
              <div className="grid gap-4 sm:grid-cols-2">
                <FormField label="Label CTA" htmlFor="hero-cta-label">
                  <input
                    id="hero-cta-label"
                    className={inputClass}
                    value={form.ctaLabel}
                    onChange={(event) =>
                      update({ ctaLabel: event.target.value })
                    }
                  />
                </FormField>
                <FormField label="Tautan CTA" htmlFor="hero-cta-url">
                  <input
                    id="hero-cta-url"
                    className={inputClass}
                    value={form.ctaUrl}
                    onChange={(event) => update({ ctaUrl: event.target.value })}
                  />
                </FormField>
              </div>
              <FormField
                label="Interval (ms)"
                htmlFor="hero-interval"
                hint="Jeda perpindahan slide otomatis, dalam milidetik."
                error={intervalError}
              >
                <input
                  id="hero-interval"
                  type="number"
                  min={1}
                  step={100}
                  className={inputClass}
                  value={form.intervalMs}
                  onChange={(event) => {
                    setIntervalError(null);
                    update({ intervalMs: event.target.value });
                  }}
                />
              </FormField>
              <div className="flex flex-wrap gap-4">
                <label className="flex items-center gap-2 text-sm text-ink">
                  <input
                    type="checkbox"
                    className={checkboxClass}
                    checked={form.autoplay}
                    onChange={(event) =>
                      update({ autoplay: event.target.checked })
                    }
                  />
                  Putar otomatis
                </label>
                <label className="flex items-center gap-2 text-sm text-ink">
                  <input
                    type="checkbox"
                    className={checkboxClass}
                    checked={form.showControls}
                    onChange={(event) =>
                      update({ showControls: event.target.checked })
                    }
                  />
                  Tampilkan kontrol slider
                </label>
                <label className="flex items-center gap-2 text-sm text-ink">
                  <input
                    type="checkbox"
                    className={checkboxClass}
                    checked={form.visible}
                    onChange={(event) =>
                      update({ visible: event.target.checked })
                    }
                  />
                  Tampilkan hero di website
                </label>
              </div>
              <FormActions
                onSave={handleSaveSettings}
                onCancel={() => setForm(baseline)}
                isSaving={isSavingSettings}
                isDirty={isDirty}
              />
            </form>
          </section>

          <section className="rounded-2xl border border-line bg-surface p-6">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 className="text-base font-semibold text-ink">Slide Hero</h2>
                <p className="mt-1 text-sm text-ink-secondary">
                  Gambar yang bergantian tampil di bagian hero.
                </p>
              </div>
              <button
                type="button"
                onClick={openCreate}
                disabled={editor !== null}
                className="rounded-lg bg-brand px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-brand-strong disabled:cursor-not-allowed disabled:opacity-40"
              >
                Tambah slide
              </button>
            </div>

            {editor && (
              <form
                className="mt-4 rounded-xl border border-brand-line bg-brand-wash p-4"
                onSubmit={(event) => {
                  event.preventDefault();
                  void handleSubmitSlide();
                }}
              >
                <h3 className="text-sm font-semibold text-ink">
                  {editor.id ? "Edit slide" : "Slide baru"}
                </h3>
                <div className="mt-3 space-y-4">
                  <FormField
                    label="Gambar"
                    htmlFor="hero-slide-image"
                    hint="Opsional. Slide tanpa gambar akan memakai placeholder."
                  >
                    <div
                      id="hero-slide-image"
                      role="group"
                      aria-labelledby="hero-slide-image-label"
                      aria-describedby="hero-slide-image-hint"
                    >
                      <ImageUploadField
                        value={editor.draft.image}
                        onChange={(image) => updateDraft({ image })}
                      />
                    </div>
                  </FormField>
                  <FormField
                    label="Teks Alternatif"
                    htmlFor="hero-slide-alt"
                    hint="Deskripsi singkat gambar untuk pembaca layar."
                  >
                    <input
                      id="hero-slide-alt"
                      className={inputClass}
                      value={editor.draft.alt}
                      onChange={(event) =>
                        updateDraft({ alt: event.target.value })
                      }
                    />
                  </FormField>
                  <label className="flex items-center gap-2 text-sm text-ink">
                    <input
                      type="checkbox"
                      className={checkboxClass}
                      checked={editor.draft.visible}
                      onChange={(event) =>
                        updateDraft({ visible: event.target.checked })
                      }
                    />
                    Tampilkan slide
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
                    disabled={isSavingSlide}
                    className="rounded-lg bg-brand px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-brand-strong disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    {isSavingSlide ? "Menyimpan..." : "Simpan slide"}
                  </button>
                </div>
              </form>
            )}

            <ul aria-label="Daftar slide" className="mt-4 divide-y divide-line">
              {slides.length === 0 && (
                <li className="py-6 text-center text-sm text-ink-secondary">
                  Belum ada slide hero.
                </li>
              )}
              {slides.map((slide, index) => {
                const imageUrl = slide.mediaId
                  ? mediaUrlById.get(slide.mediaId)
                  : undefined;
                return (
                  <li
                    key={slide.id}
                    className="flex flex-wrap items-center gap-3 py-3"
                  >
                    <ReorderButtons
                      index={index}
                      count={slides.length}
                      onMove={(toIndex) => void handleMove(index, toIndex)}
                    />
                    {imageUrl ? (
                      <img
                        src={imageUrl}
                        alt=""
                        className="h-10 w-16 rounded-lg border border-line object-cover"
                      />
                    ) : (
                      <span className="flex h-10 w-16 items-center justify-center rounded-lg border border-dashed border-line text-[10px] text-ink-muted">
                        Tanpa gambar
                      </span>
                    )}
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium text-ink">
                        {slide.alt || "Tanpa teks alternatif"}
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      {!slide.visible && (
                        <span className="rounded-full bg-surface-muted px-2 py-0.5 text-xs font-medium text-ink-secondary">
                          Tersembunyi
                        </span>
                      )}
                      <button
                        type="button"
                        onClick={() => openEdit(slide)}
                        disabled={editor !== null}
                        aria-label={`Edit slide ${index + 1}`}
                        className="rounded-lg border border-line px-3 py-1 text-xs font-medium text-ink-secondary transition-colors hover:bg-surface-muted disabled:cursor-not-allowed disabled:opacity-40"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => setPendingDelete(slide)}
                        aria-label={`Hapus slide ${index + 1}`}
                        className="rounded-lg border border-danger-line px-3 py-1 text-xs font-medium text-danger transition-colors hover:bg-danger-soft"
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
        title="Hapus slide"
        description="Slide ini akan dihapus permanen dari bagian hero."
        confirmLabel="Hapus"
        onConfirm={() => void handleConfirmDelete()}
        onCancel={() => setPendingDelete(null)}
      />
    </div>
  );
}
