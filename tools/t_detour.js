// Wrong train and Stop on the way, without screens: every way back and every stop must be made of real trains, in the right order. node t_detour.js [trips]
global.Timetable = require('../docs/router.js'); const Detour = require('../docs/detour.js'), Toilet = require('../docs/toilet.js'), Guide = require('../docs/guide.js'), T = new Timetable(require('../docs/timetable.json')), X = require('../docs/exits.json'), raw = require('../docs/shops.json'), SHOPS = raw.map(Detour.shop);
let s = 7, bad = 0; const N = +process.argv[2] || 150, r = n => (s = (s * 48271) % 2147483647) % n, no = (...x) => { if (bad++ < 12) console.log('FAIL', ...x); }, n = id => T.stops[id].n, c = id => T.stops[id].c, tm = s => `${Math.floor(s / 3600)}:${String(Math.floor(s / 60) % 60).padStart(2, '0')}`;
const DAYS = ['2027-01-05', '2027-01-09', '2027-01-10', '2027-01-01'], city = Object.values(T.places).filter(p => ['sub', 'path'].includes(p.sys)), all = Object.values(T.places).filter(p => p.sys !== 'fry');
// Known mistakes: the train, and where one must get off
const run = (at, now, line, end, day = DAYS[0]) => Detour.runs(T, day, c(at), now).find(x => x.r === line && n(x.end).includes(end)), first = (x, to, now, day = DAYS[0]) => Detour.ways(T, day, now, x, c(to), X)[0];
const NOON = 12 * 3600 + 600, says = (name, x, to, want) => { const w = x && first(x, to, NOON); if (!w || !want(w)) no(name, w && [n(w.s), w.stay, w.cross, w.j?.legs.filter(l => l.trip).map(l => l.r + ' ' + n(l.from))]); else console.log('ok  ', name, '|', w.stay ? 'stay to' : 'off at', n(w.s), tm(w.t), '|', (w.j?.legs || []).filter(l => l.trip).map(l => `${l.r} from ${n(l.from)} ${tm(l.dep)}`).join(', ')); };
says('uptown 1 for South Ferry turns back', run('127', NOON, '1', 'Van Cort'), '142', w => w.turn && w.cross !== 'out' && w.i > 0);
says('3 past 18 St: change to a local', run('127', NOON, '3', 'New Lots'), '130', w => !w.stay && ['14 St', '34 St-Penn Station'].includes(n(w.s)));
says('the right train: stay on', run('PHAR', NOON, 'PNWK', 'World') || Detour.runs(T, DAYS[0], c('PHAR'), NOON).find(x => /World/.test(n(x.end))), 'PWTC', w => w.stay);
says('PATH the wrong way: turn back at Harrison', [0, 180, 360, 540, 720, 900].flatMap(q => Detour.runs(T, DAYS[0], c('PGRV'), NOON - q, NOON)).filter(x => x.at.at(-2) > NOON + 60).find(x => /^Newark/.test(n(x.end))), 'PWTC', w => !w.stay && ['Harrison', 'Journal Square'].includes(n(w.s)));
// Random wrong trains
let ways = 0, none = 0, slow = 0, stay = 0; for (let k = 0; k < N; k++) {
  const pool = k % 4 ? city : all, a = pool[r(pool.length)], b = pool[r(pool.length)], day = DAYS[k % 4], now = 5 * 3600 + r(20 * 3600); if (a === b) continue;
  const l = Detour.runs(T, day, a.id, now); if (!l.length) continue; const x = l[r(l.length)], q = Date.now(), w = Detour.ways(T, day, now, x, b.id, X); slow = Math.max(slow, Date.now() - q); if (!w.length) { none++; continue; } ways++; const o = w[0];
  if (x.at.some((t, i) => i && t < x.at[i - 1])) no('times go back', x.r, n(x.from)); if (!T.places[a.id].stops.includes(x.from) || x.dep > now + 60 || x.dep < now - 2700) no('not a train the rider can be on', x.r);
  if (x.s[o.i] !== o.s || x.at[o.i] !== o.t || o.t < now) no('stop is not ahead', n(o.s)); if (o.stay) { stay++; if (c(o.s) !== b.id) no('stay on to the wrong place'); continue; }
  const L = o.j.legs.filter(l => l.trip); if (L[0].dep < o.t + 60) no('no time to change', n(o.s)); if (c(o.j.legs[0].from) !== c(o.s)) no('way starts elsewhere'); if (c(o.j.legs.at(-1).to) !== b.id) no('way ends elsewhere'); for (let i = 1; i < L.length; i++) if (L[i].dep < L[i - 1].arr) no('trains out of order');
  if (o.turn !== !!(o.j.legs[0].trip && L[0].from === o.s && L[0].L.d !== x.d)) no('turn'); if (w.some(z => z.score < o.score)) no('not the best');
}
console.log({ wrongTrains: ways, stay, noWay: none, slowest: slow + 'ms' });
// Stops at shops
const pack = j => j.legs.map(l => l.trip ? { r: l.r, d: l.L.d, z: l.L.d, from: l.from, to: l.to, end: l.L.s.at(-1), dep: l.dep, arr: l.arr, s: l.L.s.slice(l.i), at: l.L.s.slice(l.i).map((_, k) => l.trip.b + l.trip.rel[l.i + k]) } : { walk: l.walk, outside: l.outside, from: l.from, to: l.to });
let found = 0, empty = 0, hows = {}, sl = 0, night = 0; for (let k = 0; k < N; k++) {
  const a = city[r(city.length)], b = city[r(city.length)], day = DAYS[k % 4], now = 6 * 3600 + r(17 * 3600); if (a === b) continue; const j = T.plan(day, a.id, b.id, now); if (!j) continue;
  const dow = (new Date(day + 'T12:00:00Z').getUTCDay() + 6) % 7, o = { day, now, t0: now, start: T.stops[j.legs[0].from], dest: b.id, end: null, tail: 0, arr: j.arr, need: 600, far: 450, secs: Guide.secs, inside: c => Guide.inside(T.places[c].stops.length, T.places[c].sys), open: (x, late, m) => Toilet.state(x.h, (dow + late) % 7, m) }, legs = pack(j), q = Date.now(), { list, shut } = Detour.stops(T, legs, SHOPS, k % 2 ? 'p' : 'gc', o); sl = Math.max(sl, Date.now() - q);
  if (!list.length) { empty++; continue; } found++; if (shut.length) night++; const seen = new Set();
  for (const v of list) {
    hows[v.p.how] = (hows[v.p.how] || 0) + 1; if (seen.has(v.x.i)) no('one shop twice'); seen.add(v.x.i); if (v.m > 450) no('too far', v.x.n); if (v.add < 0) no('negative'); if (v.p.how !== 'start' && v.p.how !== 'end' && v.add < 0) no('faster with a stop'); if ((v.p.how === 'mid') !== !!v.fare) no('fare', v.p.how);
    if (v.s.open && v.s.till != null && v.s.left < 10) no('closes while inside', v.x.n); if (v.s.open === false) no('closed', v.x.n);
    if (v.j) { const d = v.j.legs.find(l => l.trip); if (d.dep < v.reach + 600 + v.go) no('no time to come back', v.x.n, tm(d.dep), tm(v.reach)); if (c(v.j.legs.at(-1).to) !== b.id) no('ends elsewhere'); }
    const g = Detour.legs(T, legs, v, pack), tr = g.filter(l => l.r); if (g.filter(l => l.shop).length !== 1) no('one shop leg'); for (let i = 1; i < tr.length; i++) if (tr[i].dep < tr[i - 1].arr) no('legs out of order', v.p.how); for (const l of tr) if (l.at[l.s.indexOf(l.to)] !== l.arr) no('leg time', v.p.how); if (v.p.how !== 'end' && c(g.at(-1).to) !== b.id) no('legs end elsewhere');
  } }
console.log({ tripsWithShop: found, without: empty, withClosedOnes: night, hows, slowest: sl + 'ms' });
// The data
const ids = new Set(); for (const [y, x, k, name, w, h, ph] of raw) { const key = [y, x, name].join(); if (ids.has(key)) no('twice', name); ids.add(key); if (!'pgc'.includes(k) || !name || /rite.?aid/i.test(name) || y < 3990000 || y > 4200000 || !(h === 0 || h === 24 || Array.isArray(h) && h.every(l => l[0] > 0 && l[0] < 128 && l[1] < l[2] && l[2] <= 2880)) || ph && !/^\d{10}$/.test(ph)) no('row', name, h, ph); }
console.log({ shops: raw.length, withHours: raw.filter(x => x[5]).length, bad }); process.exitCode = bad ? 1 : 0;
