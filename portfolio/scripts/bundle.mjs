import { build } from 'esbuild';
import { readFile, readdir, cp } from 'node:fs/promises';
import { extname } from 'node:path';
import { origin } from '../site.mjs';

// Serve the small Astro build through the same Worker as the editor.
const types = {
  '.html':'text/html; charset=utf-8','.css':'text/css','.js':'text/javascript',
  '.xml':'application/xml','.svg':'image/svg+xml','.webp':'image/webp',
  '.png':'image/png','.jpg':'image/jpeg','.jpeg':'image/jpeg','.pdf':'application/pdf',
  '.woff2':'font/woff2','.woff':'font/woff','.ico':'image/x-icon','.txt':'text/plain'
};
const assets = {};
const commit=process.env.WORKERS_CI_COMMIT_SHA || process.env.GITHUB_SHA || '';
const revision=/^[0-9a-f]{40}$/i.test(commit)?commit:'';
for (const entry of await readdir('dist',{recursive:true,withFileTypes:true})) {
  if (!entry.isFile()) continue;
  const path = (await import('node:path')).relative('dist',entry.parentPath+'/'+entry.name).replaceAll('\\','/');
  const type = types[extname(path)];
  if (!type || path.startsWith('server/') || path.startsWith('.')) continue;
  if (path.startsWith('_astro/')) continue;
  const content=await readFile('dist/'+path);
  assets['/'+path] = [type,content.toString('base64')];
}
await build({
  entryPoints:['worker/cloudflare.js'],bundle:true,format:'esm',platform:'browser',
  external:['cloudflare:workers'],
  target:'es2022',outfile:'dist/server/index.js',minify:true,
  define:{
    SITE_ASSETS:JSON.stringify(assets),
    SITE_ORIGIN:JSON.stringify(origin),
    SITE_REVISION:JSON.stringify(revision)
  }
});
// Only fingerprinted public assets may bypass the Worker.
await cp('dist/_astro','dist/static/_astro',{recursive:true});

