import { pageHeaders } from '../selfhost/security.mjs';
import { build } from 'vite';
import react from '@vitejs/plugin-react';
import { fileURLToPath } from 'node:url';
import { resolve } from 'node:path';
import { cp, writeFile, readFile, rm } from 'node:fs/promises';
const root = fileURLToPath(new URL('..', import.meta.url));
await build({
  configFile: false,
  root: resolve(root, 'selfhost'),
  publicDir: resolve(root, 'public'),
  plugins: [react()],
  resolve: { alias: { '@': root } },
  css: { postcss: root },
  build: { outDir: resolve(root, 'standalone/public'), emptyOutDir: true },
});
await build({
  configFile: false,
  root,
  publicDir: false,
  build: {
    outDir: resolve(root, 'standalone'),
    emptyOutDir: false,
    minify: true,
    lib: { entry: resolve(root, 'selfhost/worker.ts'), formats: ['es'], fileName: () => 'worker.js' },
  },
});
await writeFile(
  resolve(root, 'standalone/public/_headers'),
  '/*\n' +
    Object.entries(pageHeaders)
      .map(([k, v]) => '  ' + k + ': ' + v)
      .join('\n') +
    '\n',
);
await cp(resolve(root, 'selfhost/node.mjs'), resolve(root, 'standalone/demarrer.mjs'));
await cp(resolve(root, 'selfhost/security.mjs'), resolve(root, 'standalone/security.mjs'));
await rm(resolve(root, 'standalone/migrations'), { recursive: true, force: true });
await cp(resolve(root, 'drizzle'), resolve(root, 'standalone/migrations'), { recursive: true });
const configPath = resolve(root, 'standalone/wrangler.json');
let previous = {};
try {
  previous = JSON.parse(await readFile(configPath, 'utf8'));
} catch {}
await writeFile(
  configPath,
  JSON.stringify(
    {
      name: 'loup-garou',
      main: 'worker.js',
      compatibility_date: '2026-05-01',
      workers_dev: true,
      assets: {
        directory: './public',
        binding: 'ASSETS',
        run_worker_first: ['/api', '/api/*', '/loup-garou', '/loup-garou/'],
      },
      d1_databases: [
        {
          binding: 'DB',
          database_name: 'loup-garou',
          database_id:
            previous.d1_databases?.[0]?.database_id ?? '00000000-0000-4000-8000-000000000000',
          migrations_dir: './migrations',
        },
      ],
    },
    null,
    2,
  ) + '\n',
);
console.log('Version autonome prête dans standalone/. Voir HEBERGEMENT.md.');
