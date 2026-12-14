import { defineConfig } from 'astro/config';

import sitemap from '@astrojs/sitemap';

export default defineConfig({
  site: 'https://www.quinocycle.com.my',
  trailingSlash: 'always',
  output: 'static',
  // Keep whitespace exactly as written in the templates (Astro 7's minifier
  // drops some spaces between inline elements, e.g. "7 Oct 2026 · 8 min").
  compressHTML: false,

  build: {
    assets: '_assets',
  },

  integrations: [sitemap()],
});