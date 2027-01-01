// Receives reports of runs from the game and gives them to the page with charts. Only the day is kept, never who or from where.
import { clean } from './clean.js';
const DAY_LIMIT = 5000, KEEP_DAYS = 365, PAGE = 1000;
const day = (ago = 0) => new Date(Date.now() - ago * 864e5).toISOString().slice(0, 10), say = (status, text = '', headers = {}) => new Response(text || null, { status, headers: { 'cache-control': 'no-store', ...headers } });
// The tables make themselves the first time.
let ready = null;
const tables = db => ready ??= db.batch([db.prepare('CREATE TABLE IF NOT EXISTS runs (id TEXT PRIMARY KEY, day TEXT NOT NULL, n INTEGER NOT NULL, data TEXT NOT NULL) WITHOUT ROWID'), db.prepare('CREATE INDEX IF NOT EXISTS runs_day ON runs (day, id)'), db.prepare('CREATE TABLE IF NOT EXISTS days (day TEXT PRIMARY KEY, n INTEGER NOT NULL) WITHOUT ROWID')]).catch(e => { ready = null; throw e; });
async function same(a, b) { const h = async s => new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s))), [x, y] = await Promise.all([h(a), h(b)]); let d = 0; for (let i = 0; i < x.length; i++) d |= x[i] ^ y[i]; return d === 0; }
const calm = async (limit, req) => !limit || (await limit.limit({ key: req.headers.get('cf-connecting-ip') || 'none' })).success;

async function receive(req, env) {
  const cors = { 'access-control-allow-origin': env.GAME, 'access-control-allow-credentials': 'true', vary: 'origin' };
  if (req.headers.get('origin') !== env.GAME) return say(403);
  if (!await calm(env.SENDING, req)) return say(429, '', cors);
  if (+req.headers.get('content-length') > 16384) return say(413, '', cors);
  const text = await req.text(); if (text.length > 16384) return say(413, '', cors);
  let r = null; try { r = clean(JSON.parse(text)); } catch { /* not a report */ } if (!r) return say(400, '', cors);
  await tables(env.DB); const d = day();
  const today = await env.DB.prepare('INSERT INTO days (day, n) VALUES (?1, 1) ON CONFLICT (day) DO UPDATE SET n = n + 1 RETURNING n').bind(d).first('n'); if (today > DAY_LIMIT) return say(429, '', cors);
  // A later report of the same run takes the place of the earlier one.
  await env.DB.prepare('INSERT INTO runs (id, day, n, data) VALUES (?1, ?2, ?3, ?4) ON CONFLICT (id) DO UPDATE SET n = excluded.n, data = excluded.data WHERE excluded.n > runs.n').bind(r.id, d, r.n, JSON.stringify({ day: d, ...r.run })).run();
  return say(204, '', cors);
}
async function show(req, env, url) {
  if (!env.PASSWORD || env.PASSWORD.length < 12) return say(503, 'The password is missing or shorter than 12 characters. Set PASSWORD under Settings, Variables and secrets.');
  if (!await calm(env.LOOKING, req)) return say(429, 'Too many tries. Wait a minute.');
  if (!await same(req.headers.get('authorization') || '', 'Bearer ' + env.PASSWORD)) return say(401, 'That is not the password.');
  await tables(env.DB); const from = /^\d{4}-\d\d-\d\d$/.test(url.searchParams.get('from') || '') ? url.searchParams.get('from') : '0000', after = (url.searchParams.get('after') || '').split('_');
  // Newest day first, a page at a time.
  const q = after.length === 2 ? env.DB.prepare('SELECT id, day, data FROM runs WHERE day >= ?1 AND (day < ?2 OR (day = ?2 AND id < ?3)) ORDER BY day DESC, id DESC LIMIT ?4').bind(from, after[0], after[1], PAGE) : env.DB.prepare('SELECT id, day, data FROM runs WHERE day >= ?1 ORDER BY day DESC, id DESC LIMIT ?2').bind(from, PAGE);
  const { results } = await q.all(), last = results.length === PAGE ? results[PAGE - 1] : null;
  return say(200, `{"runs":[${results.map(x => x.data).join()}],"after":${last ? JSON.stringify(last.day + '_' + last.id) : 'null'}}`, { 'content-type': 'application/json' });
}
export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    try { if (url.pathname === '/run' && req.method === 'POST') return await receive(req, env); if (url.pathname === '/runs' && req.method === 'GET') return await show(req, env, url); } catch { return say(500, 'Something went wrong here. Try again later.'); }
    return say(404);
  },
  async scheduled(_, env) { await tables(env.DB); await env.DB.batch([env.DB.prepare('DELETE FROM runs WHERE day < ?1').bind(day(KEEP_DAYS)), env.DB.prepare('DELETE FROM days WHERE day < ?1').bind(day(KEEP_DAYS))]); },
};
