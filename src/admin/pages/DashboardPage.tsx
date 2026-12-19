import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { adminFetch } from "../../lib/api";
import PageHeader from "../components/PageHeader";

interface AdminStats {
  articlesTotal: number;
  articlesPublished: number;
  articlesDraft: number;
  faqsTotal: number;
  heroSlidesActive: number;
  pagesTotal: number;
  subscribersTotal: number;
}

interface StatCard {
  label: string;
  value: number;
  detail?: string;
}

interface QuickLink {
  to: string;
  label: string;
  description: string;
}

const QUICK_LINKS: QuickLink[] = [
  {
    to: "/admin/articles",
    label: "Kelola Artikel",
    description: "Tulis, edit, dan atur status artikel blog.",
  },
  {
    to: "/admin/pages",
    label: "Kelola Halaman",
    description: "Halaman statis seperti tentang dan kontak.",
  },
  {
    to: "/admin/faq",
    label: "Kelola FAQ",
    description: "Pertanyaan yang sering diajukan pengunjung.",
  },
  {
    to: "/admin/media",
    label: "Galeri Media",
    description: "Unggah dan kelola gambar website.",
  },
  {
    to: "/admin/website",
    label: "Pengaturan Website",
    description: "Identitas situs, kontak, dan SEO default.",
  },
  {
    to: "/admin/settings",
    label: "SEO & Sosial",
    description: "Optimasi mesin pencari dan tautan sosial.",
  },
];

function buildCards(stats: AdminStats): StatCard[] {
  return [
    {
      label: "Artikel",
      value: stats.articlesTotal,
      detail: `${stats.articlesPublished} terbit · ${stats.articlesDraft} draft`,
    },
    { label: "Halaman", value: stats.pagesTotal },
    { label: "FAQ", value: stats.faqsTotal },
    { label: "Slide Hero Aktif", value: stats.heroSlidesActive },
    { label: "Subscriber", value: stats.subscribersTotal },
  ];
}

export default function DashboardPage() {
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [hasError, setHasError] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let active = true;
    setIsLoading(true);
    setHasError(false);

    adminFetch<AdminStats>("/api/admin/stats")
      .then((data) => {
        if (active) setStats(data);
      })
      .catch(() => {
        if (active) {
          setStats(null);
          setHasError(true);
        }
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });

    return () => {
      active = false;
    };
  }, [attempt]);

  const cards = stats ? buildCards(stats) : [];
  const isEmpty =
    stats !== null &&
    stats.articlesTotal +
      stats.pagesTotal +
      stats.faqsTotal +
      stats.heroSlidesActive +
      stats.subscribersTotal ===
      0;

  return (
    <div>
      <PageHeader
        title="Dashboard"
        description="Ringkasan konten dan aktivitas website Anda."
      />

      {isLoading && (
        <div
          role="status"
          className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-white p-6 text-sm text-slate-500"
        >
          <span className="h-4 w-4 animate-spin rounded-full border-2 border-emerald-500 border-t-transparent" />
          Memuat ringkasan...
        </div>
      )}

      {!isLoading && hasError && (
        <div
          role="alert"
          className="rounded-2xl border border-red-200 bg-red-50 p-6"
        >
          <p className="text-sm text-red-700">
            Gagal memuat ringkasan dashboard. Periksa koneksi Anda lalu coba
            lagi.
          </p>
          <button
            type="button"
            onClick={() => setAttempt((current) => current + 1)}
            className="mt-4 rounded-lg bg-emerald-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-emerald-700"
          >
            Coba lagi
          </button>
        </div>
      )}

      {!isLoading && !hasError && stats && (
        <section aria-label="Ringkasan konten">
          {isEmpty && (
            <p className="mb-4 rounded-2xl border border-emerald-200 bg-emerald-50 px-5 py-4 text-sm text-emerald-800">
              Belum ada konten. Mulai dengan menulis artikel pertama Anda.
            </p>
          )}
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {cards.map((card) => (
              <div
                key={card.label}
                className="rounded-2xl border border-slate-200 bg-white p-5"
              >
                <p className="text-sm font-medium text-slate-500">
                  {card.label}
                </p>
                <p className="mt-2 text-3xl font-semibold text-slate-900">
                  {card.value}
                </p>
                {card.detail && (
                  <p className="mt-1 text-xs text-slate-500">{card.detail}</p>
                )}
              </div>
            ))}
          </div>
        </section>
      )}

      <section aria-labelledby="dashboard-links-heading" className="mt-8">
        <h2
          id="dashboard-links-heading"
          className="mb-4 text-lg font-semibold text-slate-900"
        >
          Pintasan
        </h2>
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {QUICK_LINKS.map((link) => (
            <Link
              key={link.to}
              to={link.to}
              className="group rounded-2xl border border-slate-200 bg-white p-5 transition-colors hover:border-emerald-300 hover:bg-emerald-50/40"
            >
              <span className="text-sm font-semibold text-slate-900 group-hover:text-emerald-700">
                {link.label}
              </span>
              <span className="mt-1 block text-xs text-slate-500">
                {link.description}
              </span>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
