// Buses: stops near a point, next buses at a stop, and trips on one bus. Times are minutes after midnight, New York time.
class Buses {
  constructor(d) {
    this.d = d; this.routes = d.routes.map(([b, n, c, t, nj], i) => ({ i, b, n, c, t, nj })); this.stops = d.n.map((n, i) => ({ i, n: d.names[n], y: 40 + d.y[i] / 1e5, x: d.x[i] / 1e5 - 75 })); this.at = d.n.map(() => []);
    this.pats = d.p.map(([r, dir, h, s, prof, t, flags], i) => { let z = 0; const p = { i, r: this.routes[r], dir, head: d.heads[h], s: s.map(v => z += v), prof: prof.split('|'), t, flags }; p.s.forEach((x, j) => this.at[x].push([p, j])); return p; });
  }
  // Minutes from the first stop to each stop, for one of a line's running times
  static rel(p, k) {
    if (typeof p.prof[k] !== 'string') return p.prof[k]; const out = [0]; let z = 0;
    for (const m of p.prof[k].match(/\(\d+\)|./g) || []) out.push(z += m[0] === '(' ? +m.slice(1, -1) : Buses.D.indexOf(m)); return p.prof[k] = out;
  }
  // Which services run on a date, as bits. NJ Transit has its own calendar.
  kinds(day, nj, hol) {
    const [y, m, d] = day.split('-').map(Number), w = new Date(y, m - 1, d, 12).getDay();
    if (nj) return this.d.nj[day.replace(/-/g, '')] || (w === 0 ? 4 : w === 6 ? 2 : 8);
    const h = hol?.[day]; if (day >= this.d.hol8[0] && day <= this.d.hol8[1]) return 8; return h === 'U' || (!h && w === 0) ? 4 : h === 'S' || w === 6 ? 2 : 1;
  }
  // Every bus on one line pattern that day: [start, running time number], early hours of the next day and late buses of the day before included
  runs(p, day, hol) {
    const key = day + p.i; this.memo ||= new Map(); if (this.memo.has(key)) return this.memo.get(key); const out = [];
    for (const off of [-1, 0, 1]) { const k = this.kinds(Timetable.shift(day, off), p.r.nj, hol); let b = off * 1440; for (let i = 0; i < p.t.length; i += 3) { b += p.t[i]; if (p.t[i + 2] & k && b > -300 && b < 1700) out.push([b, p.t[i + 1]]); } }
    if (this.memo.size > 900) this.memo.clear(); this.memo.set(key, out); return out;
  }
  near(at, m) { const out = [], dy = m / 110950; for (const s of this.stops) if (Math.abs(s.y - at.y) < dy) { const z = Math.hypot((s.y - at.y) * 110950, (s.x - at.x) * 84370); if (z <= m) out.push({ s, m: z }); } return out.sort((a, b) => a.m - b.m); }
  on(p, j) { return j < p.s.length - 1 && !(p.flags && +p.flags[j] & 1); }
  off(p, j) { return j > 0 && !(p.flags && +p.flags[j] & 2); }
  // Next buses from a stop
  board(stop, day, t, span, hol) {
    const out = []; for (const [p, j] of this.at[stop]) if (this.on(p, j)) for (const [b, k] of this.runs(p, day, hol)) { const dep = b + Buses.rel(p, k)[j]; if (dep >= t && dep < t + span) out.push({ p, j, b, k, dep, stop }); } return out.sort((a, b) => a.dep - b.dep);
  }
  // Next buses around a point, once for each line and direction, from its closest stop
  around(at, m, day, t, span, hol) {
    const best = new Map(); for (const { s, m: z } of this.near(at, m)) for (const [p, j] of this.at[s.i]) if (this.on(p, j)) { const k = p.r.i + '|' + p.dir; if (!best.has(k)) best.set(k, { s, m: z }); }
    const out = []; for (const [k, v] of best) { const l = this.board(v.s.i, day, t + Buses.foot(v.m), span, hol).filter(x => x.p.r.i + '|' + x.p.dir === k); if (l.length) out.push({ ...v, list: l }); } return out.sort((a, b) => a.list[0].dep - b.list[0].dep);
  }
  static foot(m) { return Math.max(1, Math.round(m * 1.3 / 80)); }
  // Trips on one bus from door to door. a and b are points; the walk at each end is at most 640 metres in a straight line.
  direct(a, b, day, t, hol, max = 3) {
    const A = new Map(this.near(a, 640).map(x => [x.s.i, x.m])), B = new Map(this.near(b, 640).map(x => [x.s.i, x.m])), best = new Map(), seen = new Set();
    for (const i of A.keys()) for (const [p] of this.at[i]) {
      if (seen.has(p.i)) continue; seen.add(p.i); let pick = null, up = null; const r = Buses.rel(p, 0);
      for (let j = 0; j < p.s.length; j++) {
        if (up && B.has(p.s[j]) && this.off(p, j)) { const c = up.c + r[j] + Buses.foot(B.get(p.s[j])) * 1.5; if (!pick || c < pick.c) pick = { c, i: up.i, j }; }
        if (A.has(p.s[j]) && this.on(p, j)) { const c = Buses.foot(A.get(p.s[j])) * 1.5 - r[j]; if (!up || c <= up.c) up = { c, i: j }; }
      }
      if (!pick) continue; const w0 = Buses.foot(A.get(p.s[pick.i])), w1 = Buses.foot(B.get(p.s[pick.j]));
      for (const [s, k] of this.runs(p, day, hol)) { const q = Buses.rel(p, k), dep = s + q[pick.i], arr = s + q[pick.j]; if (dep < t + w0 || dep > t + 240) continue; const o = { p, i: pick.i, j: pick.j, b: s, k, dep, arr, w0, w1, m0: A.get(p.s[pick.i]), m1: B.get(p.s[pick.j]), end: arr + w1 }, was = best.get(p.r.i); if (!was || o.end < was.end || o.end === was.end && o.dep > was.dep) best.set(p.r.i, o); }
    }
    return [...best.values()].sort((x, y) => x.end - y.end).slice(0, max);
  }
  // A line's main stop list each way
  line(r) { return [0, 1].map(d => this.pats.filter(p => p.r.i === r && p.dir === d).sort((a, b) => b.t.length * Math.sqrt(b.s.length) - a.t.length * Math.sqrt(a.s.length))[0]).filter(Boolean); }
  metres(p, i, j) { let n = 0; for (let k = i; k < j; k++) { const a = this.stops[p.s[k]], b = this.stops[p.s[k + 1]]; n += Math.hypot((a.y - b.y) * 110950, (a.x - b.x) * 84370) * 1.15; } return n; }
}
Buses.D = '0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ';
if (typeof module !== 'undefined') module.exports = Buses;
