import { readFile, writeFile } from 'node:fs/promises';
const id = process.argv[2];
if (!id || !/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i.test(id)) {
  console.error('Usage : node scripts/configure-cloudflare.mjs IDENTIFIANT_DE_LA_BASE');
  process.exit(1);
}
const path = new URL('../standalone/wrangler.json', import.meta.url);
const config = JSON.parse(await readFile(path, 'utf8'));
config.d1_databases[0].database_id = id;
await writeFile(path, JSON.stringify(config, null, 2) + '\n');
console.log('Base configurée. Applique maintenant les migrations puis déploie (HEBERGEMENT.md).');
