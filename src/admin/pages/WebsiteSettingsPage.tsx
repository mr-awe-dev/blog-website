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

interface TrendingSettingsDto {
  heading: string;
  description: string;
  displayLimit: number;
  visible: boolean;
}

interface TrendingForm {
  heading: string;
  description: string;
  displayLimit: string;
  visible: boolean;
}

interface SiteSettingsForm {
  siteName: string;
  brandName: string;
  description: string;
  contactEmail: string;
  contactInfo: string;
  defaultSeoTitle: string;
  defaultSeoDescription: string;
  logo: ImageValue | null;
  favicon: ImageValue | null;
  og: ImageValue | null;
}

const EMPTY_FORM: SiteSettingsForm = {
  siteName: "",
  brandName: "",
  description: "",
  contactEmail: "",
  contactInfo: "",
  defaultSeoTitle: "",
  defaultSeoDescription: "",
  logo: null,
  favicon: null,
  og: null,
};

const EMPTY_TRENDING: TrendingForm = {
  heading: "",
  description: "",
  displayLimit: "6",
  visible: true,
};

const inputClass =
  "w-full rounded-lg border border-line bg-surface px-3 py-2 text-sm text-ink outline-none transition-colors focus:border-brand focus:ring-2 focus:ring-brand-soft";

function toForm(
  settings: SiteSettingsDto | null,
  mediaUrlById: Map<string, string>,
): SiteSettingsForm {
  if (!settings) return EMPTY_FORM;
  const mediaValue = (mediaId: string | null): ImageValue | null =>
    mediaId ? { mediaId, url: mediaUrlById.get(mediaId) ?? "" } : null;
  return {
    siteName: settings.siteName,
    brandName: settings.brandName,
    description: settings.description,
    contactEmail: settings.contactEmail,
    contactInfo: settings.contactInfo,
    defaultSeoTitle: settings.defaultSeoTitle,
    defaultSeoDescription: settings.defaultSeoDescription,
    logo: mediaValue(settings.logoMediaId),
    favicon: mediaValue(settings.faviconMediaId),
    og: mediaValue(settings.ogMediaId),
  };
}

function toPayload(form: SiteSettingsForm): SiteSettingsDto {
  return {
    siteName: form.siteName,
    brandName: form.brandName,
    description: form.description,
    contactEmail: form.contactEmail,
    contactInfo: form.contactInfo,
    defaultSeoTitle: form.defaultSeoTitle,
    defaultSeoDescription: form.defaultSeoDescription,
    logoMediaId: form.logo?.mediaId ?? null,
    faviconMediaId: form.favicon?.mediaId ?? null,
    ogMediaId: form.og?.mediaId ?? null,
  };
}

function toTrendingForm(settings: TrendingSettingsDto | null): TrendingForm {
  if (!settings) return EMPTY_TRENDING;
  return {
    heading: settings.heading,
    description: settings.description,
    displayLimit: String(settings.displayLimit),
    visible: settings.visible,
  };
}

function toTrendingPayload(
  form: TrendingForm,
  displayLimit: number,
): TrendingSettingsDto {
  return {
    heading: form.heading,
    description: form.description,
    displayLimit,
    visible: form.visible,
  };
}

function NavigationBlocker({ when }: { when: boolean }) {
  const blocker = useBlocker(when);

  return (
    <ConfirmDialog
      open={blocker.state === "blocked"}
      title="Perubahan belum disimpan"
      description="Anda memiliki perubahan pada pengaturan website yang belum disimpan. Yakin ingin meninggalkan halaman ini?"
      confirmLabel="Tinggalkan halaman"
      onConfirm={() => blocker.proceed?.()}
      onCancel={() => blocker.reset?.()}
    />
  );
}

