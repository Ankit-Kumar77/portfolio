import { build } from 'esbuild';
import { readFile, readdir, mkdir, copyFile, cp } from 'node:fs/promises';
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
const cloudflare = process.argv.includes('--cloudflare');
for (const entry of await readdir('dist',{recursive:true,withFileTypes:true})) {
  if (!entry.isFile()) continue;
  const path = (await import('node:path')).relative('dist',entry.parentPath+'/'+entry.name).replaceAll('\\','/');
  const type = types[extname(path)];
  if (!type || path.startsWith('server/') || path.startsWith('.')) continue;
  if (cloudflare && path.startsWith('_astro/')) continue;
  let content=await readFile('dist/'+path);
  if(cloudflare && path==='admin/index.html'){
    content=Buffer.from(content.toString().replace('/signout-with-chatgpt?return_to=%2F','/admin/logout'));
  }
  assets['/'+path] = [type,content.toString('base64')];
}
await build({
  entryPoints:[cloudflare?'worker/cloudflare.js':'worker/index.js'],bundle:true,format:'esm',platform:'browser',
  external:['cloudflare:workers'],
  target:'es2022',outfile:'dist/server/index.js',minify:true,
  define:{SITE_ASSETS:JSON.stringify(assets),SITE_ORIGIN:JSON.stringify(origin)}
});
if (cloudflare) {
  // Only fingerprinted, public assets may bypass the Worker.
  await cp('dist/_astro','dist/static/_astro',{recursive:true});
} else {
  await mkdir('dist/.openai',{recursive:true});
  await copyFile('.openai/hosting.json','dist/.openai/hosting.json');
}

