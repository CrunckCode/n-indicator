// Live buses and NJ Transit laid over the timetable, with pretend feeds in the real format: node t_livebus.mjs
import { createRequire } from 'node:module'; import fs from 'node:fs'; import { siri, feed } from './fakefeeds.mjs'; import { visits } from '../server/feeds.js';
const need = createRequire(import.meta.url), T_ = need('../docs/router.js'), L = need('../docs/live.js'), B = need('../docs/bus.js'); globalThis.Timetable = T_; globalThis.Buses = B;
let bad = 0; const ok = (n, v, x = '') => { if (!v) bad++; console.log(v ? 'ok  ' : 'FAIL', n, v ? '' : x); }, read = f => JSON.parse(fs.readFileSync('../docs/' + f));
const T = new T_(read('timetable.json')), b = new B(read('bus.json')), hol = T.meta.hol, day = '2026-12-29', zero = Date.parse(day + 'T05:00:00Z') / 1000, now = 9 * 60;
// Every fifth stop of the MTA: pretend that each bus in the next hour is late by some minutes, as the feed would say it
let n = 0, wrong = 0, twice = 0, lost = 0;
for (let s = 0; s < b.stops.length; s += 5) {
  if (!b.stops[s].id) continue; b.live = null; const print = b.board(s, day, now - 20, 80, hol).filter(x => !x.p.r.nj); if (!print.length) continue;
  const late = print.map((x, i) => (i * 7 + s) % 23 - 2), v = visits(siri(zero + now * 60, String(b.stops[s].id), print.map((x, i) => ({ line: x.p.r.b, dir: x.p.dir, aim: zero + x.dep * 60 + 30, exp: zero + (x.dep + late[i]) * 60 + 40 }))));
  b.lay(day, zero, new Map([[s, v.l]]), hol); const got = b.board(s, day, now - 60, 200, hol).filter(x => x.live); n += print.length;
  if (got.length > print.length) twice++; if (got.length < print.length) lost++;
  // The same buses, whatever the order: line, direction and live time
  const k = l => l.map(x => x.join('|')).sort().join(); if (k(got.map(x => [x.p.r.i, x.p.dir, x.dep])) !== k(print.map((x, i) => [x.p.r.i, x.p.dir, x.dep + late[i]]))) wrong++;
}
ok(`${n} live buses found their printed bus`, !wrong && !twice && !lost, JSON.stringify({ wrong, twice, lost }));
// One line, followed along its stops
b.live = null; const r = b.routes.find(x => x.b === 'M15').i, p = b.pats.filter(x => x.r.i === r).sort((x, y) => y.t.length - x.t.length)[0], i = 5, j = 20, s = p.s[i], z = p.s[j], one = b.board(s, day, now, 200, hol).find(x => x.p === p), V = (o, stop = s) => visits(siri(zero + now * 60, '1', [{ line: 'M15', dir: p.dir, ...o }])).l;
const ride = () => b.runs(p, day, hol).map(x => b.ride(p, x, i, j)).filter(x => x.live);
b.lay(day, zero, new Map([[s, V({ aim: zero + one.dep * 60, exp: zero + (one.dep + 9) * 60 })]]), hol); let q = ride(); ok('9 minutes late, also at the later stop', q.length === 1 && q[0].dep === one.dep + 9 && q[0].plan === one.dep && q[0].arr - q[0].dep === B.rel(p, one.k)[j] - B.rel(p, one.k)[i], JSON.stringify(q.map(x => [x.dep, x.plan, x.arr])));
ok('the printed one is gone', !b.board(s, day, now, 200, hol).some(x => x.p === p && x.dep === one.dep && !x.live));
const two = V({ aim: zero + (one.dep + 15) * 60, exp: zero + (one.dep + 30) * 60 }); b.lay(day, zero, new Map([[s, V({ aim: zero + one.dep * 60, exp: zero + (one.dep + 9) * 60 })], [z, two]]), hol); q = ride(); ok('the same bus at two stops is one bus', q.length === 1 && q[0].arr === one.dep + 30, JSON.stringify(q.map(x => [x.dep, x.arr])));
const all = b.board(s, day, now, 200, hol).length; b.lay(day, zero, new Map([[s, V({ exp: zero + (one.dep + 4) * 60 })]]), hol); q = ride(); ok('without a printed time: live, not called late, not twice', b.board(s, day, now, 200, hol).filter(x => x.live).length === 1 && b.board(s, day, now, 200, hol).find(x => x.live).plan === null && Math.abs(b.board(s, day, now, 200, hol).length - all) <= 1);
b.lay(day, zero, new Map([[s, V({ exp: zero + 27 * 3600 + 120 })]]), hol); ok('an extra bus shows', b.board(s, day, 26 * 60, 200, hol).some(x => x.live && x.plan === null));
b.lay(day, zero, new Map([[s, V({ line: 'M999', exp: zero + now * 60 + 60 })]]), hol); ok('an unknown line is left out', !b.board(s, day, now, 200, hol).some(x => x.live));
b.lay('2026-12-30', zero + 86400, new Map([[s, V({ exp: zero + now * 60 + 60 })]]), hol); ok('another day stays printed', !b.board(s, day, now, 200, hol).some(x => x.live)); b.lay(day, zero, new Map(), hol); ok('back to printed', b.live === null);

