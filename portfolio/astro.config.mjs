import { defineConfig } from 'astro/config';
import tailwindcss from '@tailwindcss/vite';
import sitemap from '@astrojs/sitemap';

import { origin as site } from './site.mjs';
export default defineConfig({
  devToolbar: { enabled: false },
  site,
  integrations: site ? [sitemap({filter: url=>!new URL(url).pathname.startsWith('/admin')})] : [],
  vite: { plugins: [tailwindcss()] },
});
