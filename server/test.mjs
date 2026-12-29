// Tests the server without the internet: npm install --no-save miniflare@4, then node test.mjs
import { Miniflare, Response } from 'miniflare';
let bad = 0, feed = 200, asked = 0;
const ok = (n, v, x = '') => { if (!v) bad++; console.log(v ? 'ok  ' : 'FAIL', n, x); };
const make = MINUTE_MS => new Miniflare({
  modules: true, modulesRules: [{ type: 'ESModule', include: ['**/*.js'] }], scriptPath: 'worker.js', compatibilityDate: '2026-08-01', bindings: MINUTE_MS ? { MINUTE_MS } : {},
  durableObjects: { REPORTS: { className: 'Reports', useSQLite: true } },
  outboundService: r => { asked++; return new Response(r.url.includes('ridepath') ? '{"results":[]}' : '{"data":[]}', { status: feed }); },
});
const PAGE = 'https://crunckcode.github.io';
const tools = m => ({
  get: async p => { const r = await m.dispatchFetch('http://x' + p, { headers: { Origin: PAGE } }); return { s: r.status, h: r.headers, b: await r.json() }; },
  send: async (ip, body, origin = PAGE) => { const r = await m.dispatchFetch('http://x/report', { method: 'POST', headers: { ...(origin ? { Origin: origin } : {}), 'CF-Connecting-IP': ip }, body: typeof body === 'string' ? body : JSON.stringify(body) }); return r.status; },
});
let m = make('2000'), { get, send } = tools(m);
const crowd = { place: '127', kind: 'crowd', over: false }, shut = { place: 'PHAR', kind: 'closed', spot: '40.73927,-74.15523', over: false }, list = async () => (await get('/reports')).b.list;
ok('empty at first', (await list()).length === 0);
ok('one report is taken', await send('1.1.1.1', crowd) === 200); ok('one person is not enough', (await list()).length === 0);
await send('1.1.1.1', crowd); ok('the same person twice is one', (await list()).length === 0);
await send('2001:db8:1:2::5', shut); await send('2001:db8:1:2:ffff::9', shut); ok('one IPv6 home is one person', (await list()).length === 0);
await send('2.2.2.2', crowd); let l = await list(); ok('two people show it', l.length === 1 && l[0].people === 2 && l[0].place === '127' && l[0].ago === 0, JSON.stringify(l));
await send('2.2.2.2', shut); l = await list(); ok('closed entrance keeps its spot', l.find(x => x.kind === 'closed')?.spot === shut.spot);
ok('nothing about people is given out', Object.keys(l[0]).every(k => ['place', 'kind', 'spot', 'people', 'ago'].includes(k)));
await send('3.3.3.3', { ...crowd, over: true }); ok('one "over" against two is not enough', (await list()).some(x => x.kind === 'crowd'));
await send('4.4.4.4', { ...crowd, over: true }); ok('two "over" against two hides it', !(await list()).some(x => x.kind === 'crowd'));
const wc = { place: 'c71f1d39e', kind: 'wcshut', over: false }; await send('1.1.1.1', wc); ok('one person is not enough for a toilet', !(await list()).some(x => x.kind === 'wcshut')); await send('2.2.2.2', wc); ok('two people: the toilet is closed', (await list()).some(x => x.kind === 'wcshut' && x.place === wc.place)); await send('3.3.3.3', { ...wc, over: true }); await send('4.4.4.4', { ...wc, over: true }); ok('two say it is open', !(await list()).some(x => x.kind === 'wcshut'));
await send('3.3.3.3', { ...wc, kind: 'wcgone' }); await send('4.4.4.4', { ...wc, kind: 'wcgone' }); ok('two cannot find it', (await list()).some(x => x.kind === 'wcgone'));
for (const [n, b] of Object.entries({ text: 'hello', empty: '', nul: 'null', list: '[]', kind: { ...crowd, kind: 'fire' }, proto: { ...crowd, kind: 'constructor' }, words: { ...crowd, place: 'a bad word' }, html: { ...crowd, place: '<b>' }, spot: { ...crowd, spot: shut.spot }, nospot: { ...shut, spot: undefined }, badspot: { ...shut, spot: '1,2' }, over: { ...crowd, over: 'x' }, long: JSON.stringify({ ...crowd, x: 'y'.repeat(400) }), sql: { ...crowd, place: "1';DROP" } })) ok('refused: ' + n, await send('5.5.5.5', b) === 400);
ok('other pages may not report', await send('6.6.6.6', crowd, 'https://example.com') === 403 && await send('6.6.6.6', crowd, '') === 403);
let last; for (let i = 0; i < 13; i++) last = await send('7.7.7.7', { ...crowd, place: 'A' + i }); ok('a flood is stopped', last === 429);
await m.dispose();
// Time runs a thousand times faster here: a minute takes 60 ms
m = make('60'); ({ get, send } = tools(m)); await send('1.1.1.1', crowd); await send('2.2.2.2', crowd); await send('1.1.1.1', shut); await send('2.2.2.2', shut); ok('both shown', (await list()).length === 2);
await new Promise(r => setTimeout(r, 2200)); l = await list(); ok('crowding ends after 30 minutes, closed stays', l.length === 1 && l[0].kind === 'closed', JSON.stringify(l)); await m.dispose();
m = make(); ({ get, send } = tools(m)); let r = await get('/path'); ok('PATH times pass through', r.s === 200 && Array.isArray(r.b.results) && r.h.get('access-control-allow-origin') === PAGE);
await get('/path'); await get('/path'); ok('PATH is asked once in 15 seconds', asked === 1, asked); feed = 500; r = await get('/news'); ok('a broken feed says so', r.s === 502);
ok('unknown address', (await get('/anything')).s === 404); r = await m.dispatchFetch('http://x/report', { method: 'OPTIONS', headers: { Origin: PAGE } }); ok('browser check', r.status === 204 && r.headers.get('access-control-allow-origin') === PAGE); await m.dispose();
console.log('bad', bad); process.exitCode = bad ? 1 : 0;
