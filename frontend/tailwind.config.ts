import type { Config } from 'tailwindcss';

/** A design-system color token, with Tailwind opacity support. */
const q = (name: string) => `rgb(var(--q-${name}) / <alpha-value>)`;

const config: Config = {
  content: [
    './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
    './src/design-system/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        // Design system tokens (src/design-system/tokens.css).
        canvas: q('bg'),
        surface: { DEFAULT: q('surface'), 2: q('surface-2') },
        line: { DEFAULT: q('line'), subtle: q('line-subtle') },
        fg: { DEFAULT: q('fg'), muted: q('fg-muted') },
        brand: {
          DEFAULT: q('brand'),
          hover: q('brand-hover'),
          soft: q('brand-soft'),
          fg: q('brand-fg'),
          on: q('on-brand'),
        },
        success: { DEFAULT: q('success'), soft: q('success-soft'), fg: q('success-fg') },
        warning: { DEFAULT: q('warning'), soft: q('warning-soft'), fg: q('warning-fg') },
        danger: { DEFAULT: q('danger'), soft: q('danger-soft'), fg: q('danger-fg') },
        violet: { DEFAULT: q('violet'), soft: q('violet-soft'), fg: q('violet-fg') },
      },
      fontFamily: {
        heading: ['"Space Grotesk"', 'Geist', 'system-ui', 'sans-serif'],
        body: ['Geist', 'Inter', 'system-ui', 'sans-serif'],
        code: ['"Geist Mono"', 'ui-monospace', 'SFMono-Regular', 'monospace'],
      },
      boxShadow: {
        card: 'var(--q-shadow)',
        overlay: 'var(--q-shadow-lg)',
      },
    },
  },
  plugins: [],
};

export default config;
