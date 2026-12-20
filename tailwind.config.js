/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  darkMode: "class",
  theme: {
    extend: {
      colors: {
        primary: "#10B981", // 10% Accent (Emerald 500)
        "primary-dark": "#059669",
        dark: "#0F172A",
        "dark-light": "#334155",
        brand: {
          DEFAULT: "var(--color-brand)",
          strong: "var(--color-brand-strong)",
          soft: "var(--color-brand-soft)",
          wash: "var(--color-brand-wash)",
          line: "var(--color-brand-line)",
          ink: "var(--color-brand-ink)",
        },
        page: "var(--color-page)",
        sidebar: "var(--color-sidebar)",
        surface: {
          DEFAULT: "var(--color-surface)",
          muted: "var(--color-surface-muted)",
        },
        ink: {
          DEFAULT: "var(--color-text)",
          secondary: "var(--color-text-secondary)",
          muted: "var(--color-text-muted)",
        },
        line: "var(--color-border)",
        danger: {
          DEFAULT: "var(--color-danger)",
          strong: "var(--color-danger-strong)",
          soft: "var(--color-danger-soft)",
          line: "var(--color-danger-line)",
        },
        accent: {
          success: "var(--color-success)",
          violet: {
            DEFAULT: "var(--color-violet)",
            soft: "var(--color-violet-soft)",
            wash: "var(--color-violet-wash)",
            line: "var(--color-violet-line)",
          },
          orange: {
            DEFAULT: "var(--color-orange)",
            soft: "var(--color-orange-soft)",
            wash: "var(--color-orange-wash)",
            line: "var(--color-orange-line)",
          },
          blue: {
            DEFAULT: "var(--color-blue)",
            soft: "var(--color-blue-soft)",
            wash: "var(--color-blue-wash)",
            line: "var(--color-blue-line)",
          },
          teal: {
            DEFAULT: "var(--color-teal)",
            soft: "var(--color-teal-soft)",
            wash: "var(--color-teal-wash)",
            line: "var(--color-teal-line)",
          },
          neutral: {
            soft: "var(--color-neutral-soft)",
            wash: "var(--color-neutral-wash)",
            line: "var(--color-neutral-line)",
          },
        },
      },
      boxShadow: {
        card: "var(--color-shadow)",
      },
      fontFamily: {
        sans: ["Inter", "sans-serif"],
      },
    },
  },
  plugins: [],
};
