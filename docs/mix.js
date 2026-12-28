// Trips that use a bus and a train together: a bus to the station, a bus from the station, or both.
// Trains come from Timetable (seconds), buses from Buses (minutes). No screen code.
class Mix {
  constructor(T, B) {
    this.B = B; this.near = new Map();
    // Which stations are a short walk from each bus stop. A grid keeps this quick with 18,000 stops.
    const cell = (y, x) => Math.floor(y / .003) + '|' + Math.floor(x / .004), grid = new Map(), st = Object.values(T.stops).filter(s => s.s !== 'fry');
    for (const s of st) { const k = cell(s.y, s.x); grid.set(k, [...(grid.get(k) || []), s]); }
    for (const b of B.stops) { const l = []; for (const dy of [-1, 0, 1]) for (const dx of [-1, 0, 1]) for (const s of grid.get(cell(b.y + dy * .003, b.x + dx * .004)) || []) { const m = Math.hypot((s.y - b.y) * 110950, (s.x - b.x) * 84370); if (m <= Mix.STEP) l.push({ s: s.id, m }); } if (l.length) this.near.set(b.i, l); }
  }
  static foot(m) { return Math.max(1, Math.round(m * 1.3 / 80)); }
  /**
   * The best trips with at least one bus and one train, soonest first, at most two.
   * T: the timetable, live or printed. a, b: { y, x, stops } where stops are the station's platforms when that end is a station.
   * t: seconds after midnight. only: the train systems allowed (null for all). rival: { end, walk } of the best trip without a bus, or null.
   */
  find(T, day, a, b, t, hol, only, rival = null) {
    const B = this.B, t0 = Math.ceil(t / 60), seeds = new Map(), how = new Map();
    // Ways to a first station: already there, on foot, or by one bus
    const seed = (s, at, h) => { if (at < (seeds.get(s) ?? Infinity)) { seeds.set(s, at); how.set(s, h); } };
    const walkable = (p, f) => { if (p.stops) for (const s of p.stops) f(s, 0, 0); for (const s of Object.values(T.stops)) { if (s.s === 'fry' || p.stops?.includes(s.id)) continue; const m = Math.hypot((s.y - p.y) * 110950, (s.x - p.x) * 84370); if (m <= Mix.WALK) f(s.id, Mix.foot(m), m); } };
    walkable(a, (s, w, m) => seed(s, t + w * 60, { bus: null, w, m }));
    const A = new Map(B.near(a, 640).map(x => [x.s.i, x.m])), Z = new Map(B.near(b, 640).map(x => [x.s.i, x.m])), seen = new Set();
    for (const i of A.keys()) for (const [p] of B.at[i]) {
      if (seen.has(p.i)) continue; seen.add(p.i); const r = Buses.rel(p, 0); let up = null;
      p.s.forEach((s, j) => { if (A.has(s) && B.on(p, j)) { const c = Mix.foot(A.get(s)) * 1.5 - r[j]; if (!up || c <= up.c) up = { c, j }; } }); if (!up) continue;
      const w0 = Mix.foot(A.get(p.s[up.j])); let run = null; for (const [z, k] of B.runs(p, day, hol)) { const dep = z + Buses.rel(p, k)[up.j]; if (dep >= t0 + w0 && dep < t0 + 90 && (!run || dep < run.dep)) run = { z, k, dep }; } if (!run) continue; const q = Buses.rel(p, run.k);
      for (let j = up.j + 1; j < p.s.length; j++) if (B.off(p, j)) for (const n of this.near.get(p.s[j]) || []) { const w1 = Mix.foot(n.m); seed(n.s, (run.z + q[j] + w1 + Mix.SPARE) * 60, { bus: { p, i: up.j, j, b: run.z, k: run.k, dep: run.dep, arr: run.z + q[j] }, w: w0, w1, m: A.get(p.s[up.j]) }); }
    }
    if (!seeds.size) return [];
    const reach = T.reach(day, seeds, only), out = [], first = new Map();
    const get = s => { if (first.has(s)) return first.get(s); const r = reach(s); first.set(s, r); return r; };
    const start = j => how.get(j.legs[0].from), add = (r, last) => { const j = r.trip(), h = start(j); if (!h || !h.bus && !last.bus) return; out.push({ kind: 'mix', first: h, j, last }); };
    // On foot from the last station: only worth a line here when a bus came first
    { let best = null; walkable(b, (s, w, m) => { const r = get(s); if (!r) return; const e = r.t + w * 60; if ((!best || e < best.e)) { const j = r.trip(); if (start(j)?.bus) best = { e, r, w, m }; } }); if (best) add(best.r, { bus: null, w: best.w, m: best.m, end: best.e }); }
    // By bus from the last station
    { let best = [], done = new Set(); for (const i of Z.keys()) for (const [p] of B.at[i]) {
      if (done.has(p.i)) continue; done.add(p.i); const r = Buses.rel(p, 0); let off = null; p.s.forEach((s, j) => { if (Z.has(s) && B.off(p, j)) { const c = r[j] + Mix.foot(Z.get(s)) * 1.5; if (!off || c < off.c) off = { c, j }; } }); if (!off) continue;
      const w1 = Mix.foot(Z.get(p.s[off.j])), runs = B.runs(p, day, hol); let mine = null;
      for (let i = 0; i < off.j; i++) if (B.on(p, i)) for (const n of this.near.get(p.s[i]) || []) { const g = get(n.s); if (!g) continue; const w0 = Mix.foot(n.m), need = g.t / 60 + w0 + 1; let run = null; for (const [z, k] of runs) { const dep = z + Buses.rel(p, k)[i]; if (dep >= need && dep < need + 60 && (!run || dep < run.dep)) run = { z, k, dep }; } if (!run) continue; const arr = run.z + Buses.rel(p, run.k)[off.j], e = (arr + w1) * 60; if (!mine || e < mine.e || e === mine.e && g.t + w0 * 60 < mine.g.t + mine.w0 * 60) mine = { e, g, w0, w1, bus: { p, i, j: off.j, b: run.z, k: run.k, dep: run.dep, arr }, m: Z.get(p.s[off.j]) }; }
      if (mine) best.push(mine);
    } best.sort((x, y) => x.e - y.e); for (const x of best.slice(0, 3)) add(x.g, { bus: x.bus, w0: x.w0, w: x.w1, m: x.m, end: x.e }); }
    for (const o of out) this.tidy(T, day, o, hol, t0);
    // One line for each set of buses and trains, and only when it is really worth it
    const cost = o => o.end + 300 * o.buses, names = o => o.ids, keep = [];
    for (const o of out.sort((x, y) => cost(x) - cost(y))) {
      if (keep.some(k => names(k) === names(o)) || keep.length && o.end > keep[0].end + 600) continue;
      if (rival && !(o.end <= rival.end - 300 || rival.walk - o.walk >= 480 && o.end <= rival.end + 300)) continue; keep.push(o); if (keep.length === 2) break;
    }
    return keep;
  }
  // Leave as late as possible: the last bus that still reaches the train
  tidy(T, day, o, hol, t0) {
    const B = this.B, h = o.first = { ...o.first }, f = o.j.legs.find(l => l.trip), lead = o.j.legs.slice(0, o.j.legs.indexOf(f)).reduce((n, l) => n + l.walk, 0), by = (f.dep - lead) / 60;
    if (h.bus) { const { p, i, j } = h.bus; for (const [z, k] of B.runs(p, day, hol)) { const q = Buses.rel(p, k), dep = z + q[i], arr = z + q[j]; if (dep > h.bus.dep && arr + h.w1 + Mix.SPARE <= by) h.bus = { p, i, j, b: z, k, dep, arr }; } o.start = (h.bus.dep - h.w) * 60; } else o.start = f.dep - lead - h.w * 60;
    o.start = Math.max(o.start, t0 * 60); o.end = o.last.end; o.buses = !!h.bus + !!o.last.bus;
    o.walk = (h.w + (h.w1 || 0) + (o.last.w0 || 0) + o.last.w) * 60 + o.j.legs.reduce((n, l) => n + (l.trip || !l.outside ? 0 : l.walk), 0);
    o.ids = [h.bus?.p.r.i, ...o.j.legs.filter(l => l.trip).map(l => l.r), o.last.bus?.p.r.i].join('|');
  }
}
Mix.STEP = 260; Mix.WALK = 1000; Mix.SPARE = 3; // metres from a bus stop to a station, metres on foot at an end, minutes kept for a late bus
if (typeof module !== 'undefined') module.exports = Mix;
