import React, { useEffect, useRef } from "react";
import { motion } from "motion/react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import type { PublicFaq, PublicFaqItem } from "../../shared/types";
import { defaultSiteContent } from "../content/defaults";
import AccordionItem from "./AccordionItem";

gsap.registerPlugin(ScrollTrigger);

interface FAQSectionProps {
  section?: PublicFaq;
  items?: PublicFaqItem[];
}

const FAQSection: React.FC<FAQSectionProps> = ({
  section = defaultSiteContent.faq,
  items = defaultSiteContent.faq.items,
}) => {
  const sectionRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!sectionRef.current) return;

    const ctx = gsap.context(() => {
      gsap.from(".faq-heading", {
        opacity: 0,
        y: 30,
        duration: 0.8,
        ease: "power3.out",
        scrollTrigger: {
          trigger: ".faq-heading",
          start: "top 85%",
        },
      });

      gsap.from(".faq-description", {
        opacity: 0,
        x: 30,
        duration: 0.8,
        delay: 0.2,
        ease: "power3.out",
        scrollTrigger: {
          trigger: ".faq-heading",
          start: "top 85%",
        },
      });

      gsap.from(".accordion-item", {
        opacity: 0,
        x: -20,
        duration: 0.5,
        stagger: 0.1,
        ease: "power2.out",
        scrollTrigger: {
          trigger: ".accordion-container",
          start: "top 80%",
        },
      });
    }, sectionRef);

    return () => ctx.revert();
  }, []);

  if (!section.visible) return null;

  return (
    <section
      ref={sectionRef}
      className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-6 py-10 sm:py-16"
    >
      <div className="grid grid-cols-1 lg:grid-cols-5 gap-6 lg:gap-8 mb-8 lg:mb-12 faq-heading">
        <div className="lg:col-span-3">
          <h2 className="text-2xl sm:text-3xl lg:text-4xl font-bold text-slate-900 dark:text-white leading-tight">
            {section.heading.split("\n").map((line, index) => (
              <React.Fragment key={index}>
                {index > 0 && <br />}
                {line}
              </React.Fragment>
            ))}
          </h2>
        </div>
        <div className="lg:col-span-2 flex items-start faq-description">
          <p className="text-slate-600 dark:text-slate-300 text-xs sm:text-sm leading-relaxed">
            {section.description}
          </p>
        </div>
      </div>

      <div className="w-full accordion-container space-y-4">
        {items.map((item) => (
          <motion.div
            key={item.id}
            className="accordion-item"
            whileHover={{ y: -4 }}
            transition={{ type: "spring", stiffness: 300, damping: 20 }}
          >
            <div className="glass rounded-2xl overflow-hidden group-hover:glass-strong transition-all duration-300 shadow-sm">
              <AccordionItem
                title={item.question}
                content={item.answer}
                image={item.imageUrl}
                defaultOpen={item.defaultOpen}
              />
            </div>
          </motion.div>
        ))}
      </div>
    </section>
  );
};

export default FAQSection;
