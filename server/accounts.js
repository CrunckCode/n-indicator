// Accounts for N-Indicator: "Continue with Google", and one row of saved things for each person.
//
//   GET  /in?app=web|android&lock=…   sends the browser to Google
//   GET  /back                        Google sends the browser here; we send it on to the app with a code that works once
//   POST /session {code, key}         the app trades the code for its own key ("token")
//   GET  /data, PUT /data             reads and saves the person's things
//   POST /out                         signs this phone out
//   DELETE /account                   deletes the person and everything saved
//
// The app makes a secret (key) before it opens the browser and sends only its fingerprint (lock). A code stolen on
// the way is useless without the key, and nobody can be signed in to another person's account by a link.
// Passwords never come here. We keep the name and email Google gives, the saved things, and nothing about where people have been.
// Rider reports know nothing of accounts: the app never sends the token with them.

const DAY = 864e5, STAY = 180 * DAY, CODE = 5 * 6e4, STATE = 15 * 6e4, MOST = 20000, SAVES = 400;
const KEYS = ['saved', 'home', 'work', 'lang', 'theme', 'voice', 'step', 'walk0'];
const text = new TextEncoder(), b64 = b => btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const open = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
const random = () => b64(crypto.getRandomValues(new Uint8Array(32)));
export const hash = async s => b64(await crypto.subtle.digest('SHA-256', text.encode(s)));
const TOKEN = /^[A-Za-z0-9_-]{43}$/;

export const ready = env => !!(env.DB && env.GOOGLE_ID && env.GOOGLE_SECRET);

