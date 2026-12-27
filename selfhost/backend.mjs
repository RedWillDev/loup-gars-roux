import { DatabaseSync } from 'node:sqlite';
import { createServer } from 'node:http';
import { mkdirSync, readFileSync, readdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { isIP } from 'node:net';
import worker from './worker.js';

const root = fileURLToPath(new URL('.', import.meta.url));
const port = Number(process.env.PORT || 3000);
const host = process.env.HOST || '0.0.0.0';
const origin = new URL(process.env.PUBLIC_ORIGIN || 'https://api-loup.redcorp.tech').origin;
const frontend = new URL(process.env.FRONTEND_ORIGIN || 'https://loup.redcorp.tech').origin;
const normalize = (ip) => ip?.startsWith('::ffff:') && isIP(ip.slice(7)) === 4 ? ip.slice(7) : ip;
const trustedProxy = normalize(process.env.TRUSTED_PROXY_IP);
if (trustedProxy && !isIP(trustedProxy)) throw new Error('TRUSTED_PROXY_IP must be one exact IP address.');
if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error('Invalid PORT.');

const dataDir = resolve(process.env.DATA_DIR || resolve(root, 'data'));
mkdirSync(dataDir, { recursive: true, mode: 0o700 });
const sql = new DatabaseSync(resolve(dataDir, 'parties.sqlite'));
sql.exec('PRAGMA journal_mode=WAL; PRAGMA busy_timeout=5000; CREATE TABLE IF NOT EXISTS migrations(name TEXT PRIMARY KEY)');
function transaction(fn) {
  sql.exec('BEGIN');
  try { const result = fn(); sql.exec('COMMIT'); return result; }
  catch (error) { sql.exec('ROLLBACK'); throw error; }
}
for (const name of readdirSync(resolve(root, 'migrations')).filter(x => x.endsWith('.sql')).sort()) {
  if (sql.prepare('SELECT name FROM migrations WHERE name=?').get(name)) continue;
  transaction(() => {
    sql.exec(readFileSync(resolve(root, 'migrations', name), 'utf8'));
    sql.prepare('INSERT INTO migrations VALUES (?)').run(name);
  });
}
const DB = {
  prepare(query) {
    const stmt = sql.prepare(query);
    return { bind(...args) { return {
      first: () => stmt.get(...args) ?? null,
      all: () => ({ results: stmt.all(...args) }),
      run: () => ({ meta: stmt.run(...args) }),
    }; } };
  },
  batch(statements) { return transaction(() => statements.map(stmt => stmt.run())); },
};

function send(res, status, message) {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8' });
  res.end(JSON.stringify(message));
}
const server = createServer({ requestTimeout: 20000, headersTimeout: 10000 }, async (req, res) => {
  res.setHeader('Cache-Control', 'no-store, private, max-age=0');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Vary', 'Origin');
  try {
    const url = new URL(req.url || '/', origin);
    if (url.origin !== origin) return send(res, 400, { error: 'Invalid URL' });
    if (url.pathname === '/health' && req.method === 'GET') {
      sql.prepare('SELECT 1 FROM lg_rooms LIMIT 1').get();
      return send(res, 200, { ok: true });
    }
    if (url.pathname !== '/api/werewolf') return send(res, 404, { error: 'Introuvable' });
    // Only the configured browser origin is allowed. No wildcard CORS.
    const caller = req.headers.origin;
    if (caller !== frontend) return send(res, 403, { error: 'Origine non autorisée.' });
    res.setHeader('Access-Control-Allow-Origin', frontend);
    res.setHeader('Access-Control-Allow-Credentials', 'true');
    if (req.method === 'OPTIONS') {
      if (!['GET', 'POST'].includes(req.headers['access-control-request-method'])) return send(res, 405, { error: 'Méthode non autorisée.' });
      const requestedHeaders = String(req.headers['access-control-request-headers'] || '').split(',').map(x => x.trim().toLowerCase()).filter(Boolean);
      if (requestedHeaders.some(x => x !== 'content-type')) return send(res, 400, { error: 'En-tête non autorisé.' });
      res.setHeader('Vary', 'Origin, Access-Control-Request-Method, Access-Control-Request-Headers');
      res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
      res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
      res.setHeader('Access-Control-Max-Age', '600');
      return res.writeHead(204).end();
    }
    if (!['GET', 'POST'].includes(req.method)) return send(res, 405, { error: 'Méthode non autorisée.' });
    const headers = new Headers();
    for (const key of ['cookie', 'content-type']) {
      if (typeof req.headers[key] === 'string') headers.set(key, req.headers[key]);
    }
    // The existing engine checks same-origin. Only after validating the exact
    // real origin above, map it to the internal Request origin. Cookies remain
    // host-only, HttpOnly, SameSite=Strict and Secure over the public API HTTPS.
    headers.set('origin', origin);
    const remote = normalize(req.socket.remoteAddress);
    const client = trustedProxy && remote === trustedProxy ? req.headers['x-real-ip'] : remote;
    if (typeof client !== 'string' || !isIP(normalize(client))) return send(res, 400, { error: 'Adresse invalide.' });
    headers.set('cf-connecting-ip', normalize(client));
    let body;
    if (req.method === 'POST') {
      if (Number(req.headers['content-length'] || 0) > 32000) return send(res, 413, { error: 'Requête trop longue.' });
      const chunks = []; let size = 0;
      for await (const chunk of req) {
        size += chunk.length;
        if (size > 32000) return send(res, 413, { error: 'Requête trop longue.' });
        chunks.push(chunk);
      }
      body = Buffer.concat(chunks);
    }
    const response = await worker.fetch(new Request(url, { method: req.method, headers, body }), { DB });
    for (const [key, value] of response.headers) if (key !== 'set-cookie') res.setHeader(key, value);
    const cookies = response.headers.getSetCookie();
    if (cookies.length) res.setHeader('Set-Cookie', cookies);
    res.writeHead(response.status);
    res.end(Buffer.from(await response.arrayBuffer()));
  } catch (error) {
    console.error('Backend request failed:', error instanceof Error ? error.message : 'unknown');
    if (!res.headersSent) send(res, 500, { error: 'La connexion à la salle est momentanément indisponible. Réessaie.' });
    else res.end();
  }
});
server.listen(port, host, () => console.log('API Loup-Garou disponible sur ' + origin + ' (frontend ' + frontend + ')'));
for (const signal of ['SIGINT', 'SIGTERM']) process.once(signal, () => server.close(() => { sql.close(); process.exit(0); }));
