// Aperçu hors ligne : la partie tourne dans la page (moteur du jeu, joueurs fictifs, aucun serveur).
// Résultat : apercu/index.html (code intégré) + apercu/media, apercu/fonts. S'ouvre d'un double-clic.
import { build } from 'vite';
import react from '@vitejs/plugin-react';
import { fileURLToPath } from 'node:url';
import { resolve } from 'node:path';
import { cp, readFile, writeFile, rm, readdir, mkdir } from 'node:fs/promises';
const root = fileURLToPath(new URL('..', import.meta.url));
const tmp = resolve(root, '.apercu-build');
const out = resolve(root, 'apercu');
await rm(tmp, { recursive: true, force: true });
await rm(out, { recursive: true, force: true });
await build({
  configFile: false,
  root: resolve(root, 'apercu-src'),
  base: './',
  publicDir: false,
  logLevel: 'warn',
  plugins: [react()],
  resolve: { alias: { '@': root } },
  css: { postcss: root },
  build: { outDir: tmp, emptyOutDir: true, assetsInlineLimit: 0, modulePreload: false },
});
const assets = resolve(tmp, 'assets');
let html = await readFile(resolve(tmp, 'index.html'), 'utf8');
for (const f of await readdir(assets)) {
  const body = await readFile(resolve(assets, f), 'utf8').catch(() => null);
  if (body === null) continue;
  if (f.endsWith('.js'))
    html = html.replace(
      new RegExp(`<script type="module" crossorigin src="./assets/${f.replace('.', '\\.')}"></script>`),
      () => `<script type="module">${body.replaceAll('</script', '<\\/script')}</script>`,
    );
  if (f.endsWith('.css'))
    html = html.replace(
      new RegExp(`<link rel="stylesheet" crossorigin href="./assets/${f.replace('.', '\\.')}">`),
      () => `<style>${body.replace(/url\(\s*(['"]?)\//g, 'url($1')}</style>`,
    );
}
if (/src="\.\/assets|href="\.\/assets/.test(html))
  throw new Error('Un fichier n’a pas été intégré à la page.');
await mkdir(out, { recursive: true });
await writeFile(resolve(out, 'index.html'), html);
for (const d of ['portrait', 'thumb', 'video', 'promo'])
  await cp(resolve(root, 'public/media', d), resolve(out, 'media', d), { recursive: true });
await cp(resolve(root, 'public/media/back.webp'), resolve(out, 'media/back.webp'));
await cp(resolve(root, 'public/fonts'), resolve(out, 'fonts'), { recursive: true });
for (const f of ['forest-dusk.webp', 'favicon.svg'])
  await cp(resolve(root, 'public', f), resolve(out, f)).catch(() => {});
await rm(tmp, { recursive: true, force: true });
console.log('Aperçu prêt : apercu/index.html');

// Copie autonome pour tester une partie fictive hors ligne, vidéos incluses.
const data = async (path) => {
  const mime = { mp4: 'video/mp4', webp: 'image/webp', woff2: 'font/woff2', svg: 'image/svg+xml' }[
    path.split('.').pop()
  ];
  if (!mime) throw new Error(path);
  return 'data:' + mime + ';base64,' + (await readFile(resolve(out, path))).toString('base64');
};
const media = { 'media/back.webp': await data('media/back.webp') };
for (const dir of ['portrait', 'thumb', 'video', 'promo']) {
  for (const file of await readdir(resolve(out, 'media', dir))) {
    if (file === 'cards.mp4') continue;
    const path = 'media/' + dir + '/' + file;
    media[path] = await data(path);
  }
}
for (const match of html.matchAll(/url\(([^()]+?\.(?:woff2|webp))\)/g)) {
  html = html.replaceAll(match[0], 'url(' + (await data(match[1])) + ')');
}
html = html
  .replace('href="favicon.svg"', 'href="' + (await data('favicon.svg')) + '"')
  .replace('window.LG_MEDIA=', () => 'window.lgFile=' + JSON.stringify(media) + ';window.LG_MEDIA=')
  .replace(
    '<div id="root"></div>',
    '<div id="root"><p>Chargement du village… Si ce message reste affiché, télécharge le fichier et ouvre-le dans ton navigateur.</p></div>',
  );
await writeFile(resolve(root, '../Apercu-Loup-Garou-V29.html'), html);
