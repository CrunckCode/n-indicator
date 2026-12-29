// N-Indicator's small server, for Cloudflare Workers (free plan). It does six things:
//   1. Rider reports: GET /reports gives what riders agree on now, POST /report adds one tap.
//   2. PATH live times: GET /path and GET /news pass on PATH's public feeds, because PATH does not let web pages read them.
//   3. Accounts, if someone wants one: accounts.js. They are off until Google's keys are set.
//   4. Feedback: POST /feedback keeps a rider's message in the database for Deepak. Nobody can read it from outside.
//   5. "I'm on my way": /trip/<id> keeps one shared trip while it runs. It is locked on the phone, so this server cannot read it.
//   6. Live buses and NJ Transit: feeds.js. The keys stay here, as secrets, and never reach a phone.
// Reports are fixed choices. There is no text, no name, no account and no location in them.
import { DurableObject } from 'cloudflare:workers';
import { accounts, hash } from './accounts.js';
import { feeds, askToken } from './feeds.js';

const PEOPLE = 2; // how many different networks must say the same before anyone else sees it
const LIVES = { crowd: 30, closed: 720, lift: 720, wcshut: 720, wcgone: 720 }; // minutes a report counts
const PER_HOUR = 12; // reports from one network in an hour
const MOST = 5000; // reports kept at one time
const FEEDBACK_HOUR = 5, FEEDBACK_DAY = 300, FEEDBACK_DAYS = 180; // messages from one network in an hour, from everyone in a day, and how long they stay
const TRIPS_HOUR = 20, TRIPS = 3000, TRIP_LONG = 8 * 60, TRIP_SIZE = 4000; // new trips from one network in an hour, trips at one time, minutes, characters
const PAGES = ['https://crunckcode.github.io', 'https://appassets.androidplatform.net', 'http://localhost:8124'];
const FEEDS = {
  '/path': ['https://www.panynj.gov/bin/portauthority/ridepath.json', 15],
  '/news': ['https://www.panynj.gov/bin/portauthority/everbridge/incidents?status=All&department=Path', 60],
};
const PLACE = /^[A-Za-z0-9_.-]{1,16}$/, SPOT = /^\d\d\.\d{5},-\d\d\.\d{5}$/;

/** The part of an address that belongs to one home, phone or network. */
export const network = ip => {
  if (!ip.includes(':')) return ip;
  const [a, b] = ip.split('::'), l = a ? a.split(':') : [], r = b ? b.split(':') : [];
  while (l.length + r.length < 8) l.push('0');
  return [...l, ...r].slice(0, 4).map(x => parseInt(x, 16).toString(16)).join(':');
};

/** A report must be one of the known choices. Gives null for anything else. */
export const check = b => {
  if (!b || typeof b !== 'object' || !Object.hasOwn(LIVES, b.kind) || typeof b.place !== 'string' || !PLACE.test(b.place) || typeof b.over !== 'boolean') return null;
  if (b.kind === 'closed' ? typeof b.spot !== 'string' || !SPOT.test(b.spot) : b.spot !== undefined) return null;
  return { place: b.place, kind: b.kind, spot: b.spot || '', over: b.over ? 1 : 0 };
};

