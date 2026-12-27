/// <reference types="vite/client" />
import { handleWerewolf, type LgStore } from '../lib/werewolf/api';
import schemaSql from '../drizzle/0001_tough_prism.sql?raw';

type BoundStatement = ReturnType<ReturnType<LgStore['prepare']>['bind']>;
type D1Store = LgStore & { batch(statements: BoundStatement[]): Promise<unknown> };
type Env = { DB: D1Store; ASSETS: { fetch(request: Request): Promise<Response> } };

// Fresh D1 bindings created by Workers Builds may not have had migrations applied.
// This idempotent batch creates the original schema without touching existing data.
const schemaStatements = schemaSql.split('--> statement-breakpoint').map((s) => s.trim()).filter(Boolean);
let schemaReady = false;
async function ensureSchema(db: D1Store) {
  if (schemaReady) return;
  await db.batch(schemaStatements.map((sql) => db.prepare(sql).bind()));
  schemaReady = true;
}

export default {
  async fetch(request: Request, env: Env) {
    const url = new URL(request.url);
    if (url.pathname === '/api/werewolf') {
      try {
        await ensureSchema(env.DB);
      } catch (error) {
        console.error('D1 schema initialization failed', error instanceof Error ? error.message : 'unknown');
        return Response.json({ error: 'La connexion à la salle est momentanément indisponible. Réessaie.' }, {
          status: 503,
          headers: { 'Cache-Control': 'no-store, private, max-age=0', 'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'no-referrer' },
        });
      }
      return handleWerewolf(request, env.DB);
    }
    if (url.pathname === '/loup-garou' || url.pathname === '/loup-garou/') {
      url.pathname = '/';
      return env.ASSETS.fetch(new Request(url, request));
    }
    return new Response('Introuvable', {
      status: 404,
      headers: { 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' },
    });
  },
};
