// A pretend Google and a database for the tests. Nothing here runs on the real server.
import { Miniflare, Response } from 'miniflare';
import { readFileSync, readdirSync } from 'node:fs';
const here = new URL('.', import.meta.url).pathname, b64 = s => Buffer.from(s).toString('base64url');
/** The whole server with accounts on. g: what the pretend Google answers: { sub, email, and anything to spoil } */
export const accountServer = async (g, more = {}, port) => {
  const m = new Miniflare({
    modules: true, modulesRules: [{ type: 'ESModule', include: ['**/*.js'] }], scriptPath: here + 'worker.js', modulesRoot: here, compatibilityDate: '2026-08-01', ...(port ? { port } : {}),
    durableObjects: { REPORTS: { className: 'Reports', useSQLite: true } }, d1Databases: { DB: 'accounts' }, bindings: { GOOGLE_ID: 'our-app', GOOGLE_SECRET: 'not a real secret', MAIL_URL: 'https://script.google.com/macros/s/test/exec', MAIL_KEY: 'mail key', ...more },
    outboundService: async r => {
      if (r.url.startsWith('https://script.google.com/')) { const b = JSON.parse(await r.text()); (g.mails ||= []).push(b); return new Response(JSON.stringify({ ok: !g.mailDown }), { headers: { 'Content-Type': 'application/json' } }); }
      if (!r.url.startsWith('https://oauth2.googleapis.com/token')) return new Response('{"results":[]}');
      const q = new URLSearchParams(await r.text()); g.asked = Object.fromEntries(q); if (g.down) return new Response('no', { status: 500 });
      const [sub, email, nonce] = JSON.parse(Buffer.from(q.get('code'), 'base64url')); return new Response(JSON.stringify({ id_token: ['h', b64(JSON.stringify({ iss: 'https://accounts.google.com', aud: 'our-app', exp: Date.now() / 1000 + 3600, sub, email, name: 'Rider ' + sub, nonce, ...g.spoil })), 's'].join('.') }));
    },
  });
  const db = await m.getD1Database('DB'), sql = readdirSync(here + 'migrations').sort().map(f => readFileSync(here + 'migrations/' + f, 'utf8')).join('\n').replace(/--.*$/gm, '');
  for (const s of sql.split(';')) if (s.trim()) await db.prepare(s).run();
  return { m, db };
};
/** The code Google would give for this person */
export const googleCode = (sub, email, nonce) => b64(JSON.stringify([sub, email, nonce]));
