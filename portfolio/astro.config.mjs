import { defineConfig } from 'astro/config';
import tailwindcss from '@tailwindcss/vite';
import sitemap from '@astrojs/sitemap';

const site = process.env.SITE_URL;
export default defineConfig({
  devToolbar: { enabled: false },
  site,
  integrations: site ? [sitemap({filter: url=>!new URL(url).pathname.startsWith('/admin')})] : [],
  vite: { plugins: [tailwindcss()] },
});