/** Keeps the reports. There is one of these for the whole app. */
export class Reports extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    this.sql = ctx.storage.sql;
    this.minute = +env.MINUTE_MS || 60000; // shorter only in the tests
    this.sql.exec('CREATE TABLE IF NOT EXISTS r (place TEXT, kind TEXT, spot TEXT, who TEXT, over INTEGER, at INTEGER, till INTEGER, PRIMARY KEY (place, kind, spot, who)) WITHOUT ROWID');
    this.sql.exec('CREATE TABLE IF NOT EXISTS sent (who TEXT, at INTEGER)');
    this.sql.exec('CREATE TABLE IF NOT EXISTS trips (id TEXT PRIMARY KEY, lock TEXT, body TEXT, at INTEGER, till INTEGER) WITHOUT ROWID');
    this.sql.exec('CREATE TABLE IF NOT EXISTS tok (kind TEXT PRIMARY KEY, token TEXT, day TEXT, at INTEGER, tries INTEGER) WITHOUT ROWID');
    this.sql.exec('CREATE TABLE IF NOT EXISTS k (id INTEGER PRIMARY KEY, secret TEXT, at INTEGER)');
  }

  // The network address is never stored. It is mixed with a random secret that is thrown away every day.
  async who(ip, now) {
    let k = this.sql.exec('SELECT secret, at FROM k WHERE id = 1').toArray()[0];
    if (!k || now - k.at > 1440 * this.minute) {
      k = { secret: crypto.randomUUID() + crypto.randomUUID(), at: now };
      this.sql.exec('INSERT OR REPLACE INTO k VALUES (1, ?, ?)', k.secret, k.at);
    }
    const h = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(k.secret + network(ip)));
    return [...new Uint8Array(h)].slice(0, 12).map(x => x.toString(16).padStart(2, '0')).join('');
  }

  /** NJ Transit's token for one feed. It gives only 10 a day, so one is kept here for every copy of the server. old: a token that was just refused. */
  async token(kind, old = '') {
    this.asking ||= {}; if (this.asking[kind]) return this.asking[kind];
    const now = Date.now(), day = new Date(now).toLocaleDateString('en-CA', { timeZone: 'America/New_York' }), t = this.sql.exec('SELECT token, day, at, tries FROM tok WHERE kind = ?', kind).toArray()[0];
    if (t && t.token && t.token !== old && t.day === day && now - t.at < 23 * 36e5) return t.token;
    const tries = t && t.day === day ? t.tries : 0; if (tries >= 7 || t && tries && now - t.at < 6e4) return ''; // the last few of the 10 are left for mistakes
    this.sql.exec('INSERT OR REPLACE INTO tok VALUES (?, ?, ?, ?, ?)', kind, '', day, now, tries + 1);
    const p = this.asking[kind] = askToken(kind, this.env).then(token => { this.sql.exec('UPDATE tok SET token = ? WHERE kind = ?', token, kind); return token; }, () => '').finally(() => { delete this.asking[kind]; });
    return p;
  }

  /** True while this network has done this fewer than max times in the last hour. Counts one more. */
  async may(kind, ip, max) {
    const now = Date.now(), who = kind + await this.who(ip, now); this.clean(now);
    if (this.sql.exec('SELECT COUNT(*) n FROM sent WHERE who = ?', who).one().n >= max) return false;
    this.sql.exec('INSERT INTO sent VALUES (?, ?)', who, now); await this.later(now); return true;
  }

  // A shared trip. lock: the fingerprint of the key that only the traveller's phone has. body: locked text.
  async putTrip(id, lock, body, minutes, ip) {
    const now = Date.now(), t = this.sql.exec('SELECT lock, till FROM trips WHERE id = ?', id).toArray()[0];
    if (t && t.lock !== lock) return 'key';
    if (!t) { if (this.sql.exec('SELECT COUNT(*) n FROM trips').one().n >= TRIPS) return 'full'; if (!await this.may('t', ip, TRIPS_HOUR)) return 'many'; }
    this.sql.exec('INSERT OR REPLACE INTO trips VALUES (?, ?, ?, ?, ?)', id, lock, body, now, now + minutes * this.minute); await this.later(now); return 'ok';
  }
  getTrip(id) { const now = Date.now(), t = this.sql.exec('SELECT body, at FROM trips WHERE id = ? AND till > ?', id, now).toArray()[0]; return t ? { body: t.body, ago: Math.floor((now - t.at) / 1000) } : null; }
  dropTrip(id, lock) { return this.sql.exec('DELETE FROM trips WHERE id = ? AND lock = ? RETURNING id', id, lock).toArray().length > 0; }
  async later(now) { if (await this.ctx.storage.getAlarm() == null) await this.ctx.storage.setAlarm(now + 60 * this.minute); }

  clean(now) {
    this.sql.exec('DELETE FROM trips WHERE till <= ?', now);
    this.sql.exec('DELETE FROM r WHERE till <= ?', now);
    this.sql.exec('DELETE FROM sent WHERE at <= ?', now - 60 * this.minute);
    this.sql.exec('DELETE FROM k WHERE at <= ?', now - 1440 * this.minute);
  }

  async add(v, ip) {
    const now = Date.now(), who = await this.who(ip, now);
    this.clean(now);
    if (this.sql.exec('SELECT COUNT(*) n FROM sent WHERE who = ?', who).one().n >= PER_HOUR) return 'many';
    if (this.sql.exec('SELECT COUNT(*) n FROM r').one().n >= MOST) return 'full';
    this.sql.exec('INSERT INTO sent VALUES (?, ?)', who, now);
    this.sql.exec('INSERT OR REPLACE INTO r VALUES (?, ?, ?, ?, ?, ?, ?)', v.place, v.kind, v.spot, who, v.over, now, now + LIVES[v.kind] * this.minute);
    await this.later(now);
    return 'ok';
  }

  /** What at least PEOPLE networks agree on, unless as many say it is over. Newest first. */
  list() {
    const now = Date.now();
    return this.sql.exec('SELECT place, kind, spot, SUM(1 - over) n, SUM(over) o, MAX(CASE WHEN over = 0 THEN at END) at FROM r WHERE till > ? GROUP BY place, kind, spot HAVING n >= ? AND n > o ORDER BY at DESC LIMIT 500', now, PEOPLE)
      .toArray().map(x => ({ place: x.place, kind: x.kind, ...(x.spot ? { spot: x.spot } : {}), people: x.n, ago: Math.floor((now - x.at) / this.minute) }));
  }

  // Old reports are deleted even when nobody opens the app
  async alarm() {
    const now = Date.now();
    this.clean(now);
    if (this.sql.exec('SELECT (SELECT COUNT(*) FROM r) + (SELECT COUNT(*) FROM k) + (SELECT COUNT(*) FROM trips) n').one().n) await this.ctx.storage.setAlarm(now + 60 * this.minute);
  }
}

