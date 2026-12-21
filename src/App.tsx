import { createContext, useContext, useEffect, useMemo, useState } from "react";
import {
  createBrowserRouter,
  Navigate,
  Outlet,
  Route,
  RouterProvider,
  Routes,
  useLocation,
} from "react-router-dom";
import type {
  Paginated,
  PublicArticleSummary,
  PublicSiteContent,
} from "../shared/types";
import Header from "./components/Header";
import HeroSection from "./components/HeroSection";
import TrendingArticles, {
  type TrendingArticle,
} from "./components/TrendingArticles";
import FAQSection from "./components/FAQSection";
import Footer from "./components/Footer";
import Preloader from "./components/Preloader";
import NotFound from "./pages/NotFound";
import BlogListPage from "./pages/BlogListPage";
import ArticleDetailPage from "./pages/ArticleDetailPage";
import DynamicPage from "./pages/DynamicPage";
import AdminLayout from "./admin/AdminLayout";
import AdminGuard from "./admin/AdminGuard";
import DashboardPage from "./admin/pages/DashboardPage";
import LoginPage from "./admin/pages/LoginPage";
import SetupPage from "./admin/pages/SetupPage";
import WebsiteSettingsPage from "./admin/pages/WebsiteSettingsPage";
import NavigationPage from "./admin/pages/NavigationPage";
import HeroPage from "./admin/pages/HeroPage";
import ArticlesListPage from "./admin/pages/ArticlesListPage";
import ArticleEditorPage from "./admin/pages/ArticleEditorPage";
import PagesListPage from "./admin/pages/PagesListPage";
import PageEditorPage from "./admin/pages/PageEditorPage";
import FaqPage from "./admin/pages/FaqPage";
import FooterPage from "./admin/pages/FooterPage";
import MediaPage from "./admin/pages/MediaPage";
import SettingsPage from "./admin/pages/SettingsPage";
import { ToastProvider } from "./admin/components/Toast";
import { ThemeProvider } from "./admin/theme/ThemeProvider";
import { apiGet } from "./lib/api";
import { useDocumentMeta } from "./lib/use-document-meta";
import { useSiteContent } from "./lib/use-site-content";

const ScrollToTop = () => {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, [pathname]);
  return null;
};

function toTrendingArticle(item: PublicArticleSummary): TrendingArticle {
  return {
    id: item.id,
    image: item.imageUrl ?? "",
    title: item.title,
    description: item.excerpt,
    href: `/blog/${item.slug}`,
  };
}

function useTrendingArticles(limit: number): TrendingArticle[] | undefined {
  const [articles, setArticles] = useState<TrendingArticle[] | undefined>();

  useEffect(() => {
    let active = true;
    const pageLimit = Math.max(limit, 1);

    async function load() {
      try {
        const trending = await apiGet<Paginated<PublicArticleSummary>>(
          `/api/public/articles?page=1&limit=${pageLimit}&trending=true`,
        );
        let items = trending?.items ?? [];
        if (items.length === 0) {
          const latest = await apiGet<Paginated<PublicArticleSummary>>(
            `/api/public/articles?page=1&limit=${pageLimit}`,
          );
          items = latest?.items ?? [];
        }
        if (active) setArticles(items.map(toTrendingArticle));
      } catch {
        if (active) setArticles(undefined);
      }
    }

    void load();

    return () => {
      active = false;
    };
  }, [limit]);

  return articles;
}

interface SiteShell {
  content: PublicSiteContent;
  isLoaded: boolean;
  onPreloaderComplete: () => void;
}

const SiteShellContext = createContext<SiteShell | null>(null);

function useSiteShell(): SiteShell {
  const shell = useContext(SiteShellContext);
  if (!shell) {
    throw new Error("useSiteShell harus dipakai di dalam SiteShellContext");
  }
  return shell;
}

function HomePage() {
  const { content } = useSiteShell();
  const articles = useTrendingArticles(content.trending.displayLimit);

  return (
    <>
      <HeroSection hero={content.hero} />
      <main className="relative z-10">
        <TrendingArticles section={content.trending} articles={articles} />
        <FAQSection section={content.faq} items={content.faq.items} />
      </main>
    </>
  );
}