// What we remember while the person is at Google travels with them, signed, so an unfinished sign in leaves nothing here
const signer = env => crypto.subtle.importKey('raw', text.encode('n-indicator state ' + env.GOOGLE_SECRET), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign', 'verify']);
const seal = async (env, v) => { const p = b64(text.encode(JSON.stringify(v))); return p + '.' + b64(await crypto.subtle.sign('HMAC', await signer(env), text.encode(p))); };
const unseal = async (env, s) => {
  try {
    const [p, m] = s.split('.'); if (!await crypto.subtle.verify('HMAC', await signer(env), open(m), text.encode(p))) return null;
    const v = JSON.parse(new TextDecoder().decode(open(p))); return v.till > Date.now() ? v : null;
  } catch { return null; }
};

/** Only the things the app saves, and not too much of them. Gives null for anything else. */
export const tidy = d => {
  if (!d || typeof d !== 'object' || Array.isArray(d) || Object.keys(d).some(k => !KEYS.includes(k))) return null;
  if (d.saved !== undefined && (!Array.isArray(d.saved) || d.saved.length > 100 || d.saved.some(t => !Array.isArray(t) || t.length > 6))) return null;
  if (['home', 'work'].some(k => d[k] != null && (!Array.isArray(d[k]) || d[k].length > 3))) return null;
  if (['lang', 'theme'].some(k => d[k] !== undefined && typeof d[k] !== 'string') || ['voice', 'step'].some(k => d[k] !== undefined && typeof d[k] !== 'boolean') || d.walk0 !== undefined && typeof d.walk0 !== 'number') return null;
  const s = JSON.stringify(d); return text.encode(s).length > MOST ? null : s;
};

const page = (title, body, more = {}, script = '') => new Response(`<!DOCTYPE html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>N-Indicator</title><style>:root{color-scheme:light dark}body{font:17px/1.5 Helvetica,Arial,sans-serif;max-width:420px;margin:18vh auto 0;padding:0 24px;text-align:center}a{display:block;background:#1552A8;color:#fff;text-decoration:none;font-weight:700;padding:15px;border-radius:12px;margin-top:24px}</style><h1>${title}</h1>${body}${script}</html>`,
  { headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store', 'Referrer-Policy': 'no-referrer', 'X-Content-Type-Options': 'nosniff', 'Content-Security-Policy': "default-src 'none'; style-src 'unsafe-inline'; frame-ancestors 'none'", ...more } });
// Sends the browser back to the app: with a code, or with "no" when there was no sign in
const home = (env, app, code) => {
  if (app !== 'android') return new Response(null, { status: 302, headers: { Location: (env.SITE || 'https://crunckcode.github.io/n-indicator/') + '#signin=' + code, 'Cache-Control': 'no-store', 'Referrer-Policy': 'no-referrer' } });
  // The package name in the link makes sure that only N-Indicator can receive the code
  const link = `intent://signin?code=${code}#Intent;scheme=nindicator;package=app.nindicator;end`, n = random();
  return page(code === 'no' ? 'You are not signed in' : 'You are signed in', `<p>Go back to the app to continue.</p><a href="${link}">Open N-Indicator</a>`,
    { 'Content-Security-Policy': `default-src 'none'; style-src 'unsafe-inline'; script-src 'nonce-${n}'; frame-ancestors 'none'` }, `<script nonce="${n}">location.href=${JSON.stringify(link)}</script>`);
};

async function start(url, env) {
  const app = url.searchParams.get('app'), lock = url.searchParams.get('lock') || '';
  if (!['web', 'android'].includes(app) || !TOKEN.test(lock)) return page('This link does not work', '<p>Open N-Indicator and tap Continue with Google.</p>');
  const nonce = random(), q = new URLSearchParams({
    client_id: env.GOOGLE_ID, redirect_uri: url.origin + '/back', response_type: 'code', scope: 'openid email profile', prompt: 'select_account', nonce,
    state: await seal(env, { app, lock, nonce, till: Date.now() + STATE }),
  });
  return new Response(null, { status: 302, headers: { Location: (env.GOOGLE_PAGE || 'https://accounts.google.com/o/oauth2/v2/auth') + '?' + q, 'Cache-Control': 'no-store' } });
}

async function back(url, env) {
  const s = await unseal(env, url.searchParams.get('state') || '');
  if (!s) return page('This took too long', '<p>Go back to N-Indicator and tap Continue with Google again.</p>');
  const code = url.searchParams.get('code'); if (!code) return home(env, s.app, 'no');
  let who;
  try {
    const r = await fetch('https://oauth2.googleapis.com/token', { method: 'POST', body: new URLSearchParams({ code, client_id: env.GOOGLE_ID, client_secret: env.GOOGLE_SECRET, redirect_uri: url.origin + '/back', grant_type: 'authorization_code' }), signal: AbortSignal.timeout(10000) });
    if (!r.ok) throw Error('google ' + r.status);
    // This comes straight from Google over https, so its signature need not be checked again (OpenID Connect, 3.1.3.7)
    who = JSON.parse(new TextDecoder().decode(open((await r.json()).id_token.split('.')[1])));
    if (!['https://accounts.google.com', 'accounts.google.com'].includes(who.iss) || who.aud !== env.GOOGLE_ID || who.nonce !== s.nonce || who.exp * 1000 < Date.now() || typeof who.sub !== 'string' || !who.sub) throw Error('google answer');
  } catch { return home(env, s.app, 'no'); }
  const short = x => typeof x === 'string' ? x.slice(0, 200) : '', mine = random(), now = Date.now();
  await env.DB.batch([
    env.DB.prepare('DELETE FROM codes WHERE till < ?').bind(now), env.DB.prepare('DELETE FROM sessions WHERE till < ?').bind(now),
    env.DB.prepare('INSERT INTO codes VALUES (?, ?, ?, ?, ?, ?)').bind(await hash(mine), who.sub, short(who.name), short(who.email), s.lock, now + CODE),
  ]);
  return home(env, s.app, mine);
}

async function session(b, env, say) {
  if (!b || typeof b.code !== 'string' || !TOKEN.test(b.code) || typeof b.key !== 'string' || !TOKEN.test(b.key)) return say(400, { error: 'code' });
  const now = Date.now(), c = await env.DB.prepare('DELETE FROM codes WHERE code = ? RETURNING *').bind(await hash(b.code)).first();
  if (!c || c.till < now || c.lock !== await hash(b.key)) return say(403, { error: 'code' });
  const token = random();
  await env.DB.prepare('INSERT INTO users (id, google, name, email, made) VALUES (?, ?, ?, ?, ?) ON CONFLICT (google) DO UPDATE SET name = excluded.name, email = excluded.email').bind(crypto.randomUUID(), c.google, c.name, c.email, now).run();
  const u = await env.DB.prepare('SELECT id, data, rev FROM users WHERE google = ?').bind(c.google).first();
  await env.DB.prepare('INSERT INTO sessions VALUES (?, ?, ?)').bind(await hash(token), u.id, now + STAY).run();
  // The app uses this number only to notice that another person signed in on the same phone
  return say(200, { token, id: (await hash('person ' + c.google)).slice(0, 22), name: c.name, email: c.email, rev: u.rev, data: u.data ? JSON.parse(u.data) : null });
}

/** Answers the account addresses. Gives null for any other address. */
export async function accounts(req, url, env, say, known) {
  const p = req.method + ' ' + url.pathname;
  if (!['GET /in', 'GET /back', 'POST /session', 'GET /data', 'PUT /data', 'POST /out', 'DELETE /account'].includes(p)) return null;
  if (!ready(env)) return say(503, { error: 'off' });
  if (p === 'GET /in') return start(url, env);
  if (p === 'GET /back') return back(url, env);
  if (!known) return say(403, { error: 'page' });
  let body = null;
  if (p === 'POST /session' || p === 'PUT /data') { const t = await req.text(); try { body = t.length <= MOST * 2 ? JSON.parse(t) : null; } catch { /* not ours */ } if (!body) return say(400, { error: 'data' }); }
  if (p === 'POST /session') return session(body, env, say);
  // From here on the phone must show its key
  const token = (req.headers.get('Authorization') || '').replace(/^Bearer /, ''), now = Date.now(), key = TOKEN.test(token) ? await hash(token) : '';
  const s = key && await env.DB.prepare('SELECT s.till, u.id, u.data, u.rev, u.day, u.saves FROM sessions s JOIN users u ON u.id = s.user WHERE s.key = ? AND s.till > ?').bind(key, now).first();
  if (!s) return say(401, { error: 'signin' });
  if (p === 'POST /out') { await env.DB.prepare('DELETE FROM sessions WHERE key = ?').bind(key).run(); return say(200, { ok: true }); }
  if (p === 'DELETE /account') { await env.DB.batch([env.DB.prepare('DELETE FROM sessions WHERE user = ?').bind(s.id), env.DB.prepare('DELETE FROM users WHERE id = ?').bind(s.id)]); return say(200, { ok: true }); }
  if (p === 'GET /data') {
    // A phone in use stays signed in
    if (s.till < now + STAY - 7 * DAY) await env.DB.prepare('UPDATE sessions SET till = ? WHERE key = ?').bind(now + STAY, key).run();
    return say(200, { rev: s.rev, data: s.data ? JSON.parse(s.data) : null });
  }
  const data = tidy(body.data), day = Math.floor(now / DAY); if (!data || !Number.isInteger(body.rev)) return say(400, { error: 'data' });
  if (s.day === day && s.saves >= SAVES) return say(429, { error: 'many' });
  // Saved only if nobody saved in between. Otherwise the phone gets the newer things, joins them with its own and tries again
  const r = await env.DB.prepare('UPDATE users SET data = ?1, rev = rev + 1, saves = CASE WHEN day = ?2 THEN saves + 1 ELSE 1 END, day = ?2 WHERE id = ?3 AND rev = ?4 RETURNING rev').bind(data, day, s.id, body.rev).first();
  if (r) return say(200, { rev: r.rev });
  const u = await env.DB.prepare('SELECT data, rev FROM users WHERE id = ?').bind(s.id).first();
  return u ? say(409, { rev: u.rev, data: u.data ? JSON.parse(u.data) : null }) : say(401, { error: 'signin' });
}