// A short memory, so many phones asking at once cost one question
const kept = new Map();
const keep = async (key, seconds, make) => {
  const k = kept.get(key), now = Date.now();
  if (k && now < k.till) return k.value;
  if (kept.size > 400) for (const [q, v] of kept) if (now >= v.till) kept.delete(q);
  const value = await make();
  kept.set(key, { value, till: now + seconds * 1000 });
  return value;
};

const KINDS = ['bug', 'idea', 'other'];
async function feedback(req, env, say, may) {
  if (!env.DB) return say(503, { error: 'off' }); const t = await req.text(); let b = null; try { b = t.length < 12000 ? JSON.parse(t) : null; } catch { /* not ours */ }
  const text = typeof b?.text === 'string' ? b.text.trim() : '', short = (x, n) => typeof x === 'string' ? x.replace(/[^\w .-]/g, '').slice(0, n) : '';
  if (!b || !KINDS.includes(b.kind) || text.length < 4 || text.length > 1500) return say(400, { error: 'feedback' });
  if (!await may()) return say(429, { error: 'many' }); const now = Date.now(), DAY = 864e5;
  if ((await env.DB.prepare('SELECT COUNT(*) n FROM feedback WHERE at > ?').bind(now - DAY).first()).n >= FEEDBACK_DAY) return say(429, { error: 'many' });
  await env.DB.batch([env.DB.prepare('DELETE FROM feedback WHERE at < ?').bind(now - FEEDBACK_DAYS * DAY), env.DB.prepare('INSERT INTO feedback (at, kind, text, app, lang) VALUES (?, ?, ?, ?, ?)').bind(now, b.kind, text, short(b.app, 40), short(b.lang, 5))]);
  return say(200, { ok: true });
}
async function shared(req, id, store, ip, say) {
  if (req.method === 'GET') { const t = await store.getTrip(id); return t ? say(200, t) : say(404, { error: 'gone' }); }
  const key = (req.headers.get('Authorization') || '').replace(/^Bearer /, ''); if (!/^[A-Za-z0-9_-]{43}$/.test(key)) return say(401, { error: 'key' }); const lock = await hash(key);
  if (req.method === 'DELETE') return await store.dropTrip(id, lock) ? say(200, { ok: true }) : say(404, { error: 'gone' });
  if (req.method !== 'PUT') return say(405, { error: 'method' });
  const t = await req.text(); let b = null; try { b = t.length < TRIP_SIZE + 200 ? JSON.parse(t) : null; } catch { /* not ours */ }
  if (typeof b?.body !== 'string' || !/^[A-Za-z0-9_-]+$/.test(b.body) || b.body.length > TRIP_SIZE || !Number.isInteger(b.minutes) || b.minutes < 1 || b.minutes > TRIP_LONG) return say(400, { error: 'trip' });
  const r = await store.putTrip(id, lock, b.body, b.minutes, ip); return r === 'ok' ? say(200, { ok: true }) : say(r === 'key' ? 403 : 429, { error: r });
}