function DefaultDocumentMeta() {
  const { content } = useSiteShell();
  useDocumentMeta(
    {
      title: content.settings.defaultSeoTitle || content.settings.siteName,
      description:
        content.settings.defaultSeoDescription || content.settings.description,
      ogImage: content.settings.ogImageUrl,
      faviconUrl: content.settings.faviconUrl,
    },
    -1,
  );
  return null;
}

function PublicLayout() {
  const { content, isLoaded, onPreloaderComplete } = useSiteShell();

  return (
    <div className="relative min-h-screen bg-slate-50 dark:bg-slate-950 overflow-x-hidden transition-colors duration-300">
      <div className="fixed inset-0 pointer-events-none overflow-hidden z-0">
        <div className="absolute top-0 left-0 w-[600px] h-[600px] bg-emerald-200/40 dark:bg-emerald-600/20 rounded-full blur-[120px] -translate-x-1/3 -translate-y-1/3 transition-colors duration-300" />
        <div className="absolute bottom-0 right-0 w-[700px] h-[700px] bg-teal-200/40 dark:bg-teal-600/20 rounded-full blur-[120px] translate-x-1/3 translate-y-1/3 transition-colors duration-300" />
        <div className="absolute top-1/2 left-1/2 w-[500px] h-[500px] bg-green-100/50 dark:bg-green-600/20 rounded-full blur-[120px] -translate-x-1/2 -translate-y-1/2 transition-colors duration-300" />
      </div>

      <div className="relative z-10 flex flex-col min-h-screen">
        <Preloader onComplete={onPreloaderComplete} />

        {isLoaded && (
          <>
            <Header
              navItems={content.header.navItems}
              contactLabel={content.header.contactLabel}
              contactHref={content.header.contactHref}
              brandName={content.settings.brandName}
              logoUrl={content.settings.logoUrl}
              visible={content.header.visible}
            />

            <div className="flex-grow">
              <DefaultDocumentMeta />
              <Outlet />
            </div>

            <Footer
              footer={content.footer}
              brandName={content.settings.brandName}
              socialLinks={content.footer.socialLinks}
            />
          </>
        )}
      </div>
    </div>
  );
}

function AdminRoutes() {
  return (
    <ThemeProvider>
      <ToastProvider>
        <Routes>
          <Route path="login" element={<LoginPage />} />
          <Route path="setup" element={<SetupPage />} />
          <Route
            element={
              <AdminGuard>
                <AdminLayout />
              </AdminGuard>
            }
          >
            <Route index element={<DashboardPage />} />
            <Route path="website" element={<WebsiteSettingsPage />} />
            <Route path="navigation" element={<NavigationPage />} />
            <Route path="hero" element={<HeroPage />} />
            <Route path="articles" element={<ArticlesListPage />} />
            <Route path="articles/new" element={<ArticleEditorPage />} />
            <Route path="articles/:id" element={<ArticleEditorPage />} />
            <Route path="pages" element={<PagesListPage />} />
            <Route path="pages/new" element={<PageEditorPage />} />
            <Route path="pages/:id" element={<PageEditorPage />} />
            <Route path="faq" element={<FaqPage />} />
            <Route path="footer" element={<FooterPage />} />
            <Route path="media" element={<MediaPage />} />
            <Route path="settings" element={<SettingsPage />} />
          </Route>
          <Route path="*" element={<Navigate to="/admin" replace />} />
        </Routes>
      </ToastProvider>
    </ThemeProvider>
  );
}

function AppShell() {
  const [isLoaded, setIsLoaded] = useState(false);
  const { content } = useSiteContent();

  const shell = useMemo<SiteShell>(
    () => ({
      content,
      isLoaded,
      onPreloaderComplete: () => setIsLoaded(true),
    }),
    [content, isLoaded],
  );

  return (
    <SiteShellContext.Provider value={shell}>
      <ScrollToTop />

      <Routes>
        <Route path="/admin/*" element={<AdminRoutes />} />
        <Route element={<PublicLayout />}>
          <Route path="/" element={<HomePage />} />
          <Route path="/blog" element={<BlogListPage />} />
          <Route path="/blog/:slug" element={<ArticleDetailPage />} />
          <Route path="/:slug" element={<DynamicPage />} />
          <Route path="*" element={<NotFound />} />
        </Route>
      </Routes>
    </SiteShellContext.Provider>
  );
}

const router = createBrowserRouter([{ path: "*", element: <AppShell /> }]);

function App() {
  return <RouterProvider router={router} />;
}

export default App;
