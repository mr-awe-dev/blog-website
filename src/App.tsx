import { useState, useEffect } from "react";
import { BrowserRouter, Routes, Route, useLocation } from "react-router-dom";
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
import ComingSoon from "./pages/ComingSoon";
import { apiGet } from "./lib/api";
import { useSiteContent } from "./lib/use-site-content";
import { SpeedInsights } from "@vercel/speed-insights/react";

const ScrollToTop = () => {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, [pathname]);
  return null;
};

function useTrendingArticles(limit: number): TrendingArticle[] | undefined {
  const [articles, setArticles] = useState<TrendingArticle[] | undefined>();

  useEffect(() => {
    let active = true;

    apiGet<Paginated<PublicArticleSummary>>(
      `/api/public/articles?page=1&limit=${Math.max(limit, 1)}`,
    )
      .then((page) => {
        if (!active || !page) return;
        setArticles(
          page.items.map((item) => ({
            id: item.id,
            image: item.imageUrl ?? "",
            title: item.title,
            description: item.excerpt,
            href: `/blog/${item.slug}`,
          })),
        );
      })
      .catch(() => {
        if (active) setArticles(undefined);
      });

    return () => {
      active = false;
    };
  }, [limit]);

  return articles;
}

function HomePage({ content }: { content: PublicSiteContent }) {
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

function App() {
  const [isLoaded, setIsLoaded] = useState(false);
  const { content } = useSiteContent();

  return (
    <BrowserRouter>
      <ScrollToTop />

      <SpeedInsights />

      <div className="relative min-h-screen bg-slate-50 dark:bg-slate-950 overflow-x-hidden transition-colors duration-300">
        <div className="fixed inset-0 pointer-events-none overflow-hidden z-0">
          <div className="absolute top-0 left-0 w-[600px] h-[600px] bg-emerald-200/40 dark:bg-emerald-600/20 rounded-full blur-[120px] -translate-x-1/3 -translate-y-1/3 transition-colors duration-300" />
          <div className="absolute bottom-0 right-0 w-[700px] h-[700px] bg-teal-200/40 dark:bg-teal-600/20 rounded-full blur-[120px] translate-x-1/3 translate-y-1/3 transition-colors duration-300" />
          <div className="absolute top-1/2 left-1/2 w-[500px] h-[500px] bg-green-100/50 dark:bg-green-600/20 rounded-full blur-[120px] -translate-x-1/2 -translate-y-1/2 transition-colors duration-300" />
        </div>

        <div className="relative z-10 flex flex-col min-h-screen">
          <Preloader onComplete={() => setIsLoaded(true)} />

          {isLoaded && (
            <>
              <Header
                navItems={content.header.navItems}
                contactLabel={content.header.contactLabel}
                contactHref={content.header.contactHref}
                brandName={content.settings.brandName}
              />

              <div className="flex-grow">
                <Routes>
                  <Route path="/" element={<HomePage content={content} />} />
                  <Route
                    path="/about"
                    element={<ComingSoon pageName="About Us" />}
                  />
                  <Route
                    path="/service"
                    element={<ComingSoon pageName="Our Services" />}
                  />
                  <Route
                    path="/blog"
                    element={<ComingSoon pageName="Blog" />}
                  />
                  <Route path="*" element={<NotFound />} />
                </Routes>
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
    </BrowserRouter>
  );
}

export default App;
