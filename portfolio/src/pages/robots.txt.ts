import type { APIContext } from 'astro';

export function GET({ site }: APIContext) {
  return new Response([
    'User-agent: *',
    'Disallow: /admin',
    'Disallow: /api/',
    'Sitemap: ' + new URL('/sitemap-index.xml', site).href,
    ''
  ].join('\n'), { headers: { 'Content-Type': 'text/plain' } });
}