export default function WebsiteSettingsPage() {
  const toast = useToast();
  const [form, setForm] = useState<SiteSettingsForm>(EMPTY_FORM);
  const [baseline, setBaseline] = useState<SiteSettingsForm>(EMPTY_FORM);
  const [trendingForm, setTrendingForm] =
    useState<TrendingForm>(EMPTY_TRENDING);
  const [trendingBaseline, setTrendingBaseline] =
    useState<TrendingForm>(EMPTY_TRENDING);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [isSavingTrending, setIsSavingTrending] = useState(false);
  const [trendingLimitError, setTrendingLimitError] = useState<string | null>(
    null,
  );
  const [attempt, setAttempt] = useState(0);

  const isSiteDirty =
    !isLoading && JSON.stringify(form) !== JSON.stringify(baseline);
  const isTrendingDirty =
    !isLoading &&
    JSON.stringify(trendingForm) !== JSON.stringify(trendingBaseline);
  const isDirty = isSiteDirty || isTrendingDirty;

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
      adminFetch<TrendingSettingsDto | null>("/api/admin/settings/trending"),
    ])
      .then(([settings, media, trending]) => {
        if (!active) return;
        const mediaUrlById = new Map(
          media.map((item) => [item.id, item.publicUrl]),
        );
        const next = toForm(settings, mediaUrlById);
        setForm(next);
        setBaseline(next);
        const nextTrending = toTrendingForm(trending);
        setTrendingForm(nextTrending);
        setTrendingBaseline(nextTrending);
      })
      .catch(() => {
        if (active) {
          setLoadError(
            "Gagal memuat pengaturan website. Periksa koneksi Anda lalu coba lagi.",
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

  function update(patch: Partial<SiteSettingsForm>) {
    setForm((current) => ({ ...current, ...patch }));
  }

  function updateTrending(patch: Partial<TrendingForm>) {
    setTrendingForm((current) => ({ ...current, ...patch }));
  }

  async function handleSave() {
    if (isSaving || !isDirty) return;
    setIsSaving(true);
    try {
      await adminFetch<SiteSettingsDto>("/api/admin/settings/site", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(toPayload(form)),
      });
      setBaseline(form);
      toast.success("Pengaturan website berhasil disimpan.");
    } catch {
      toast.error("Gagal menyimpan pengaturan website. Coba lagi.");
    } finally {
      setIsSaving(false);
    }
  }

  function handleCancel() {
    setForm(baseline);
  }

  async function handleSaveTrending() {
    if (isSavingTrending || !isTrendingDirty) return;
    const displayLimit = Number.parseInt(trendingForm.displayLimit, 10);
    if (!Number.isFinite(displayLimit) || displayLimit <= 0) {
      setTrendingLimitError("Batas tampil harus berupa angka positif.");
      return;
    }
    setTrendingLimitError(null);
    setIsSavingTrending(true);
    try {
      await adminFetch<TrendingSettingsDto>("/api/admin/settings/trending", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(toTrendingPayload(trendingForm, displayLimit)),
      });
      setTrendingBaseline(trendingForm);
      toast.success("Pengaturan trending berhasil disimpan.");
    } catch {
      toast.error("Gagal menyimpan pengaturan trending. Coba lagi.");
    } finally {
      setIsSavingTrending(false);
    }
  }

  function handleCancelTrending() {
    setTrendingForm(trendingBaseline);
  }

  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader
        title="Website"
        description="Identitas website, informasi kontak, dan SEO default."
      />

      <NavigationBlocker when={isDirty} />

      {isLoading && (
        <div
          role="status"
          className="flex items-center gap-3 rounded-2xl border border-line bg-surface p-6 text-sm text-ink-secondary"
        >
          <span className="h-4 w-4 animate-spin rounded-full border-2 border-brand border-t-transparent" />
          Memuat pengaturan...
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
              void handleSave();
            }}
          >
            <section className="rounded-2xl border border-line bg-surface p-6">
              <h2 className="text-base font-semibold text-ink">Identitas</h2>
              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                <FormField label="Nama Situs" htmlFor="site-name">
                  <input
                    id="site-name"
                    className={inputClass}
                    value={form.siteName}
                    onChange={(event) =>
                      update({ siteName: event.target.value })
                    }
                  />
                </FormField>
                <FormField label="Nama Brand" htmlFor="site-brand">
                  <input
                    id="site-brand"
                    className={inputClass}
                    value={form.brandName}
                    onChange={(event) =>
                      update({ brandName: event.target.value })
                    }
                  />
                </FormField>
              </div>
              <div className="mt-4">
                <FormField
                  label="Deskripsi"
                  htmlFor="site-description"
                  hint="Ringkasan singkat website yang tampil di hasil pencarian."
                >
                  <textarea
                    id="site-description"
                    rows={3}
                    className={inputClass}
                    value={form.description}
                    onChange={(event) =>
                      update({ description: event.target.value })
                    }
                  />
                </FormField>
              </div>
              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                <FormField
                  label="Logo"
                  htmlFor="site-logo"
                  hint="PNG, JPEG, WebP, AVIF, atau GIF. Maksimal 5 MB."
                >
                  <div
                    id="site-logo"
                    role="group"
                    aria-labelledby="site-logo-label"
                    aria-describedby="site-logo-hint"
                  >
                    <ImageUploadField
                      value={form.logo}
                      onChange={(logo) => update({ logo })}
                    />
                  </div>
                </FormField>
                <FormField
                  label="Favicon"
                  htmlFor="site-favicon"
                  hint="Ikon kecil di tab browser. Disarankan gambar persegi."
                >
                  <div
                    id="site-favicon"
                    role="group"
                    aria-labelledby="site-favicon-label"
                    aria-describedby="site-favicon-hint"
                  >
                    <ImageUploadField
                      value={form.favicon}
                      onChange={(favicon) => update({ favicon })}
                    />
                  </div>
                </FormField>
              </div>
            </section>

            <section className="rounded-2xl border border-line bg-surface p-6">
              <h2 className="text-base font-semibold text-ink">Kontak</h2>
              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                <FormField label="Email Kontak" htmlFor="site-contact-email">
                  <input
                    id="site-contact-email"
                    type="email"
                    className={inputClass}
                    value={form.contactEmail}
                    onChange={(event) =>
                      update({ contactEmail: event.target.value })
                    }
                  />
                </FormField>
                <FormField
                  label="Info Kontak"
                  htmlFor="site-contact-info"
                  hint="Alamat atau nomor telepon yang tampil di footer."
                >
                  <input
                    id="site-contact-info"
                    className={inputClass}
                    value={form.contactInfo}
                    onChange={(event) =>
                      update({ contactInfo: event.target.value })
                    }
                  />
                </FormField>
              </div>
            </section>

            <section className="rounded-2xl border border-line bg-surface p-6">
              <h2 className="text-base font-semibold text-ink">SEO Default</h2>
              <div className="mt-4 space-y-4">
                <FormField label="Judul SEO Default" htmlFor="site-seo-title">
                  <input
                    id="site-seo-title"
                    className={inputClass}
                    value={form.defaultSeoTitle}
                    onChange={(event) =>
                      update({ defaultSeoTitle: event.target.value })
                    }
                  />
                </FormField>
                <FormField
                  label="Deskripsi SEO Default"
                  htmlFor="site-seo-description"
                >
                  <textarea
                    id="site-seo-description"
                    rows={3}
                    className={inputClass}
                    value={form.defaultSeoDescription}
                    onChange={(event) =>
                      update({ defaultSeoDescription: event.target.value })
                    }
                  />
                </FormField>
                <FormField
                  label="Gambar OG"
                  htmlFor="site-og"
                  hint="Gambar pratinjau saat tautan dibagikan di media sosial."
                >
                  <div
                    id="site-og"
                    role="group"
                    aria-labelledby="site-og-label"
                    aria-describedby="site-og-hint"
                  >
                    <ImageUploadField
                      value={form.og}
                      onChange={(og) => update({ og })}
                    />
                  </div>
                </FormField>
              </div>
            </section>

            <FormActions
              onSave={handleSave}
              onCancel={handleCancel}
              isSaving={isSaving}
              isDirty={isSiteDirty}
            />
          </form>

          <section className="rounded-2xl border border-line bg-surface p-6">
            <h2 className="text-base font-semibold text-ink">
              Bagian Trending
            </h2>
            <p className="mt-1 text-sm text-ink-secondary">
              Judul, deskripsi, dan jumlah artikel yang tampil di bagian
              trending halaman utama.
            </p>
            <div className="mt-4 space-y-4">
              <FormField
                label="Judul Bagian Trending"
                htmlFor="trending-heading"
              >
                <input
                  id="trending-heading"
                  className={inputClass}
                  value={trendingForm.heading}
                  onChange={(event) =>
                    updateTrending({ heading: event.target.value })
                  }
                />
              </FormField>
              <FormField
                label="Deskripsi Bagian Trending"
                htmlFor="trending-description"
              >
                <textarea
                  id="trending-description"
                  rows={3}
                  className={inputClass}
                  value={trendingForm.description}
                  onChange={(event) =>
                    updateTrending({ description: event.target.value })
                  }
                />
              </FormField>
              <FormField
                label="Batas Tampil"
                htmlFor="trending-display-limit"
                hint="Jumlah maksimum artikel trending yang ditampilkan."
                error={trendingLimitError}
              >
                <input
                  id="trending-display-limit"
                  type="number"
                  min={1}
                  className={inputClass}
                  value={trendingForm.displayLimit}
                  onChange={(event) => {
                    setTrendingLimitError(null);
                    updateTrending({ displayLimit: event.target.value });
                  }}
                />
              </FormField>
              <label className="flex items-center gap-2 text-sm text-ink">
                <input
                  type="checkbox"
                  className="h-4 w-4 rounded border-line text-brand-ink focus:ring-brand"
                  checked={trendingForm.visible}
                  onChange={(event) =>
                    updateTrending({ visible: event.target.checked })
                  }
                />
                Tampilkan bagian trending di website
              </label>
              <div className="flex flex-wrap items-center justify-end gap-3 border-t border-line pt-4">
                <button
                  type="button"
                  onClick={handleCancelTrending}
                  disabled={!isTrendingDirty || isSavingTrending}
                  className="rounded-lg border border-line px-4 py-2 text-sm font-medium text-ink-secondary transition-colors hover:bg-surface-muted disabled:cursor-not-allowed disabled:opacity-40"
                >
                  Batal
                </button>
                <button
                  type="button"
                  onClick={() => void handleSaveTrending()}
                  disabled={!isTrendingDirty || isSavingTrending}
                  className="rounded-lg bg-brand px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-brand-strong disabled:cursor-not-allowed disabled:opacity-40"
                >
                  {isSavingTrending ? "Menyimpan..." : "Simpan Bagian Trending"}
                </button>
              </div>
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
