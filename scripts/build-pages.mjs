import { build } from 'vite';
import react from '@vitejs/plugin-react';
import { fileURLToPath } from 'node:url';
import { resolve } from 'node:path';
import { writeFile } from 'node:fs/promises';
import { pageHeaders } from '../selfhost/security.mjs';

const root = fileURLToPath(new URL('..', import.meta.url));
const api = new URL(process.env.VITE_API_ORIGIN || 'https://api-loup.redcorp.tech');
if (api.protocol !== 'https:' || api.username || api.password) throw new Error('VITE_API_ORIGIN must be an HTTPS origin');
const apiOrigin = api.origin;
const outDir = resolve(root, 'pages-dist');
await build({
  configFile: false,
  root: resolve(root, 'selfhost'),
  publicDir: resolve(root, 'public'),
  plugins: [react()],
  resolve: { alias: { '@': root } },
  css: { postcss: root },
  define: { 'import.meta.env.VITE_API_ORIGIN': JSON.stringify(apiOrigin) },
  build: { outDir, emptyOutDir: true },
});
const headers = { ...pageHeaders, 'Content-Security-Policy': pageHeaders['Content-Security-Policy'].replace("connect-src 'self'", "connect-src 'self' " + apiOrigin) };
await writeFile(resolve(outDir, '_headers'), '/*\n' + Object.entries(headers).map(([k, v]) => '  ' + k + ': ' + v).join('\n') + '\n');
await writeFile(resolve(outDir, '_redirects'), '/loup-garou /index.html 200\n/loup-garou/ /index.html 200\n');
console.log('Cloudflare Pages: pages-dist/ -> ' + apiOrigin);
