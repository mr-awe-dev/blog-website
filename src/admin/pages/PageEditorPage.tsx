import { useCallback, useEffect, useState } from "react";
import { useBeforeUnload, useNavigate, useParams } from "react-router-dom";
import { adminFetch, ApiRequestError } from "../../lib/api";
import FormActions from "../components/FormActions";
import FormField from "../components/FormField";
import ImageUploadField, {
  type ImageValue,
} from "../components/ImageUploadField";
import MarkdownEditor from "../components/MarkdownEditor";
import PageHeader from "../components/PageHeader";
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

interface MediaAsset {
  id: string;
  publicUrl: string;
}

interface PageForm {
  slug: string;
  title: string;
  bodyMd: string;
  metaTitle: string;
  metaDescription: string;
  og: ImageValue | null;
  status: "draft" | "published";
  visible: boolean;
  sortOrder: string;
}

interface FormErrors {
  slug?: string;
  title?: string;
  sortOrder?: string;
}

const EMPTY_FORM: PageForm = {
  slug: "",
  title: "",
  bodyMd: "",
  metaTitle: "",
  metaDescription: "",
  og: null,
  status: "draft",
  visible: true,
  sortOrder: "0",
};

const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

const inputClass =
  "w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 outline-none transition-colors focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20";

const checkboxClass =
  "h-4 w-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500";

const jsonHeaders = { "Content-Type": "application/json" };

