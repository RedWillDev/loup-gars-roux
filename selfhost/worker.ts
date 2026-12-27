import { handleWerewolf, type LgStore } from '../lib/werewolf/api';
type Env = { DB: LgStore; ASSETS: { fetch(request: Request): Promise<Response> } };
export default {
  async fetch(request: Request, env: Env) {
    const url = new URL(request.url);
    if (url.pathname === '/api/werewolf') return handleWerewolf(request, env.DB);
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
