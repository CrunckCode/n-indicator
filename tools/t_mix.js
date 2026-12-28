// Bus and train together: many random trips. Every bus and train must be a real run, in the right order, with time to change.
global.Timetable = require('../docs/router.js'); global.Buses = require('../docs/bus.js'); const Mix = require('../docs/mix.js'), rows = require('../docs/timetable.json');
const T = new Timetable(rows), B = new Buses(require('../docs/bus.json')); let t0 = Date.now(); const M = new Mix(T, B); console.log('ready in', Date.now() - t0, 'ms');
const hol = T.meta.hol, city = new Set(['sub', 'path']), tm = s => `${Math.floor(s / 3600)}:${String(Math.floor(s / 60) % 60).padStart(2, '0')}`, LAND = Timetable.LAND;
const show = o => [`${tm(o.start)}-${tm(o.end)}`, o.first.bus ? `walk ${o.first.w}, bus ${o.first.bus.p.r.b} ${B.stops[o.first.bus.p.s[o.first.bus.i]].n} ${tm(o.first.bus.dep * 60)} > ${B.stops[o.first.bus.p.s[o.first.bus.j]].n} ${tm(o.first.bus.arr * 60)}, walk ${o.first.w1}` : `walk ${o.first.w}`, ...o.j.legs.filter(l => l.trip).map(l => `${T.routes[l.r].b} ${T.stops[l.from].n} ${tm(l.dep)} > ${T.stops[l.to].n} ${tm(l.arr)}`), o.last.bus ? `walk ${o.last.w0}, bus ${o.last.bus.p.r.b} ${B.stops[o.last.bus.p.s[o.last.bus.i]].n} ${tm(o.last.bus.dep * 60)} > ${B.stops[o.last.bus.p.s[o.last.bus.j]].n} ${tm(o.last.bus.arr * 60)}, walk ${o.last.w}` : `walk ${o.last.w}`].join(' | ');
const at = (id) => { const l = T.places[id].stops, q = l.map(s => T.stops[s]); return { stops: l, y: q.reduce((n, s) => n + s.y, 0) / q.length, x: q.reduce((n, s) => n + s.x, 0) / q.length }; };
const H = at(T.stops.PHAR.c), pts = { LaGuardiaC: { y: 40.7700, x: -73.8630 }, EWR_B: { y: 40.6905, x: -74.1770 }, Kearny: { y: 40.7680, x: -74.1450 }, RedHook: { y: 40.6750, x: -74.0110 }, FreshMeadows: { y: 40.7400, x: -73.7890 } };
for (const [n, p] of Object.entries(pts)) { t0 = Date.now(); const l = M.find(T, '2027-01-05', H, p, 9 * 3600, hol, city); console.log('Harrison to', n, Date.now() - t0 + 'ms'); l.forEach(o => console.log('  ', show(o))); }
let s = 11; const r = n => (s = (s * 48271) % 2147483647) % n; let n = 0, bad = 0, none = 0, ms = 0, mx = 0; const why = {}; const no = (k, o) => { bad++; why[k] = (why[k] || 0) + 1; if (why[k] < 3) console.log('FAIL', k, show(o)); };
for (let i = 0; i < +(process.argv[2] || 300); i++) {
  const a = B.stops[r(B.stops.length)], b = B.stops[r(B.stops.length)], day = ['2026-12-29', '2027-01-01', '2027-01-09', '2027-01-10'][i % 4], t = r(86400), q = Date.now(), l = M.find(T, day, a, b, t, hol, i % 3 ? city : LAND), w = Date.now() - q; ms += w; mx = Math.max(mx, w); if (!l.length) none++;
  for (const o of l) { n++;
    if (o.start < t - 60 || o.end <= o.start) no('order', o); if (!o.buses || !o.j.trains) no('no bus or no train', o);
    const L = o.j.legs.filter(x => x.trip), F = L[0], Z = L.at(-1), pre = o.j.legs.slice(0, o.j.legs.indexOf(F)).reduce((k, x) => k + x.walk, 0);
    for (const u of [o.first.bus, o.last.bus]) if (u) { const e = Buses.rel(u.p, u.k); if (u.b + e[u.i] !== u.dep || u.b + e[u.j] !== u.arr || u.j <= u.i || !B.on(u.p, u.i) || !B.off(u.p, u.j) || !B.runs(u.p, day, hol).some(x => x[0] === u.b && x[1] === u.k)) no('not a real bus', o); }
    if (o.first.bus && (o.first.bus.arr + o.first.w1) * 60 + pre > F.dep) no('train missed', o); if (o.last.bus && (o.last.bus.dep - o.last.w0) * 60 < Z.arr) no('bus missed', o);
    if (Math.abs((o.last.bus ? (o.last.bus.arr + o.last.w) * 60 : 0) - o.end) > 60 && o.last.bus) no('end', o);
    let c = 0; for (const x of o.j.legs) { if (x.trip) { if (x.dep < c) no('train order', o); c = x.arr; if (!city.has(T.sys(x.r)) && i % 3) no('dear train', o); } else c += c ? x.walk : 0; }
  } }
console.log({ trips: n, none, bad, why, average: Math.round(ms / +(process.argv[2] || 300)), slowest: mx }); process.exitCode = bad ? 1 : 0;
