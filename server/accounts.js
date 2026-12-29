// Accounts for N-Indicator: "Continue with Google" or a code by email, and one row of saved things for each person.
//
//   GET  /in?app=web|android&lock=…   sends the browser to Google
//   GET  /back                        Google sends the browser here; we send it on to the app with a code that works once
//   POST /session {code, key}         the app trades the code for its own key ("token")
//   POST /mail {email, lock, lang}    sends a code of six digits by email, through mail.gs
//   POST /mail/check {email, code, key}   the right code logs in, like /session
//   GET  /data, PUT /data             reads and saves the person's things
//   POST /out                         signs this phone out
//   DELETE /account                   deletes the person and everything saved
//
// The app makes a secret (key) before it opens the browser and sends only its fingerprint (lock). A code stolen on
// the way is useless without the key, and nobody can be signed in to another person's account by a link.
// Passwords never come here. We keep the name and email Google gives, the saved things, and nothing about where people have been.
// One person has one account, whichever way they log in: both ways prove the same email address.
// Rider reports know nothing of accounts: the app never sends the token with them.

const DAY = 864e5, STAY = 180 * DAY, CODE = 5 * 6e4, STATE = 15 * 6e4, MOST = 20000, SAVES = 400;
const KEYS = ['saved', 'home', 'work', 'lang', 'theme', 'voice', 'step', 'walk0'];
const text = new TextEncoder(), b64 = b => btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const open = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
const random = () => b64(crypto.getRandomValues(new Uint8Array(32)));
export const hash = async s => b64(await crypto.subtle.digest('SHA-256', text.encode(s)));
const TOKEN = /^[A-Za-z0-9_-]{43}$/, MAIL = /^[^\s@,;<>"'()\\]{1,64}@[a-z0-9-]+(\.[a-z0-9-]+)+$/;
// A code lives 10 minutes and allows 5 tries. In a day: 6 codes to one address, and 95 in all, because Gmail stops at 100.
const MAIL_LIFE = 10 * 6e4, MAIL_TRIES = 5, MAIL_EACH = 6, MAIL_ALL = 95, MAIL_NET = 8;
export const mailReady = env => ready(env) && /^https:\/\/script\.google\.com\//.test(env.MAIL_URL || '') && !!env.MAIL_KEY;

export const ready = env => !!(env.DB && env.GOOGLE_ID && env.GOOGLE_SECRET);

// What we remember while the person is at Google travels with them, signed, so an unfinished sign in leaves nothing here
const signer = (env, use = 'state') => crypto.subtle.importKey('raw', text.encode(`n-indicator ${use} ` + env.GOOGLE_SECRET), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign', 'verify']);
const seal = async (env, v) => { const p = b64(text.encode(JSON.stringify(v))); return p + '.' + b64(await crypto.subtle.sign('HMAC', await signer(env), text.encode(p))); };
// A fingerprint that nobody can work out by trying all codes or addresses, without our secret
const print = async (env, s) => b64(await crypto.subtle.sign('HMAC', await signer(env, 'mail'), text.encode(s)));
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
  return page(code === 'no' ? 'You are not logged in' : 'You are logged in', `<p>Go back to the app to continue.</p><a href="${link}">Open N-Indicator</a>`,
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
    env.DB.prepare('INSERT INTO codes VALUES (?, ?, ?, ?, ?, ?)').bind(await hash(mine), who.sub, short(who.name), who.email_verified === false ? '' : short(who.email), s.lock, now + CODE),
  ]);
  return home(env, s.app, mine);
}

async function session(b, env, say) {
  if (!b || typeof b.code !== 'string' || !TOKEN.test(b.code) || typeof b.key !== 'string' || !TOKEN.test(b.key)) return say(400, { error: 'code' });
  const now = Date.now(), c = await env.DB.prepare('DELETE FROM codes WHERE code = ? RETURNING *').bind(await hash(b.code)).first();
  if (!c || c.till < now || c.lock !== await hash(b.key)) return say(403, { error: 'code' });
  const mail = c.email.toLowerCase() || null;
  // Someone who logged in by email before, with the same address, gets that account and not a second one
  if (mail) await env.DB.prepare("UPDATE users SET google = ?1 WHERE mail = ?2 AND google = 'mail:' || ?2 AND NOT EXISTS (SELECT 1 FROM users WHERE google = ?1)").bind(c.google, mail).run();
  await env.DB.prepare('INSERT INTO users (id, google, name, email, made) VALUES (?, ?, ?, ?, ?) ON CONFLICT (google) DO UPDATE SET name = excluded.name, email = excluded.email').bind(crypto.randomUUID(), c.google, c.name, c.email, now).run();
  if (mail) await env.DB.prepare('UPDATE users SET mail = ?1 WHERE google = ?2 AND mail IS NOT ?1 AND NOT EXISTS (SELECT 1 FROM users WHERE mail = ?1)').bind(mail, c.google).run();
  return enter(env, say, await env.DB.prepare('SELECT * FROM users WHERE google = ?').bind(c.google).first(), now);
}

