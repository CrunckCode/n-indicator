// Real live buses from our server against the timetable in the app: node live_check.mjs [how many stops, at most 80]
import { createRequire } from 'node:module'; import fs from 'node:fs'; import { execFileSync } from 'node:child_process';
const need = createRequire(import.meta.url), T_ = need('../docs/router.js'), B = need('../docs/bus.js'); globalThis.Timetable = T_; globalThis.Buses = B;
const read = f => JSON.parse(fs.readFileSync('../docs/' + f)), hol = read('timetable.json').find(x => x.k === 'meta').hol, b = new B(read('bus.json')), URL_ = read('server.json').url, N = Math.min(80, +process.argv[2] || 60);
const now = Math.floor(Date.now() / 1000), p = Object.fromEntries(new Intl.DateTimeFormat('en-US', { timeZone: 'America/New_York', hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit' }).formatToParts(new Date()).map(x => [x.type, x.value])), day = `${p.year}-${p.month}-${p.day}`, s = +p.hour * 3600 + +p.minute * 60 + +p.second, zero = now - s;
const pool = b.stops.filter(x => x.id && b.at[x.i].some(([q]) => !q.r.nj)), pick = Array.from({ length: N }, (_, i) => pool[Math.floor((i + Math.random()) * pool.length / N)]), R = { stops: 0, broken: 0, empty: 0, buses: 0, sameBus: 0, noDelay: 0, noAim: 0, unknownLine: 0, notShown: 0 }, late = [], age = [], odd = [], names = new Set(b.routes.filter(r => !r.nj).map(r => r.b.toUpperCase()));
for (let i = 0; i < N; i += 10) {
  const l = pick.slice(i, i + 10), j = JSON.parse(execFileSync('curl', ['-s', '-m', '20', `${URL_}/bus?s=${l.map(x => x.id)}`])); if (!j.stops) { console.log(j); break; }
  for (const x of l) {
    const v = j.stops[x.id]; R.stops++; if (!v) { R.broken++; continue; } if (!v.l.length) R.empty++; b.lay(day, zero, new Map([[x.i, v.l]]), hol); const got = b.board(x.i, day, s / 60 - 90, 400, hol).filter(y => y.live);
    for (const y of v.l) { R.buses++; age.push(v.t - y[4]); if (!y[2]) R.noAim++; if (!names.has(y[0].toUpperCase())) { R.unknownLine++; odd.push(['line', y[0]]); } }
    for (const y of got) if (y.plan != null) { R.sameBus++; late.push(y.dep - y.plan); } else { R.noDelay++; odd.push([x.id, y.p.r.b, 'live ' + Math.floor(y.dep / 60) + ':' + y.dep % 60]); }
    if (got.length < v.l.length) { R.notShown += v.l.length - got.length; odd.push([x.id, x.n, JSON.stringify(v.l.map(y => [y[0], y[1]])), 'shown', got.length]); }
  }
}
late.sort((x, y) => x - y); age.sort((x, y) => x - y); const at = (l, q) => l[Math.floor((l.length - 1) * q)];
console.log(day, `${p.hour}:${p.minute}`, R, '\nminutes late: 5%', at(late, .05), 'middle', at(late, .5), '95%', at(late, .95), '\nseconds since the bus reported: middle', at(age, .5), '95%', at(age, .95), '\n', odd.slice(0, 25).map(x => x.join(' ')).join('\n '));