export default {
  async fetch(req, env) {
    const url = new URL(req.url), from = req.headers.get('Origin') || '', known = PAGES.includes(from);
    const head = { 'X-Content-Type-Options': 'nosniff', Vary: 'Origin', ...(known ? { 'Access-Control-Allow-Origin': from } : {}) };
    const say = (status, body, more) => new Response(typeof body === 'string' ? body : JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store', ...head, ...more } });
    try {
      const store = () => env.REPORTS.get(env.REPORTS.idFromName('all'));
      if (req.method === 'OPTIONS') return new Response(null, { status: known ? 204 : 403, headers: { ...head, 'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE', 'Access-Control-Allow-Headers': 'Content-Type, Authorization', 'Access-Control-Max-Age': '86400' } });
      if (req.method === 'GET' && FEEDS[url.pathname]) {
        const [at, seconds] = FEEDS[url.pathname];
        return say(200, await keep(url.pathname, seconds, async () => {
          const r = await fetch(at, { headers: { 'User-Agent': 'Mozilla/5.0 NIndicatorApp/1.0', Accept: 'application/json' }, signal: AbortSignal.timeout(8000) });
          if (!r.ok) throw Error('feed ' + r.status);
          const t = await r.text(); JSON.parse(t); return t;
        }));
      }
      if (req.method === 'GET' && url.pathname === '/reports') return say(200, { list: await keep('reports', env.MINUTE_MS ? 0 : 15, () => store().list()) });
      if (req.method === 'POST' && url.pathname === '/report') {
        if (!known) return say(403, { error: 'page' });
        const text = await req.text();
        let v = null; try { v = text.length < 300 ? check(JSON.parse(text)) : null; } catch { /* not a report */ }
        if (!v) return say(400, { error: 'report' });
        const r = await store().add(v, req.headers.get('CF-Connecting-IP') || '0.0.0.0');
        if (r !== 'ok') return say(429, { error: r });
        kept.delete('reports');
        return say(200, { ok: true });
      }
      const ip = req.headers.get('CF-Connecting-IP') || '0.0.0.0';
      if (req.method === 'POST' && url.pathname === '/feedback') return known ? feedback(req, env, say, () => store().may('f', ip, FEEDBACK_HOUR)) : say(403, { error: 'page' });
      const trip = /^\/trip\/([A-Za-z0-9_-]{22})$/.exec(url.pathname)?.[1]; if (trip) return known ? shared(req, trip, store(), ip, say) : say(403, { error: 'page' });
      const f = req.method === 'GET' && await feeds(url, env, { say, head, keep, store, ip: network(ip) }); if (f) return f;
      const a = await accounts(req, url, env, say, known, max => store().may('m', ip, max)); if (a) return a;
      return say(404, { error: 'unknown' });
    } catch (e) {
      return say(502, { error: 'try later' });
    }
  },
};
