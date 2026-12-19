import React, { useRef } from "react";
import { motion, useInView } from "motion/react";
import type { PublicTrending } from "../../shared/types";
import { defaultSiteContent } from "../content/defaults";
import ArticleCard from "./ArticleCard";

export interface TrendingArticle {
  id: string;
  image: string;
  title: string;
  description: string;
  href?: string;
}

const defaultTrendingArticles: TrendingArticle[] = [
  {
    id: "trending-1",
    image:
      "https://images.unsplash.com/photo-1574323347407-f5e1ad6d020b?w=400&h=300&fit=crop",
    title: "Delivery is reschedule for the next available time slot.",
    description:
      "Lorem ipsum dolor sit amet netussed consectetur. Enim viverra odio netus sed id. Consequat",
  },
  {
    id: "trending-2",
    image:
      "https://images.unsplash.com/photo-1500382017468-9049fed747ef?w=400&h=300&fit=crop",
    title: "Delivery is reschedule for the next available time slot.",
    description:
      "Lorem ipsum dolor sit amet netussed consectetur. Enim viverra odio netus sed id. Consequat",
  },
  {
    id: "trending-3",
    image:
      "https://images.unsplash.com/photo-1416879595882-3373a0480b5b?w=400&h=300&fit=crop",
    title: "Delivery is reschedule for the next available time slot.",
    description:
      "Lorem ipsum dolor sit amet netussed consectetur. Enim viverra odio netus sed id. Consequat",
  },
  {
    id: "trending-4",
    image:
      "https://images.unsplash.com/photo-1530836369250-ef72a3f5cda8?w=400&h=300&fit=crop",
    title: "Delivery is reschedule for the next available time slot.",
    description:
      "Lorem ipsum dolor sit amet netussed consectetur. Enim viverra odio netus sed id. Consequat",
  },
  {
    id: "trending-5",
    image:
      "https://images.unsplash.com/photo-1592982537447-6f2a6a0c7c18?w=400&h=300&fit=crop",
    title: "Delivery is reschedule for the next available time slot.",
    description:
      "Lorem ipsum dolor sit amet netussed consectetur. Enim viverra odio netus sed id. Consequat",
  },
  {
    id: "trending-6",
    image:
      "https://images.unsplash.com/photo-1464226184884-fa280b87c399?w=400&h=300&fit=crop",
    title: "Delivery is reschedule for the next available time slot.",
    description:
      "Lorem ipsum dolor sit amet netussed consectetur. Enim viverra odio netus sed id. Consequat",
  },
];

interface TrendingArticlesProps {
  section?: PublicTrending;
  articles?: TrendingArticle[];
}

const TrendingArticles: React.FC<TrendingArticlesProps> = ({
  section = defaultSiteContent.trending,
  articles = defaultTrendingArticles,
}) => {
  const ref = useRef<HTMLDivElement>(null);
  const isInView = useInView(ref, { once: true, margin: "-100px" });

  if (!section.visible) return null;

  return (
    <section
      ref={ref}
      className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-6 py-10 sm:py-16"
    >
      <div className="mb-8 sm:mb-10">
        <motion.h2
          initial={{ opacity: 0, y: 30 }}
          animate={isInView ? { opacity: 1, y: 0 } : {}}
          transition={{ duration: 0.6, ease: [0.25, 0.1, 0.25, 1] }}
          className="text-2xl sm:text-3xl lg:text-4xl font-bold text-slate-900 dark:text-white mb-3 sm:mb-4"
        >
          {section.heading}
        </motion.h2>
        <motion.p
          initial={{ opacity: 0, y: 20 }}
          animate={isInView ? { opacity: 1, y: 0 } : {}}
          transition={{ duration: 0.6, delay: 0.1, ease: [0.25, 0.1, 0.25, 1] }}
          className="text-slate-600 dark:text-slate-300 text-xs sm:text-sm leading-relaxed max-w-3xl"
        >
          {section.description}
        </motion.p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
        {articles.map((article, index) => (
          <motion.div
            key={article.id}
            initial={{ opacity: 0, y: 40 }}
            animate={isInView ? { opacity: 1, y: 0 } : {}}
            transition={{
              duration: 0.6,
              delay: 0.1 + index * 0.08,
              ease: [0.25, 0.1, 0.25, 1],
            }}
          >
            <ArticleCard
              image={article.image}
              title={article.title}
              description={article.description}
              href={article.href}
            />
          </motion.div>
        ))}
      </div>
    </section>
  );
};

export default TrendingArticles;
