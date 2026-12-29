// Tests live buses and NJ Transit on the server, with a pretend MTA and NJ Transit: node test-feeds.mjs
import { Miniflare, Response } from 'miniflare';
import { siri, pb, feed } from '../tools/fakefeeds.mjs';
let bad = 0; const ok = (n, v, x = '') => { if (!v) bad++; console.log(v ? 'ok  ' : 'FAIL', n, v ? '' : x); };
const G = { mta: [], tokens: 0, trips: 0, good: 'T1', mode: '' }, now = Math.floor(Date.now() / 1000);
const rail = feed(now, [{ id: '3829', trip: 't1', route: '9', stops: [['105', now + 600]] }]), bus = feed(now, [{ id: 'a', trip: 'b1', route: '40', stops: [['1', now + 60]] }, { id: 'b', trip: 'b2', route: '1', stops: [['2', now + 90]] }, { id: 'c', trip: 'b3', route: '400', stops: [['3', now + 90]] }]);
const make = bindings => new Miniflare({ modules: true, modulesRules: [{ type: 'ESModule', include: ['**/*.js'] }], scriptPath: 'worker.js', compatibilityDate: '2026-08-01', bindings, durableObjects: { REPORTS: { className: 'Reports', useSQLite: true } },
  outboundService: async r => {
    const u = new URL(r.url);
    if (u.host === 'bustime.mta.info') { G.mta.push(u); const s = u.searchParams.get('MonitoringRef'); if (s === '999999') return new Response('{"Siri":{"ServiceDelivery":{"StopMonitoringDelivery":[{"ErrorCondition":{"Description":"no such stop"}}]}}}'); if (s === '888888') return new Response('no, KEY-SECRET', { status: 403 }); return new Response(JSON.stringify(siri(now, s, [{ line: 'M15-SBS', dir: 1, aim: now + 300, exp: now + 420 }, { line: 'M15', dir: 1, aim: now + 500 }, { line: 'M9', dir: 0, aim: now + 500, exp: now + 510, dark: true }]))); }
    if (/getToken|authenticateUser/.test(u.pathname)) { G.tokens++; const f = await r.formData(); return new Response(JSON.stringify(f.get('username') === 'me' && f.get('password') === 'NJ-SECRET' && G.mode !== 'nologin' ? { Authenticated: 'True', UserToken: G.good } : { Authenticated: 'False', UserToken: '' })); }
    if (/getTripUpdates/.test(u.pathname)) { G.trips++; const t = (await r.formData()).get('token'); if (t !== G.good) return new Response('"Invalid token."'); return new Response(u.host.startsWith('pcs') ? bus : rail); }
    return new Response('{}');
  } });
const get = async (m, p, ip = '1.1.1.1') => { const r = await m.dispatchFetch('http://x' + p, { headers: { Origin: 'https://crunckcode.github.io', 'CF-Connecting-IP': ip } }), b = Buffer.from(await r.arrayBuffer()); let j = null; try { j = JSON.parse(b); } catch { /* a feed */ } return { s: r.status, b, j, cors: r.headers.get('access-control-allow-origin') }; };
let m = make({}); ok('off without keys', (await get(m, '/bus?s=308214')).s === 503 && (await get(m, '/njt/rail')).s === 503); await m.dispose();
m = make({ MTA_BUS_KEY: 'KEY-SECRET', NJT_USER: 'me', NJT_PASS: 'NJ-SECRET' });
let r = await get(m, '/bus?s=308214,308215'); ok('two stops', r.s === 200 && Object.keys(r.j.stops).length === 2 && r.cors, JSON.stringify(r.j));
ok('only buses with a live time', JSON.stringify(r.j.stops['308214'].l.map(x => x.slice(0, 4))) === JSON.stringify([['M15-SBS', 1, now + 300, now + 420]]), JSON.stringify(r.j.stops['308214']));
ok('the key goes to the MTA only', G.mta[0].searchParams.get('key') === 'KEY-SECRET' && !r.b.includes('KEY-SECRET'));
await get(m, '/bus?s=308214'); ok('a stop is asked once in 25 seconds', G.mta.length === 2, G.mta.length);
r = await get(m, '/bus?s=308214,999999,888888'); ok('a broken stop does not spoil the others', r.s === 200 && r.j.stops['999999'] === null && r.j.stops['888888'] === null && r.j.stops['308214'], JSON.stringify(r.j)); ok('no key in an error', !r.b.includes('SECRET'));
r = await get(m, '/bus?s=888888'); ok('all broken says so', r.s === 502 && !r.b.includes('SECRET'));
for (const q of ['', '?s=', '?s=abc', '?s=12345', '?s=308214%26key=1', '?s=' + Array.from({ length: 11 }, (_, i) => 300000 + i)]) ok('refused: ' + q.slice(0, 24), (await get(m, '/bus' + q)).s === 400);
let last; for (let i = 0; i < 12; i++) last = await get(m, '/bus?s=' + Array.from({ length: 10 }, (_, k) => 400000 + i * 10 + k), '7.7.7.7'); ok('a flood is stopped', last.s === 429); ok('others go on', (await get(m, '/bus?s=308214', '8.8.8.8')).s === 200);
r = await get(m, '/njt/rail'); ok('NJ Transit trains pass through', r.s === 200 && r.b.equals(Buffer.from(rail)) && r.cors); await get(m, '/njt/rail'); ok('one token, one question', G.tokens === 1 && G.trips === 1, JSON.stringify(G));
r = await get(m, '/njt/bus?r=40'); ok('only the lines asked for', r.b.includes('b1') && !r.b.includes('b2') && !r.b.includes('b3') && r.b[0] === 10); r = await get(m, '/njt/bus?r=40,400'); ok('two lines', r.b.includes('b1') && r.b.includes('b3') && !r.b.includes('b2')); ok('the bus feed is asked once', G.trips === 2, G.trips);
ok('refused: no lines', (await get(m, '/njt/bus')).s === 400); await m.dispose();
// A wrong password must not use up the 10 tokens of the day
G.mode = 'nologin'; G.tokens = 0; m = make({ NJT_USER: 'me', NJT_PASS: 'NJ-SECRET' }); for (let i = 0; i < 5; i++) r = await get(m, '/njt/rail'); ok('no login: says so, asks once', r.s === 502 && G.tokens === 1 && !r.b.includes('SECRET'), G.tokens); await m.dispose(); G.mode = '';
// The token stops working: a new one is asked for, but not within a minute of the last one
G.tokens = 0; m = make({ NJT_USER: 'me', NJT_PASS: 'NJ-SECRET' }); await get(m, '/njt/rail'); G.good = 'T2'; const ns = await m.getDurableObjectNamespace('REPORTS'), st = ns.get(ns.idFromName('all')); ok('the same token while it works', await st.token('rail') === 'T1'); ok('not again within a minute', await st.token('rail', 'T1') === '' && G.tokens === 1, G.tokens); await m.dispose();
console.log('bad', bad); process.exitCode = bad ? 1 : 0;
