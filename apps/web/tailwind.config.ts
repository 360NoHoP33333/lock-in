import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: ["class", '[data-theme="dark"]'],
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}", "./lib/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        canvas: "var(--canvas)",
        solid: "var(--surface-solid)",
        raised: "var(--surface-raised)",
        fg: "var(--fg)",
        muted: "var(--fg-muted)",
        subtle: "var(--fg-subtle)",
        line: "var(--border)",
        "line-strong": "var(--border-strong)",
        brand: "var(--brand)",
        "brand-text": "var(--brand-text)",
        "brand-ink": "var(--brand-ink)",
        accent: "var(--accent)",
        "accent-text": "var(--accent-text)",
        "accent-ink": "var(--accent-ink)",
        warn: "var(--warn)",
        "warn-text": "var(--warn-text)",
        danger: "var(--danger)",
        "danger-text": "var(--danger-text)",
        info: "var(--info)",
        "info-text": "var(--info-text)",
        "focus-ring": "var(--focus-ring)",
      },
      fontFamily: {
        sans: ["var(--font-geist-sans)", "ui-sans-serif", "system-ui", "sans-serif"],
        mono: ["var(--font-geist-mono)", "ui-monospace", "SFMono-Regular", "monospace"],
      },
      fontSize: {
        "2xs": ["0.75rem", { lineHeight: "1.1rem", letterSpacing: "0.01em" }],
        xs: ["0.8125rem", { lineHeight: "1.25rem" }],
        sm: ["0.875rem", { lineHeight: "1.375rem" }],
        base: ["0.9375rem", { lineHeight: "1.5rem" }],
        lg: ["1.125rem", { lineHeight: "1.65rem" }],
        xl: ["1.375rem", { lineHeight: "1.85rem" }],
        "2xl": ["1.75rem", { lineHeight: "2.15rem", letterSpacing: "-0.02em" }],
        "3xl": ["2.25rem", { lineHeight: "2.5rem", letterSpacing: "-0.02em" }],
        "4xl": ["3rem", { lineHeight: "3.15rem", letterSpacing: "-0.025em" }],
      },
      borderRadius: {
        sm: "var(--radius-sm)",
        md: "var(--radius-md)",
        lg: "var(--radius-lg)",
        xl: "var(--radius-xl)",
        "2xl": "var(--radius-2xl)",
        pill: "999px",
      },
      maxWidth: { content: "1280px", prose: "720px", measure: "1120px" },
      transitionTimingFunction: { optical: "cubic-bezier(0.16, 1, 0.3, 1)" },
      transitionDuration: { 120: "120ms", 180: "180ms", 240: "240ms", 320: "320ms" },
    },
  },
  plugins: [],
};

export default config;
