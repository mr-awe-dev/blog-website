import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  ChartNoAxesColumn,
  ChevronRight,
  CircleQuestionMark,
  FileText,
  GalleryHorizontal,
  Globe,
  Image,
  LayoutGrid,
  MessageCircleQuestionMark,
  SquarePen,
  UserRound,
  Zap,
  type LucideIcon,
} from "lucide-react";
import { adminFetch } from "../../lib/api";
import StatCard from "../components/StatCard";
import QuickAccessCard from "../components/QuickAccessCard";
import type { Tone } from "../components/tones";

interface AdminStats {
  articlesTotal: number;
  articlesPublished: number;
  articlesDraft: number;
  faqsTotal: number;
  heroSlidesActive: number;
  pagesTotal: number;
  subscribersTotal: number;
}

interface StatCardData {
  label: string;
  value: number;
  detail?: string;
  icon: LucideIcon;
  tone: Tone;
  history: number[];
}

interface QuickLink {
  to: string;
  title: string;
  description: string;
  icon: LucideIcon;
  tone: Tone;
}

const QUICK_LINKS: QuickLink[] = [
  {
    to: "/admin/articles",
    title: "Kelola Artikel",
    description: "Tulis, edit, dan atur status artikel blog.",
    icon: SquarePen,
    tone: "brand",
  },
  {
    to: "/admin/pages",
    title: "Kelola Halaman",
    description: "Halaman statis seperti tentang dan kontak.",
    icon: FileText,
    tone: "violet",
  },
  {
    to: "/admin/faq",
    title: "Kelola FAQ",
    description: "Pertanyaan yang sering diajukan pengunjung.",
    icon: CircleQuestionMark,
    tone: "orange",
  },
  {
    to: "/admin/media",
    title: "Galeri Media",
    description: "Unggah dan kelola gambar website.",
    icon: Image,
    tone: "blue",
  },
  {
    to: "/admin/website",
    title: "Pengaturan Website",
    description: "Identitas situs, kontak, dan SEO default.",
    icon: Globe,
    tone: "teal",
  },
  {
    to: "/admin/settings",
    title: "SEO & Sosial",
    description: "Optimasi mesin pencari dan tautan sosial.",
    icon: ChartNoAxesColumn,
    tone: "neutral",
  },
];

// Sample 12 bulan selama API belum menyediakan riwayat analytics.
// Ganti dengan data historis nyata dari /api/admin/stats saat tersedia.
function sampleMonthlyHistory(current: number): number[] {
  return Array.from({ length: 12 }, (_, index) => {
    if (current <= 0) return 0;
    const progress = index / 11;
    return Math.max(0, Math.round(current * (0.35 + 0.65 * progress)));
  });
}

function buildCards(stats: AdminStats): StatCardData[] {
  return [
    {
      label: "Artikel",
      value: stats.articlesTotal,
      detail: `${stats.articlesPublished} terbit · ${stats.articlesDraft} draft`,
      icon: FileText,
      tone: "brand",
      history: sampleMonthlyHistory(stats.articlesTotal),
    },
    {
      label: "Halaman",
      value: stats.pagesTotal,
      icon: LayoutGrid,
      tone: "violet",
      history: sampleMonthlyHistory(stats.pagesTotal),
    },
    {
      label: "FAQ",
      value: stats.faqsTotal,
      icon: MessageCircleQuestionMark,
      tone: "orange",
      history: sampleMonthlyHistory(stats.faqsTotal),
    },
    {
      label: "Slide Hero Aktif",
      value: stats.heroSlidesActive,
      icon: GalleryHorizontal,
      tone: "blue",
      history: sampleMonthlyHistory(stats.heroSlidesActive),
    },
    {
      label: "Subscriber",
      value: stats.subscribersTotal,
      icon: UserRound,
      tone: "teal",
      history: sampleMonthlyHistory(stats.subscribersTotal),
    },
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
      <div className="mb-8">
        <h1 className="text-[32px] font-semibold leading-tight tracking-tight text-ink">
          Dashboard
        </h1>
        <p className="mt-2 text-sm text-ink-secondary">
          Ringkasan konten dan aktivitas website Anda.
        </p>
      </div>

      {isLoading && (
        <div
          role="status"
          className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3"
        >
          {Array.from({ length: 5 }).map((_, index) => (
            <div
              key={index}
              className="h-[104px] animate-pulse rounded-2xl border border-line bg-surface"
            />
          ))}
          <span className="sr-only">Memuat ringkasan...</span>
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
            className="mt-4 rounded-lg bg-brand px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-brand-strong"
          >
            Coba lagi
          </button>
        </div>
      )}

      {!isLoading && !hasError && stats && (
        <section aria-label="Ringkasan konten" className="space-y-5">
          {isEmpty && (
            <p className="rounded-2xl border border-brand-line bg-brand-wash px-5 py-4 text-sm text-brand-strong">
              Belum ada konten. Mulai dengan menulis artikel pertama Anda.
            </p>
          )}
          <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
            {cards.slice(0, 3).map((card) => (
              <StatCard key={card.label} {...card} />
            ))}
          </div>
          <div className="grid gap-5 sm:grid-cols-2">
            {cards.slice(3).map((card) => (
              <StatCard key={card.label} {...card} />
            ))}
          </div>
        </section>
      )}

      <section aria-labelledby="dashboard-links-heading" className="mt-10">
        <div className="mb-4 flex items-center justify-between gap-3">
          <h2
            id="dashboard-links-heading"
            className="flex items-center gap-2 text-lg font-semibold text-ink"
          >
            <Zap className="h-5 w-5 text-brand" aria-hidden="true" />
            Pintasan
          </h2>
          <Link
            to="/admin/website"
            className="flex items-center gap-1 rounded-full border border-line bg-surface px-4 py-1.5 text-sm font-medium text-ink-secondary transition-colors hover:bg-surface-muted hover:text-ink"
          >
            Lihat Semua
            <ChevronRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {QUICK_LINKS.map(({ icon, tone, ...link }) => (
            <QuickAccessCard
              key={link.to}
              {...link}
              icon={icon}
              tone={tone}
            />
          ))}
        </div>
      </section>
    </div>
  );
}