/** Logs one phone in to this account */
async function enter(env, say, u, now) {
  const token = random();
  await env.DB.prepare('INSERT INTO sessions VALUES (?, ?, ?)').bind(await hash(token), u.id, now + STAY).run();
  // The app uses this number only to notice that another person signed in on the same phone
  return say(200, { token, id: (await hash('person ' + u.google)).slice(0, 22), name: u.name, email: u.email, rev: u.rev, data: u.data ? JSON.parse(u.data) : null });
}

const address = x => { const m = typeof x === 'string' ? x.trim().toLowerCase() : ''; return m.length < 200 && MAIL.test(m) ? m : ''; };
async function sendCode(b, env, say, may) {
  if (!mailReady(env)) return say(503, { error: 'off' }); const mail = address(b.email), now = Date.now(); if (!mail || typeof b.lock !== 'string' || !TOKEN.test(b.lock)) return say(400, { error: 'email' });
  if (!await may(MAIL_NET)) return say(429, { error: 'many' }); const who = await print(env, mail), id = random();
  await env.DB.prepare('DELETE FROM mails WHERE at < ?').bind(now - DAY).run();
  const n = await env.DB.prepare('SELECT COUNT(*) every, COALESCE(SUM(who = ?), 0) mine FROM mails').bind(who).first(); if (n.mine >= MAIL_EACH) return say(429, { error: 'many' }); if (n.every >= MAIL_ALL) return say(429, { error: 'full' });
  // Six digits, each as likely as the next
  let r; do r = crypto.getRandomValues(new Uint32Array(1))[0]; while (r >= 4294e6); const code = String(r % 1e6).padStart(6, '0');
  await env.DB.prepare('INSERT INTO mails (id, who, lock, code, at) VALUES (?, ?, ?, ?, ?)').bind(id, who, b.lock, await print(env, code + id), now).run();
  try {
    const a = await fetch(env.MAIL_URL, { method: 'POST', body: JSON.stringify({ key: env.MAIL_KEY, to: mail, code, lang: ['es', 'hi', 'zh'].includes(b.lang) ? b.lang : 'en' }), signal: AbortSignal.timeout(20000) });
    if (!a.ok || (await a.json()).ok !== true) throw Error('mail');
  } catch { await env.DB.prepare('DELETE FROM mails WHERE id = ?').bind(id).run(); return say(502, { error: 'mail' }); }
  // The answer is the same whether or not there is an account, so nobody can find out who uses the app
  return say(200, { ok: true });
}
async function checkCode(b, env, say) {
  if (!ready(env)) return say(503, { error: 'off' }); const mail = address(b.email), now = Date.now(); if (!mail || typeof b.code !== 'string' || !/^\d{6}$/.test(b.code) || typeof b.key !== 'string' || !TOKEN.test(b.key)) return say(400, { error: 'code' });
  // Only the phone that asked can use the code, only the newest one, and each try is counted before it is checked
  const m = await env.DB.prepare('UPDATE mails SET tries = tries + 1 WHERE id = (SELECT id FROM mails WHERE who = ? AND lock = ? ORDER BY at DESC LIMIT 1) RETURNING *').bind(await print(env, mail), await hash(b.key)).first();
  if (!m || m.at < now - MAIL_LIFE || m.tries > MAIL_TRIES) return say(403, { error: 'old' });
  if (m.code !== await print(env, b.code + m.id)) return say(403, { error: m.tries >= MAIL_TRIES ? 'old' : 'code' });
  // Used up: it stays only to count today's emails
  if (!await env.DB.prepare("UPDATE mails SET code = '', tries = 99 WHERE id = ? AND code <> '' RETURNING id").bind(m.id).first()) return say(403, { error: 'old' });
  await env.DB.prepare("INSERT INTO users (id, google, email, mail, made) VALUES (?1, 'mail:' || ?2, ?2, ?2, ?3) ON CONFLICT DO NOTHING").bind(crypto.randomUUID(), mail, now).run();
  return enter(env, say, await env.DB.prepare('SELECT * FROM users WHERE mail = ?').bind(mail).first(), now);
}

/** Answers the account addresses. Gives null for any other address. */
export async function accounts(req, url, env, say, known, may) {
  const p = req.method + ' ' + url.pathname;
  if (!['GET /in', 'GET /back', 'POST /session', 'POST /mail', 'POST /mail/check', 'GET /data', 'PUT /data', 'POST /out', 'DELETE /account'].includes(p)) return null;
  if (!ready(env)) return say(503, { error: 'off' });
  if (p === 'GET /in') return start(url, env);
  if (p === 'GET /back') return back(url, env);
  if (!known) return say(403, { error: 'page' });
  let body = null;
  if (['POST /session', 'POST /mail', 'POST /mail/check', 'PUT /data'].includes(p)) { const t = await req.text(); try { body = t.length <= MOST * 2 ? JSON.parse(t) : null; } catch { /* not ours */ } if (!body) return say(400, { error: 'data' }); }
  if (p === 'POST /session') return session(body, env, say);
  if (p === 'POST /mail') return sendCode(body, env, say, may);
  if (p === 'POST /mail/check') return checkCode(body, env, say);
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
