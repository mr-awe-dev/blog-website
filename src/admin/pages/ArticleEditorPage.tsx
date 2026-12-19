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

interface MediaAsset {
  id: string;
  publicUrl: string;
}

interface ArticleForm {
  slug: string;
  title: string;
  excerpt: string;
  bodyMd: string;
  thumbnail: ImageValue | null;
  imageAlt: string;
  author: string;
  category: string;
  metaTitle: string;
  metaDescription: string;
  publishedAt: string;
  status: "draft" | "published";
  isTrending: boolean;
  visible: boolean;
}

interface FormErrors {
  slug?: string;
  title?: string;
}

const EMPTY_FORM: ArticleForm = {
  slug: "",
  title: "",
  excerpt: "",
  bodyMd: "",
  thumbnail: null,
  imageAlt: "",
  author: "",
  category: "",
  metaTitle: "",
  metaDescription: "",
  publishedAt: "",
  status: "draft",
  isTrending: false,
  visible: true,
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

function toDateTimeLocal(iso: string | null): string {
  if (!iso) return "";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  const pad = (value: number) => String(value).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(
    date.getDate(),
  )}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

function fromDateTimeLocal(value: string): string | null {
  if (!value) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date.toISOString();
}

function toForm(
  article: ArticleDto,
  mediaUrlById: Map<string, string>,
): ArticleForm {
  return {
    slug: article.slug,
    title: article.title,
    excerpt: article.excerpt,
    bodyMd: article.bodyMd,
    thumbnail: article.thumbnailMediaId
      ? {
          mediaId: article.thumbnailMediaId,
          url: mediaUrlById.get(article.thumbnailMediaId) ?? "",
        }
      : null,
    imageAlt: article.imageAlt,
    author: article.author,
    category: article.category,
    metaTitle: article.metaTitle,
    metaDescription: article.metaDescription,
    publishedAt: toDateTimeLocal(article.publishedAt),
    status: article.status,
    isTrending: article.isTrending,
    visible: article.visible,
  };
}

function toPayload(form: ArticleForm) {
  return {
    slug: form.slug,
    title: form.title,
    excerpt: form.excerpt,
    bodyMd: form.bodyMd,
    thumbnailMediaId: form.thumbnail?.mediaId ?? null,
    imageAlt: form.imageAlt,
    author: form.author,
    category: form.category,
    metaTitle: form.metaTitle,
    metaDescription: form.metaDescription,
    publishedAt: fromDateTimeLocal(form.publishedAt),
    status: form.status,
    isTrending: form.isTrending,
    visible: form.visible,
  };
}

export default function ArticleEditorPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const toast = useToast();
  const isNew = !id;

  const [form, setForm] = useState<ArticleForm>(EMPTY_FORM);
  const [baseline, setBaseline] = useState<ArticleForm>(EMPTY_FORM);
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
      adminFetch<ArticleDto>(`/api/admin/articles/${id}`),
      adminFetch<MediaAsset[]>("/api/admin/media"),
    ])
      .then(([article, media]) => {
        if (!active) return;
        const mediaUrlById = new Map(
          media.map((item) => [item.id, item.publicUrl]),
        );
        const next = toForm(article, mediaUrlById);
        setForm(next);
        setBaseline(next);
        setSlugEdited(true);
        setErrors({});
      })
      .catch(() => {
        if (active) {
          setLoadError(
            "Gagal memuat artikel. Periksa koneksi Anda lalu coba lagi.",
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

  function update(patch: Partial<ArticleForm>) {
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

    const nextErrors: FormErrors = {
      title: form.title.trim() ? undefined : "Judul wajib diisi.",
      slug: validateSlug(form.slug) ?? undefined,
    };
    if (nextErrors.title || nextErrors.slug) {
      setErrors(nextErrors);
      return;
    }

    setErrors({});
    setIsSaving(true);
    try {
      await adminFetch<ArticleDto>(
        id ? `/api/admin/articles/${id}` : "/api/admin/articles",
        {
          method: id ? "PUT" : "POST",
          headers: jsonHeaders,
          body: JSON.stringify(toPayload(form)),
        },
      );
      setBaseline(form);
      toast.success(
        id ? "Artikel berhasil diperbarui." : "Artikel berhasil dibuat.",
      );
      navigate("/admin/articles");
    } catch (error) {
      if (error instanceof ApiRequestError && error.code === "slug_taken") {
        setErrors({ slug: "Slug sudah digunakan. Gunakan slug lain." });
      } else {
        toast.error(
          error instanceof Error && error.message
            ? `Gagal menyimpan artikel. ${error.message}`
            : "Gagal menyimpan artikel. Coba lagi.",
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
        title={isNew ? "Artikel Baru" : "Edit Artikel"}
        description="Tulis dan atur konten artikel blog."
        actions={
          <button
            type="button"
            onClick={() => navigate("/admin/articles")}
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
          Memuat artikel...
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
                htmlFor="article-title"
                error={errors.title}
              >
                <input
                  id="article-title"
                  className={inputClass}
                  value={form.title}
                  onChange={(event) => handleTitleChange(event.target.value)}
                />
              </FormField>
              <FormField
                label="Slug"
                htmlFor="article-slug"
                error={errors.slug}
                hint="Dibuat otomatis dari judul. Hanya huruf kecil, angka, dan tanda hubung."
              >
                <input
                  id="article-slug"
                  className={inputClass}
                  value={form.slug}
                  onChange={(event) => handleSlugChange(event.target.value)}
                />
              </FormField>
              <FormField
                label="Ringkasan"
                htmlFor="article-excerpt"
                hint="Ringkasan singkat yang tampil di daftar blog."
              >
                <textarea
                  id="article-excerpt"
                  rows={3}
                  className={inputClass}
                  value={form.excerpt}
                  onChange={(event) => update({ excerpt: event.target.value })}
                />
              </FormField>
              <FormField label="Isi Artikel" htmlFor="article-body">
                <MarkdownEditor
                  id="article-body"
                  value={form.bodyMd}
                  onChange={(bodyMd) => update({ bodyMd })}
                  placeholder="Tulis konten dalam format Markdown..."
                />
              </FormField>
              <FormField
                label="Gambar Sampul"
                htmlFor="article-thumbnail"
                hint="PNG, JPEG, WebP, AVIF, atau GIF. Maksimal 5 MB."
              >
                <div
                  id="article-thumbnail"
                  role="group"
                  aria-labelledby="article-thumbnail-label"
                  aria-describedby="article-thumbnail-hint"
                >
                  <ImageUploadField
                    value={form.thumbnail}
                    onChange={(thumbnail) => update({ thumbnail })}
                  />
                </div>
              </FormField>
              <div className="grid gap-4 sm:grid-cols-2">
                <FormField label="Alt Gambar" htmlFor="article-image-alt">
                  <input
                    id="article-image-alt"
                    className={inputClass}
                    value={form.imageAlt}
                    onChange={(event) =>
                      update({ imageAlt: event.target.value })
                    }
                  />
                </FormField>
                <FormField label="Penulis" htmlFor="article-author">
                  <input
                    id="article-author"
                    className={inputClass}
                    value={form.author}
                    onChange={(event) => update({ author: event.target.value })}
                  />
                </FormField>
                <FormField label="Kategori" htmlFor="article-category">
                  <input
                    id="article-category"
                    className={inputClass}
                    value={form.category}
                    onChange={(event) =>
                      update({ category: event.target.value })
                    }
                  />
                </FormField>
              </div>
            </div>
          </section>

          <section className="rounded-2xl border border-slate-200 bg-white p-6">
            <h2 className="text-base font-semibold text-slate-900">
              Publikasi
            </h2>
            <div className="mt-4 space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <FormField label="Status" htmlFor="article-status">
                  <select
                    id="article-status"
                    className={inputClass}
                    value={form.status}
                    onChange={(event) =>
                      update({
                        status: event.target.value as ArticleForm["status"],
                      })
                    }
                  >
                    <option value="draft">Draft</option>
                    <option value="published">Terbit</option>
                  </select>
                </FormField>
                <FormField
                  label="Tanggal Terbit"
                  htmlFor="article-published-at"
                  hint="Kosongkan untuk mengisi otomatis saat diterbitkan."
                >
                  <input
                    id="article-published-at"
                    type="datetime-local"
                    className={inputClass}
                    value={form.publishedAt}
                    onChange={(event) =>
                      update({ publishedAt: event.target.value })
                    }
                  />
                </FormField>
              </div>
              <div className="flex flex-wrap gap-4">
                <label className="flex items-center gap-2 text-sm text-slate-700">
                  <input
                    type="checkbox"
                    className={checkboxClass}
                    checked={form.isTrending}
                    onChange={(event) =>
                      update({ isTrending: event.target.checked })
                    }
                  />
                  Tandai sebagai trending
                </label>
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
          </section>

          <section className="rounded-2xl border border-slate-200 bg-white p-6">
            <h2 className="text-base font-semibold text-slate-900">SEO</h2>
            <div className="mt-4 space-y-4">
              <FormField label="Judul SEO" htmlFor="article-meta-title">
                <input
                  id="article-meta-title"
                  className={inputClass}
                  value={form.metaTitle}
                  onChange={(event) =>
                    update({ metaTitle: event.target.value })
                  }
                />
              </FormField>
              <FormField
                label="Deskripsi SEO"
                htmlFor="article-meta-description"
              >
                <textarea
                  id="article-meta-description"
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