function slugify(value: string): string {
  return value
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function validateSlug(slug: string): string | null {
  if (!slug.trim()) return "Slug wajib diisi.";
  if (slug.length > 80) return "Slug maksimal 80 karakter.";
  if (!SLUG_PATTERN.test(slug)) {
    return "Slug hanya boleh berisi huruf kecil, angka, dan tanda hubung (-).";
  }
  return null;
}

function toForm(page: PageDto, mediaUrlById: Map<string, string>): PageForm {
  return {
    slug: page.slug,
    title: page.title,
    bodyMd: page.bodyMd,
    metaTitle: page.metaTitle,
    metaDescription: page.metaDescription,
    og: page.ogMediaId
      ? {
          mediaId: page.ogMediaId,
          url: mediaUrlById.get(page.ogMediaId) ?? "",
        }
      : null,
    status: page.status,
    visible: page.visible,
    sortOrder: String(page.sortOrder),
  };
}

function toPayload(form: PageForm) {
  return {
    slug: form.slug,
    title: form.title,
    bodyMd: form.bodyMd,
    metaTitle: form.metaTitle,
    metaDescription: form.metaDescription,
    ogMediaId: form.og?.mediaId ?? null,
    status: form.status,
    visible: form.visible,
    sortOrder: Number(form.sortOrder),
  };
}

export default function PageEditorPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const toast = useToast();
  const isNew = !id;

  const [form, setForm] = useState<PageForm>(EMPTY_FORM);
  const [baseline, setBaseline] = useState<PageForm>(EMPTY_FORM);
  const [slugEdited, setSlugEdited] = useState(false);
  const [errors, setErrors] = useState<FormErrors>({});
  const [isLoading, setIsLoading] = useState(!isNew);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [attempt, setAttempt] = useState(0);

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
    if (!id) {
      setForm(EMPTY_FORM);
      setBaseline(EMPTY_FORM);
      setSlugEdited(false);
      setErrors({});
      setIsLoading(false);
      setLoadError(null);
      return;
    }

    let active = true;
    setIsLoading(true);
    setLoadError(null);

    Promise.all([
      adminFetch<PageDto>(`/api/admin/pages/${id}`),
      adminFetch<MediaAsset[]>("/api/admin/media"),
    ])
      .then(([page, media]) => {
        if (!active) return;
        const mediaUrlById = new Map(
          media.map((item) => [item.id, item.publicUrl]),
        );
        const next = toForm(page, mediaUrlById);
        setForm(next);
        setBaseline(next);
        setSlugEdited(true);
        setErrors({});
      })
      .catch(() => {
        if (active) {
          setLoadError(
            "Gagal memuat halaman. Periksa koneksi Anda lalu coba lagi.",
          );
        }
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });

    return () => {
      active = false;
    };
  }, [id, attempt]);

  function update(patch: Partial<PageForm>) {
    setForm((current) => ({ ...current, ...patch }));
  }

  function handleTitleChange(title: string) {
    setForm((current) => ({
      ...current,
      title,
      slug: slugEdited ? current.slug : slugify(title),
    }));
    setErrors((current) => ({ ...current, title: undefined }));
  }

  function handleSlugChange(slug: string) {
    setSlugEdited(true);
    update({ slug });
    setErrors((current) => ({ ...current, slug: undefined }));
  }

  async function handleSave() {
    if (isSaving) return;

    const sortOrderValue = Number(form.sortOrder);
    const nextErrors: FormErrors = {
      title: form.title.trim() ? undefined : "Judul wajib diisi.",
      slug: validateSlug(form.slug) ?? undefined,
      sortOrder:
        form.sortOrder.trim() && Number.isInteger(sortOrderValue)
          ? undefined
          : "Urutan harus berupa bilangan bulat.",
    };
    if (nextErrors.title || nextErrors.slug || nextErrors.sortOrder) {
      setErrors(nextErrors);
      return;
    }

    setErrors({});
    setIsSaving(true);
    try {
      await adminFetch<PageDto>(
        id ? `/api/admin/pages/${id}` : "/api/admin/pages",
        {
          method: id ? "PUT" : "POST",
          headers: jsonHeaders,
          body: JSON.stringify(toPayload(form)),
        },
      );
      setBaseline(form);
      toast.success(
        id ? "Halaman berhasil diperbarui." : "Halaman berhasil dibuat.",
      );
      navigate("/admin/pages");
    } catch (error) {
      if (error instanceof ApiRequestError && error.code === "slug_taken") {
        setErrors({ slug: "Slug sudah digunakan. Gunakan slug lain." });
      } else {
        toast.error(
          error instanceof Error && error.message
            ? `Gagal menyimpan halaman. ${error.message}`
            : "Gagal menyimpan halaman. Coba lagi.",
        );
      }
    } finally {
      setIsSaving(false);
    }
  }

  function handleCancel() {
    setForm(baseline);
    setErrors({});
  }

  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader
        title={isNew ? "Halaman Baru" : "Edit Halaman"}
        description="Kelola konten halaman statis website."
        actions={
          <button
            type="button"
            onClick={() => navigate("/admin/pages")}
            className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-600 transition-colors hover:bg-slate-100"
          >
            Kembali
          </button>
        }
      />

      {isLoading && (
        <div
          role="status"
          className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-white p-6 text-sm text-slate-500"
        >
          <span className="h-4 w-4 animate-spin rounded-full border-2 border-emerald-500 border-t-transparent" />
          Memuat halaman...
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
        <form
          noValidate
          className="space-y-6"
          onSubmit={(event) => {
            event.preventDefault();
            void handleSave();
          }}
        >
          <section className="rounded-2xl border border-slate-200 bg-white p-6">
            <h2 className="text-base font-semibold text-slate-900">Konten</h2>
            <div className="mt-4 space-y-4">
              <FormField
                label="Judul"
                htmlFor="page-title"
                error={errors.title}
              >
                <input
                  id="page-title"
                  className={inputClass}
                  value={form.title}
                  onChange={(event) => handleTitleChange(event.target.value)}
                />
              </FormField>
              <FormField
                label="Slug"
                htmlFor="page-slug"
                error={errors.slug}
                hint="Dibuat otomatis dari judul. Hanya huruf kecil, angka, dan tanda hubung."
              >
                <input
                  id="page-slug"
                  className={inputClass}
                  value={form.slug}
                  onChange={(event) => handleSlugChange(event.target.value)}
                />
              </FormField>
              <FormField label="Isi Halaman" htmlFor="page-body">
                <MarkdownEditor
                  id="page-body"
                  value={form.bodyMd}
                  onChange={(bodyMd) => update({ bodyMd })}
                  placeholder="Tulis konten halaman dalam format Markdown..."
                />
              </FormField>
              <FormField
                label="Gambar OG"
                htmlFor="page-og"
                hint="Gambar pratinjau saat halaman dibagikan di media sosial. PNG, JPEG, WebP, AVIF, atau GIF, maksimal 5 MB."
              >
                <div
                  id="page-og"
                  role="group"
                  aria-labelledby="page-og-label"
                  aria-describedby="page-og-hint"
                >
                  <ImageUploadField
                    value={form.og}
                    onChange={(og) => update({ og })}
                  />
                </div>
              </FormField>
            </div>
          </section>

          <section className="rounded-2xl border border-slate-200 bg-white p-6">
            <h2 className="text-base font-semibold text-slate-900">
              Publikasi
            </h2>
            <div className="mt-4 space-y-4">
              <div className="grid gap-4 sm:grid-cols-3">
                <FormField label="Status" htmlFor="page-status">
                  <select
                    id="page-status"
                    className={inputClass}
                    value={form.status}
                    onChange={(event) =>
                      update({
                        status: event.target.value as PageForm["status"],
                      })
                    }
                  >
                    <option value="draft">Draft</option>
                    <option value="published">Terbit</option>
                  </select>
                </FormField>
                <FormField
                  label="Urutan"
                  htmlFor="page-sort-order"
                  error={errors.sortOrder}
                  hint="Angka kecil tampil lebih dulu."
                >
                  <input
                    id="page-sort-order"
                    type="number"
                    step="1"
                    className={inputClass}
                    value={form.sortOrder}
                    onChange={(event) =>
                      update({ sortOrder: event.target.value })
                    }
                  />
                </FormField>
                <div className="flex items-end pb-2">
                  <label className="flex items-center gap-2 text-sm text-slate-700">
                    <input
                      type="checkbox"
                      className={checkboxClass}
                      checked={form.visible}
                      onChange={(event) =>
                        update({ visible: event.target.checked })
                      }
                    />
                    Tampilkan di situs
                  </label>
                </div>
              </div>
            </div>
          </section>

          <section className="rounded-2xl border border-slate-200 bg-white p-6">
            <h2 className="text-base font-semibold text-slate-900">SEO</h2>
            <div className="mt-4 space-y-4">
              <FormField label="Judul SEO" htmlFor="page-meta-title">
                <input
                  id="page-meta-title"
                  className={inputClass}
                  value={form.metaTitle}
                  onChange={(event) =>
                    update({ metaTitle: event.target.value })
                  }
                />
              </FormField>
              <FormField label="Deskripsi SEO" htmlFor="page-meta-description">
                <textarea
                  id="page-meta-description"
                  rows={3}
                  className={inputClass}
                  value={form.metaDescription}
                  onChange={(event) =>
                    update({ metaDescription: event.target.value })
                  }
                />
              </FormField>
            </div>
          </section>

          <FormActions
            onSave={handleSave}
            onCancel={handleCancel}
            isSaving={isSaving}
            isDirty={isDirty}
          />
        </form>
      )}
    </div>
  );
}
