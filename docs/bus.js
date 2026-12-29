// Buses: stops near a point, next buses at a stop, and trips on one bus. Times are minutes after midnight, New York time.
class Buses {
  constructor(d) {
    // A few signs lost their capitals or are cut short in the MTA's file
    const say = h => h.replace('U N-', 'UN-').replace('Gw Bridge', 'GW Bridge').replace('Pa Bus Trm', 'PA Bus Terminal').replace('Bat Pk City', 'Battery Pk City');
    this.d = d; this.routes = d.routes.map(([b, n, c, t, nj], i) => ({ i, b, n, c, t, nj })); this.stops = d.n.map((n, i) => ({ i, n: d.names[n], y: 40 + d.y[i] / 1e5, x: d.x[i] / 1e5 - 75, id: d.ids?.[i] || 0 })); this.at = d.n.map(() => []);
    this.pats = d.p.map(([r, dir, h, s, prof, t, flags], i) => { let z = 0; const p = { i, r: this.routes[r], dir, head: say(d.heads[h]), s: s.map(v => z += v), prof: prof.split('|'), t, flags }; p.s.forEach((x, j) => this.at[x].push([p, j])); return p; });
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
  // Every bus on one line pattern that day: [start, running time number], early hours of the next day and late buses of the day before included.
  // A bus with live times has a third part: { at: stop on the line -> { t, seen }, sure, plan }. extra buses are in the feed but not in the timetable.
  runs(p, day, hol) {
    const l = this.printed(p, day, hol), o = this.live?.day === day && this.live.by.get(p.i); return o ? [...l.map(r => o.has(r[0] + '|' + r[1]) ? [r[0], r[1], o.get(r[0] + '|' + r[1])] : r), ...(o.extra || [])] : l;
  }
  printed(p, day, hol) {
    const key = day + p.i; this.memo ||= new Map(); if (this.memo.has(key)) return this.memo.get(key); const out = [];
    for (const off of [-1, 0, 1]) { const k = this.kinds(Timetable.shift(day, off), p.r.nj, hol); let b = off * 1440; for (let i = 0; i < p.t.length; i += 3) { b += p.t[i]; if (p.t[i + 2] & k && b > -300 && b < 1700) out.push([b, p.t[i + 1]]); } }
    if (this.memo.size > 900) this.memo.clear(); this.memo.set(key, out); return out;
  }
  // When a bus is at stop j of its line. A live time counts where the feed gave it, and its delay carries on to the stops after it
  time(p, r, j) {
    const q = Buses.rel(p, r[1]); if (!r[2]) return r[0] + q[j]; if (r[2].at.has(j)) return r[2].at.get(j).t;
    let i = -1; for (const k of r[2].at.keys()) if (k < j ? i < 0 || i > j || k > i : i < 0 || i > j && k < i) i = k; return r[2].at.get(i).t + q[j] - q[i];
  }
  // One ride from stop i to stop j of a line. live: the feed gave the time at stop i. plan: its printed time, or null when no printed bus is surely the same
  ride(p, r, i, j) {
    const dep = this.time(p, r, i), x = r[2]?.at.get(i), o = { p, i, j, b: dep - Buses.rel(p, r[1])[i], k: r[1], dep, live: !!x, seen: x?.seen || 0, plan: x && r[2].sure ? r[0] + Buses.rel(p, r[1])[i] : null }; if (j != null) o.arr = Math.max(dep, this.time(p, r, j)); return o;
  }
  /**
   * Lays live times over the printed ones. zero: the unix time of midnight on that day.
   * stops: stop number -> [[line, direction, printed time, live time, last report, stops away, trip]], times in unix seconds, as the server gives them.
   */
  lay(day, zero, stops, hol) {
    const by = new Map(), trips = new Map(), min = t => Math.floor((t - zero) / 60), name = this.byName ||= new Map(this.routes.filter(r => !r.nj).map(r => [r.b.toUpperCase(), r.i]));
    const of = i => { if (!by.has(i)) by.set(i, new Map()); return by.get(i); }, put = (e, j, v) => e.at.set(j, { t: min(v[3]), seen: v[4] });
    this.live = null; if (!stops.size) return;
    for (const [s, list] of stops) {
      const groups = new Map(); for (const v of list) { const r = name.get(String(v[0]).toUpperCase()); if (r == null || !this.stops[s]) continue; const k = r + '|' + v[1]; groups.set(k, [...(groups.get(k) || []), v]); }
      for (const [g, vs] of groups) {
        const [r, dir] = g.split('|').map(Number), pats = this.at[s].filter(([p, j]) => p.r.i === r && p.dir === dir && this.on(p, j)); if (!pats.length) continue;
        const left = new Set(vs), runs = pats.flatMap(([p, j]) => this.printed(p, day, hol).map(x => ({ p, j, x, k: x[0] + '|' + x[1], t: x[0] + Buses.rel(p, x[1])[j] }))), used = new Set();
        const pair = (v, z, sure) => { left.delete(v); used.add(z); const o = of(z.p.i); let e = o.get(z.k); if (!e) o.set(z.k, e = { at: new Map(), sure }); put(e, z.j, v); if (v[6]) trips.set(v[6], { e, p: z.p }); };
        // The same bus was already found at another stop
        for (const v of vs) { const t = v[6] && trips.get(v[6]), z = t && pats.find(x => x[0] === t.p); if (z) { left.delete(v); put(t.e, z[1], v); for (const y of runs) if (y.p === t.p && of(t.p.i).get(y.k) === t.e) used.add(y); } }
        // The feed also says the printed time: that is the same bus. Seconds are cut off, so a minute of difference is allowed
        for (const near of [0, 1]) for (const v of [...left]) if (v[2]) { const z = runs.find(y => !used.has(y) && Math.abs(y.t - min(v[2])) === near); if (z) pair(v, z, true); }
        // Otherwise it takes the place of the closest printed bus, so no bus shows twice, and the app does not say how late it is
        for (const v of [...left]) { const m = min(v[2] || v[3]), z = runs.filter(y => !used.has(y) && Math.abs(y.t - m) <= 10).sort((a, b) => Math.abs(a.t - m) - Math.abs(b.t - m))[0]; if (z) pair(v, z, false); }
        for (const v of left) { const [p, j] = pats.reduce((a, b) => b[0].t.length > a[0].t.length ? b : a), e = { at: new Map(), sure: false }; put(e, j, v); const o = of(p.i); (o.extra ||= []).push([min(v[3]) - Buses.rel(p, 0)[j], 0, e]); if (v[6]) trips.set(v[6], { e, p }); }
      }
    }
    this.live = { day, by };
  }
  near(at, m) { const out = [], dy = m / 110950; for (const s of this.stops) if (Math.abs(s.y - at.y) < dy) { const z = Math.hypot((s.y - at.y) * 110950, (s.x - at.x) * 84370); if (z <= m) out.push({ s, m: z }); } return out.sort((a, b) => a.m - b.m); }
  on(p, j) { return j < p.s.length - 1 && !(p.flags && +p.flags[j] & 1); }
  off(p, j) { return j > 0 && !(p.flags && +p.flags[j] & 2); }
  // Next buses from a stop
  board(stop, day, t, span, hol) {
    const out = []; for (const [p, j] of this.at[stop]) if (this.on(p, j)) for (const r of this.runs(p, day, hol)) { const dep = this.time(p, r, j); if (dep >= t && dep < t + span) out.push({ ...this.ride(p, r, j), j, stop }); } return out.sort((a, b) => a.dep - b.dep);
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
      for (const r of this.runs(p, day, hol)) { const ride = this.ride(p, r, pick.i, pick.j), { dep, arr } = ride; if (dep < t + w0 || dep > t + 240) continue; const o = { ...ride, w0, w1, m0: A.get(p.s[pick.i]), m1: B.get(p.s[pick.j]), end: arr + w1 }, was = best.get(p.r.i); if (!was || o.end < was.end || o.end === was.end && o.dep > was.dep) best.set(p.r.i, o); }
    }
    return [...best.values()].sort((x, y) => x.end - y.end).slice(0, max);
  }
  // A line's main stop list each way
  line(r) { return [0, 1].map(d => this.pats.filter(p => p.r.i === r && p.dir === d).sort((a, b) => b.t.length * Math.sqrt(b.s.length) - a.t.length * Math.sqrt(a.s.length))[0]).filter(Boolean); }
  metres(p, i, j) { let n = 0; for (let k = i; k < j; k++) { const a = this.stops[p.s[k]], b = this.stops[p.s[k + 1]]; n += Math.hypot((a.y - b.y) * 110950, (a.x - b.x) * 84370) * 1.15; } return n; }
}
Buses.D = '0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ';
if (typeof module !== 'undefined') module.exports = Buses;