// NJ Transit: every train that runs at 9 am, some late, one canceled, one with a delay only, one with a far off time
const at = { day, s: 9 * 3600 }, unix = zero + at.s, net = T.net(day), run = []; T.lines.forEach((l, i) => { if (T.routes[l.r].s === 'njt') for (const t of net[i]) if (t.num && t.b < at.s && t.b + t.rel.at(-1) > at.s) run.push([l, t]); });
const uniq = [...new Map(run.map(x => [x[1].num, x])).values()], RAW = { nj26326: '42545', nj38187: '38174' }, raw = s => RAW[s] || s.slice(2);
const V2 = new L(T, {}), mixed = trips => { V2.rail.njt = L.parse(feed(unix, trips)); const X = V2.mix(at, unix), x = X.net(day), out = new Map(); X.lines.forEach((l, i) => { for (const t of x[i]) if (l.r.startsWith('njR') && t.num) out.set(t.num, [...(out.get(t.num) || []), [l, t]]); }); return out; };
const trip = (l, t, late, more = {}) => ({ id: String(t.num), trip: 'x' + t.num, date: '20261229', stops: l.s.map((s, i) => [s, i]).filter(([, i]) => t.b + t.rel[i] + late * 60 > at.s).map(([s, i]) => [raw(s), unix - at.s + t.b + t.rel[i] + late * 60, late * 60]), ...more });
let m = mixed(uniq.map(([l, t], k) => trip(l, t, k % 14))); const right = uniq.filter(([l, t], k) => { const g = m.get(t.num).filter(x => x[1].live); if (g.length !== 1) return false; const [L2, t2] = g[0], a = L2.s.at(-1), e = L.state({ trip: t2, from: a, dep: t2.b + t2.rel.at(-1) }); return e && e.late === k % 14; }); ok(`${uniq.length} NJ Transit trains, each once and with the right delay`, right.length === uniq.length && uniq.length > 30, right.length);
const [l0, t0] = uniq.find(([l, t]) => trip(l, t, 0).stops.length > 5), g = (x, k = t0.num) => (x.get(k) || []).filter(y => y[1].live);
m = mixed([{ ...trip(l0, t0, 5), state: 3 }]); ok('a canceled train is gone', !(m.get(t0.num) || []).some(y => y[1].b === t0.b));
m = mixed([{ ...trip(l0, t0, 0), stops: [[raw(l0.s.at(-1)), 0, 720], [raw(l0.s.at(-2)), 0, 660]] }]); ok('a delay without a time', g(m).length === 1 && Math.round(g(m)[0][1].b + g(m)[0][1].rel.at(-1) - t0.b - t0.rel.at(-1)) === 720, JSON.stringify(g(m)[0]?.[1]));
m = mixed([{ ...trip(l0, t0, 0), stops: [[raw(l0.s.at(-1)), 0, -180], [raw(l0.s.at(-2)), 0, -180]] }]); ok('early trains: a delay below zero', g(m).length === 1 && Math.round(g(m)[0][1].b + g(m)[0][1].rel.at(-1) - t0.b - t0.rel.at(-1)) === -180);
m = mixed([trip(l0, t0, 600)]); ok('a time that is far off is not believed', !g(m).length && m.get(t0.num).length); m = mixed([{ ...trip(l0, t0, 3), id: '99999' }]); ok('an unknown number is not shown as live', ![...m.values()].flat().some(y => y[1].live));
m = mixed([{ ...trip(l0, t0, 3), stops: trip(l0, t0, 3).stops.map((x, k) => k === 1 ? [x[0], x[1], x[2], false, '4'] : x) }]); ok('track', Object.values(g(m)[0][1].track).join() === '4', JSON.stringify(g(m)[0]?.[1].track));
V2.rail.njt.t = unix - 400; const old = V2.mix(at, unix); ok('an old feed is not live', !old.live.count);
console.log('bad', bad); process.exitCode = bad ? 1 : 0;
