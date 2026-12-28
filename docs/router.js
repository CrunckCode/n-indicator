// Timetable engine: loads the stations, trains and transfers, and finds journeys.
// Times are seconds after midnight, New York time. Runs in the browser and in Node.
class Timetable {
  constructor(rows) {
    this.stops = {}; this.routes = {}; this.lines = []; this.places = {}; this.links = {}; this.days = {};
    for (const r of rows) {
      if (r.k === 'meta') { this.meta = r; this.sets = Object.entries(r.sets || {}).map(([k, v]) => [k, BigInt('0x' + v)]); }
      else if (r.k === 'route') this.routes[r.id] = r;
      else if (r.k === 'stop') this.stops[r.id] = { ...r, routes: new Set() };
      else if (r.k === 'line') this.lines.push(r);
      else if (r.k === 'transfers') for (const [a, b, t, walk] of r.l) (this.links[a] ||= []).push({ to: b, t, walk });
    }
    this.at = {};
    this.lines.forEach((l, i) => l.s.forEach((s, j) => { (this.at[s] ||= []).push([i, j]); this.stops[s].routes.add(l.r); }));
    // A place is what a rider picks: one station, or several joined by free transfers.
    for (const s of Object.values(this.stops)) {
      const p = this.places[s.c] ||= { id: s.c, stops: [], names: [], routes: new Set(), sys: s.s };
      p.stops.push(s.id); if (!p.names.includes(s.n)) p.names.push(s.n);
      s.routes.forEach(r => p.routes.add(r));
    }
    for (const p of Object.values(this.places)) {
      const count = n => p.stops.filter(s => this.stops[s].n === n).length;
      p.names.sort((a, b) => count(b) - count(a)); p.name = p.names[0];
    }
  }
  static ymd(d) { return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; }
  static shift(day, n) { const [y, m, d] = day.split('-').map(Number); return Timetable.ymd(new Date(y, m - 1, d + n, 12)); }
  // Which timetables run on a date: the subway's, then PATH's
  service(day) {
    const [y, m, d] = day.split('-').map(Number), w = new Date(y, m - 1, d, 12).getDay();
    const base = w === 0 ? 'U' : w === 6 ? 'S' : 'W', hol = this.meta.hol[day];
    // PATH prints its own timetables for the holiday weeks; other days use its normal week.
    const n = Math.round((Date.UTC(y, m - 1, d) - Date.parse(this.meta.day0)) / 864e5), rail = n < 0 ? [] : this.sets.filter(x => x[1] >> BigInt(n) & 1n).map(x => x[0]);
    return [hol || base, ...(this.meta.pathDay[day] || this.meta.pathWeek[w]), ...rail];
  }
  // Every train that can matter on one date, by line, sorted. Includes the night before and the early hours after.
  net(day) {
    if (this.days[day]) return this.days[day];
    const src = [[-86400, this.service(Timetable.shift(day, -1))], [0, this.service(day)], [86400, this.service(Timetable.shift(day, 1))]];
    const net = this.lines.map(l => {
      const out = [];
      for (const [off, sv] of src) for (const k of sv) {
        const t = l.t[k], q = l.q?.[k]; if (!t) continue;
        for (let i = 0; i < t.length; i += 2) {
          const b = t[i] + off, end = b + l.rel[t[i + 1]].at(-1);
          if (end >= 0 && b < 86400 + 4 * 3600) out.push(q ? { b, rel: l.rel[t[i + 1]], num: q[i / 2] >> 1, peak: q[i / 2] & 1 } : { b, rel: l.rel[t[i + 1]] });
        }
      }
      return out.sort((p, q) => p.b - q.b);
    });
    const keys = Object.keys(this.days); if (keys.length > 3) delete this.days[keys[0]];
    return this.days[day] = net;
  }
  // Which systems a trip may use. Between subway and PATH stations it is those two, so nobody is sent on a dearer railroad unasked; wide opens it up.
  systems(from, to, wide = false) {
    const a = this.places[from].sys, b = this.places[to].sys, city = x => x === 'sub' || x === 'path';
    if (wide || a === 'fry' || b === 'fry') return null; return !city(a) || !city(b) ? Timetable.LAND : a === b ? new Set([a]) : new Set(['sub', 'path']);
  }
  sys(r) { return r[0] === 'P' ? 'path' : this.routes[r].s || 'sub'; }
  // Best journey leaving at or after t0. Rounds = number of trains taken.
  // avoid: stations where the rider must not walk out to, or in from, another station.
  // seeds: used by reach() below instead of from and to: a Map of station -> the moment the rider can be there.
  plan(day, from, to, t0, avoid = null, maxTrains = 4, extra = 240, wide = false, seeds = null) {
    const only = seeds ? wide : this.systems(from, to, wide); if (!only || only === Timetable.LAND) maxTrains = Math.max(maxTrains, 6);
    const net = this.net(day), dest = new Set(seeds ? [] : this.places[to].stops), best = {}, rounds = [{}];
    let marked = new Set();
    const put = (R, s, t, via) => { if (t < (best[s] ?? Infinity)) { best[s] = t; R[s] = { t, via }; marked.add(s); } };
    if (seeds) for (const [s, t] of seeds) put(rounds[0], s, t, null);
    else for (const s of this.places[from].stops) put(rounds[0], s, t0, null);
    if (!seeds) for (const s of this.places[from].stops) for (const l of this.links[s] || [])
      if (l.walk && !avoid?.has(s) && !avoid?.has(l.to)) put(rounds[0], l.to, t0 + l.t, { walk: l.t, from: s, outside: l.walk });
    const ends = [];
    for (let k = 1; k <= maxTrains; k++) {
      const prev = rounds[k - 1], R = {}, queue = new Map();
      for (const s of marked) for (const [li, j] of this.at[s] || []) if ((!only || only.has(this.sys(this.lines[li].r))) && !Timetable.shun?.has(this.lines[li].r) && !(queue.get(li) <= j)) queue.set(li, j);
      marked = new Set();
      const got = [];
      for (const [li, j0] of queue) {
        const L = this.lines[li], T = net[li]; let trip = null, board = -1;
        for (let j = j0; j < L.s.length; j++) {
          const s = L.s[j];
          if (trip && !this.shut(L, j) && !this.bars(L, j)) {
            const a = trip.b + trip.rel[j];
            const cap = Math.min(best[s] ?? Infinity, ...[...dest].map(d => best[d] ?? Infinity));
            if (a < cap) { best[s] = a; R[s] = { t: a, via: { li, trip, board, off: j } }; marked.add(s); got.push(s); }
          }
          const p = prev[s];
          if (p && j < L.s.length - 1 && !this.bars(L, j)) {
            // a change of train needs the station's transfer time; the first train does not
            const need = p.via && p.via.trip ? p.t + this.changeTime(s) : p.t;
            if (!trip || trip.b + trip.rel[j] > need) {
              let lo = 0, hi = T.length; const span = 7200;
              while (lo < hi) { const m = (lo + hi) >> 1; T[m].b < need - span ? lo = m + 1 : hi = m; }
              let pick = null;
              for (let i = lo; i < T.length; i++) {
                const d = T[i].b + T[i].rel[j];
                if (d >= need && !this.skip(L, j, d, T[i]) && (!pick || d < pick.b + pick.rel[j])) pick = T[i];
                if (pick && T[i].b > pick.b + pick.rel[j]) break;
              }
              if (pick && (!trip || pick.b + pick.rel[j] < trip.b + trip.rel[j])) { trip = pick; board = j; }
            }
          }
        }
      }
      for (const s of new Set(got)) for (const l of this.links[s] || []) {
        if (l.to === s || (l.walk && (avoid?.has(s) || avoid?.has(l.to)))) continue;
        const t = R[s].t + l.t;
        if (t < (best[l.to] ?? Infinity)) { best[l.to] = t; R[l.to] = { t, via: { walk: l.t, from: s, outside: l.walk } }; marked.add(l.to); }
      }
      rounds.push(R);
      let e = null; for (const d of dest) if (R[d] && (!e || R[d].t < R[e].t)) e = d;
      if (e) ends.push(this.trace(rounds, k, e));
      if (!marked.size) break;
    }
    if (seeds) return { rounds, best };
    if (!ends.length) return null;
    // An extra change must save at least 4 minutes, unless the caller only wants the soonest arrival.
    return ends.reduce((a, b) => b.arr + extra * b.trains < a.arr + extra * a.trains ? b : a);
  }
  // The soonest arrival everywhere, from several stations at once. seeds: Map of station -> time there. only: the systems allowed.
  // Gives a function: station -> { t, j } with the trip j that gets there, or null.
  reach(day, seeds, only, maxTrains = 4) {
    const { rounds } = this.plan(day, null, null, 0, null, maxTrains, 0, only, seeds);
    return s => { let k = -1; rounds.forEach((R, n) => { if (n && R[s] && (k < 0 || R[s].t < rounds[k][s].t)) k = n; }); return k < 0 ? null : { t: rounds[k][s].t, trip: () => this.trace(rounds, k, s) }; };
  }
  // With Step-free on, a rider only gets on or off where there is an elevator, a ramp or a level way to that platform.
  // step: station -> 1, or 'N' / 'S' when only the uptown or the downtown platform has one
  bars(L, j) { const s = Timetable.step; if (!s) return false; const a = s[L.s[j]]; return !(a === 1 || (a === 'N' && L.d === 0) || (a === 'S' && L.d === 1)); }
  // Live trains override this: true when a train cannot be boarded at stop j
  skip(L, j) { return !!L.p && (L.p.charCodeAt(j) & 1) > 0; }
  // Some railroad trains stop only to pick riders up: nobody may get off there
  shut(L, j) { return !!L.p && (L.p.charCodeAt(j) & 2) > 0; }
  changeTime(s) { const l = (this.links[s] || []).find(x => x.to === s); return l ? l.t : 120; }
  trace(rounds, k, s) {
    const legs = []; let arr = rounds[k][s].t;
    while (true) {
      const n = rounds[k][s]; if (!n || !n.via) break;
      const v = n.via;
      if (v.trip) { const L = this.lines[v.li]; legs.unshift({ L, r: L.r, trip: v.trip, i: v.board, j: v.off, dep: v.trip.b + v.trip.rel[v.board], arr: v.trip.b + v.trip.rel[v.off], from: L.s[v.board], to: L.s[v.off] }); s = L.s[v.board]; k--; }
      else { legs.unshift({ walk: v.walk, from: v.from, to: s, outside: v.outside }); s = v.from; }
    }
    if (!legs[0].trip && legs[1]) legs[0].dep = legs[1].dep - legs[0].walk;
    return { dep: legs[0].dep, arr, legs, trains: legs.filter(l => l.trip).length };
  }
  // Every direct train between two places, slow ones included.
  direct(day, from, to, t0, until) {
    const net = this.net(day), A = this.places[from].stops, B = new Set(this.places[to].stops), out = [], seen = new Set();
    for (const s of A) for (const [li, i] of this.at[s] || []) {
      if (seen.has(li) || this.bars(this.lines[li], i)) continue;
      const S = this.lines[li].s, j = S.findIndex((x, n) => n > i && B.has(x) && !this.shut(this.lines[li], n) && !this.bars(this.lines[li], n)); if (j < 0) continue;
      seen.add(li);
      for (const trip of net[li]) {
        const dep = trip.b + trip.rel[i], arr = trip.b + trip.rel[j];
        if (dep >= t0 && dep < until && !this.skip(this.lines[li], i, dep, trip)) out.push({ dep, arr, trains: 1, legs: [{ L: this.lines[li], r: this.lines[li].r, trip, i, j, dep, arr, from: s, to: S[j] }] });
      }
    }
    return out.sort((a, b) => a.dep - b.dep || a.arr - b.arr);
  }
  // Direct trains first. Journeys with a change are added where they get there sooner.
  journeys(day, from, to, t0, count = 8, until = 86400 + 3 * 3600) {
    const straight = this.direct(day, from, to, t0, until), out = [];
    if (straight.length && count > 50) { this.speed(straight); return straight; }
    let t = t0, guard = 0;
    while (out.length <= count && t < until && guard++ < 1500) {
      const j = this.plan(day, from, to, t); if (!j || j.dep >= until) break;
      while (out.length && out.at(-1).arr >= j.arr && out.at(-1).trains >= j.trains) out.pop();
      out.push(j); t = j.dep + 1;
    }
    const extra = straight.length ? out.filter(j => j.trains > 1 && !straight.some(d => d.dep >= j.dep && d.arr <= j.arr + 240)) : out;
    const list = [...straight.slice(0, count), ...extra].sort((a, b) => a.dep - b.dep || a.arr - b.arr);
    this.speed(list); return list.slice(0, count);
  }
  // Different ways to make the same trip: each one changes between PATH and the subway somewhere new.
  options(day, from, to, t0, first, max = 4) {
    const out = [first], cheap = this.pathOnly(day, from, to, t0), avoid = new Set(), key = j => j.legs.filter(l => l.trip).map(l => l.from + '>' + l.to).join();
    for (let n = 0; n < 6 && out.length < max - (cheap ? 1 : 0); n++) {
      const w = out.at(-1).legs.filter(l => l.outside === 1); if (!w.length) break;
      for (const l of w) for (const s of [l.from, l.to]) if (this.stops[s].s === 'path') avoid.add(s);
      const j = this.plan(day, from, to, t0, avoid);
      if (!j || j.arr > first.arr + 2400) break;
      if (!out.some(o => key(o) === key(j))) out.push(j); else break;
    }
    if (cheap && cheap.arr < first.arr + 2400) out.push(cheap);
    return out;
  }
  // Length of one part of a journey in metres: along the track, or on foot
  metres(l) {
    if (!l.trip) return l.outside === 2 ? 8400 : l.outside ? l.walk / 60 * 80 : 0;
    if (l.L.m) return (l.L.m[l.j] - l.L.m[l.i]) * 10;
    const R = this.root || this; if (!R.span) { R.span = {}; for (const x of R.lines) for (let i = 1; i < x.s.length; i++) R.span[x.s[i - 1] + '>' + x.s[i]] = (x.m[i] - x.m[i - 1]) * 10; }
    let n = 0; for (let k = l.i; k < l.j; k++) { const a = l.L.s[k], b = l.L.s[k + 1], p = R.stops[a], q = R.stops[b]; n += R.span[a + '>' + b] ?? Math.hypot((p.y - q.y) * 110950, (p.x - q.x) * 84370) * 1.1; } return n;
  }
  distance(j) { return j.legs.reduce((n, l) => n + this.metres(l), 0); }
  // The way that covers the least ground, on trains that run around this time. Each boarding counts as 300 metres, so it never changes trains for nothing.
  shortest(day, from, to, t0, atDoor = false) {
    const R = this.root || this, A = this.places[from], B = this.places[to], only = this.systems(from, to), key = [day, from, to, Math.floor(t0 / 1200), atDoor, !!Timetable.step].join();
    R.near_ ||= new Map(); let way = R.near_.get(key);
    if (way === undefined) {
      const net = R.net(day), dest = new Set(B.stops), start = new Set(A.stops), cost = new Map(), via = new Map(), heap = [], runs = (li, j) => { const o = net[li]; let lo = 0, hi = o.length; const t = t0 - 9000; while (lo < hi) { const m = (lo + hi) >> 1; o[m].b < t ? lo = m + 1 : hi = m; } for (; lo < o.length && o[lo].b < t0 + 5400; lo++) { const d = o[lo].b + o[lo].rel[j]; if (d >= t0 && d < t0 + 5400) return true; } return false; };
      const push = (k, c, v) => { if (c >= (cost.get(k) ?? Infinity)) return; cost.set(k, c); via.set(k, v); let i = heap.push([c, k]) - 1; while (i) { const p = (i - 1) >> 1; if (heap[p][0] <= heap[i][0]) break; [heap[p], heap[i]] = [heap[i], heap[p]]; i = p; } };
      const pop = () => { const top = heap[0], z = heap.pop(); if (heap.length) { heap[0] = z; let i = 0; for (;;) { let c = 2 * i + 1; if (c >= heap.length) break; if (c + 1 < heap.length && heap[c + 1][0] < heap[c][0]) c++; if (heap[i][0] <= heap[c][0]) break; [heap[i], heap[c]] = [heap[c], heap[i]]; i = c; } } return top; };
      for (const s of A.stops) push(s, 0, null); let end = null;
      while (heap.length) {
        const [c, k] = pop(); if (c > cost.get(k)) continue; const [s, li_, j_] = k.split('|');
        if (li_ === undefined) {
          if (dest.has(s)) { end = s; break; }
          for (const [li, j] of R.at[s] || []) { const r = R.lines[li].r; if (only && !only.has(R.sys(r)) || R.skip(R.lines[li], j) || R.bars(R.lines[li], j) || j === R.lines[li].s.length - 1 || !runs(li, j)) continue; push(`${s}|${li}|${j}`, c + 300, k); }
          for (const l of R.links[s] || []) if (l.to !== s && !(l.walk && (only?.size === 1 && only.has('path') || atDoor && l.walk === 1 && (start.has(s) || dest.has(l.to))))) push(l.to, c + (l.walk === 2 ? 8400 : l.walk ? l.t / 60 * 80 : 0) + 1, k);
        } else { const li = +li_, j = +j_, L = R.lines[li]; if (via.get(k) !== s && !R.shut(L, j) && !R.bars(L, j)) push(s, c, k); if (j + 1 < L.s.length) push(`${L.s[j + 1]}|${li}|${j + 1}`, c + (L.m[j + 1] - L.m[j]) * 10, k); }
      }
      way = null;
      if (end) { const seq = []; for (let k = end; k != null; k = via.get(k)) seq.unshift(k); way = []; for (let i = 1; i < seq.length; i++) { const a = seq[i - 1].split('|'), b = seq[i].split('|'); if (b[1] !== undefined && a[1] === undefined) way.push({ ride: 1, from: a[0] }); else if (b[1] === undefined && a[1] !== undefined) way.at(-1).to = b[0]; else if (b[1] === undefined) way.push({ from: a[0], to: b[0] }); } }
      if (R.near_.size > 60) R.near_.clear(); R.near_.set(key, way);
    }
    if (!way || !way.some(l => l.ride)) return null;
    // Now put real trains on it: the first ones that connect, then the latest that still make each connection
    const legs = []; let t = t0;
    for (const [i, w] of way.entries()) {
      if (!w.ride) { const l = this.links[w.from].find(x => x.to === w.to); legs.push({ walk: l.t, from: w.from, to: w.to, outside: l.walk }); t += l.t; continue; }
      const need = way[i - 1]?.ride ? t + this.changeTime(w.from) : t, l = this.ride(day, w.from, w.to, need, null); if (!l) return null; legs.push(l); t = l.arr;
    }
    const arr = t; let by = null;
    for (let i = legs.length - 1; i >= 0; i--) { const l = legs[i]; if (!l.trip) { if (by != null) by -= l.walk; continue; } if (by != null) { const b = this.ride(day, l.from, l.to, l.dep, by - (legs[i + 1].trip ? this.changeTime(l.to) : 0)); if (b) legs[i] = b; } by = legs[i].dep; }
    const f = legs.findIndex(l => l.trip); let dep = legs[f].dep; for (let i = f - 1; i >= 0; i--) dep -= legs[i].walk; if (!legs[0].trip) legs[0].dep = dep;
    return { dep, arr, legs, trains: legs.filter(l => l.trip).length };
  }
  // One train between two exact stops: the first to arrive when leaving at or after t, or the last one that arrives by a given time
  ride(day, a, b, t, by) {
    const net = this.net(day); let best = null;
    for (const [li, i] of this.at[a] || []) { const L = this.lines[li], j = L.s.indexOf(b, i + 1); if (j < 0 || this.shut(L, j) || this.bars(L, i) || this.bars(L, j)) continue; for (const trip of net[li]) { const dep = trip.b + trip.rel[i], arr = trip.b + trip.rel[j]; if (dep < t || by != null && arr > by || dep > t + 9000 || this.skip(L, i, dep, trip)) continue; if (!best || (by == null ? arr < best.arr || arr === best.arr && dep > best.dep : dep > best.dep)) best = { L, r: L.r, trip, i, j, dep, arr, from: a, to: b }; } }
    return best;
  }
  // One fare: PATH all the way, then walk the last part (or walk first, coming back).
  pathOnly(day, from, to, t0) {
    const A = this.places[from], B = this.places[to]; if (A.sys === B.sys || ![A.sys, B.sys].every(x => x === 'sub' || x === 'path')) return null;
    const back = B.sys === 'path', city = back ? A : B; let best = null;
    for (const s of city.stops) for (const l of this.links[s] || []) {
      if (l.walk !== 1 || this.stops[l.to].s !== 'path') continue;
      const p = this.stops[l.to].c, j = back ? this.plan(day, p, to, t0 + l.t) : this.plan(day, from, p, t0); if (!j) continue;
      const w = { walk: l.t, outside: 1, from: back ? s : l.to, to: back ? l.to : s };
      if (back) w.dep = j.dep - l.t;
      const o = back ? { ...j, dep: j.dep - l.t, legs: [w, ...j.legs] } : { ...j, arr: j.arr + l.t, legs: [...j.legs, w] };
      if (!best || o.arr < best.arr) best = o;
    }
    return best;
  }
  // Fast or slow: a direct train is fast when it runs through stops that another direct train on this list serves.
  speed(list) {
    const seg = j => { const l = j.legs.find(x => x.trip); return l.L.s.slice(l.i, l.j + 1); };
    const direct = list.filter(j => j.trains === 1), sets = direct.map(seg);
    direct.forEach((j, n) => {
      const mine = sets[n];
      if (sets.some(o => o.length > mine.length && mine.every(s => o.includes(s)))) j.speed = 'Fast';
      else if (sets.some(o => o.length < mine.length && o.every(s => mine.includes(s)))) j.speed = 'Slow';
    });
  }
  // Next departures from every platform of a place
  board(day, place, t0, span = 3600) {
    const net = this.net(day), out = [];
    for (const s of this.places[place].stops) for (const [li, j] of this.at[s] || []) {
      const L = this.lines[li]; if (j === L.s.length - 1) continue;
      for (const trip of net[li]) { const d = trip.b + trip.rel[j]; if (d >= t0 && d < t0 + span && !this.skip(L, j, d, trip)) out.push({ L, r: L.r, trip, i: j, j: L.s.length - 1, dep: d, from: s, to: L.s.at(-1) }); }
    }
    return out.sort((a, b) => a.dep - b.dep);
  }
  // Railroad tickets by zone, from the MTA's tables. null when the table does not cover the trip.
  railFare(sys, a, b, peak) {
    const x = this.stops[a].z, y = this.stops[b].z; if (!x || !y) return null; const F = Timetable.FARES[sys];
    if (sys === 'lirr') { const i = F.zones.indexOf(x), j = F.zones.indexOf(y); return F[peak ? 'peak' : 'off'][i][j]; }
    const far = x === 1 ? y : y === 1 ? x : 0; return far ? F[far][peak ? 0 : 1] : null;
  }
  // PATH and the subway are separate fares. Leaving one and coming back is not modelled as a second fare.
  fare(j, day) {
    const path = j.legs.some(l => l.trip && l.r[0] === 'P'), sub = j.legs.some(l => l.trip && this.sys(l.r) === 'sub' && l.r !== 'SI'), si = j.legs.some(l => l.r === 'SI');
    const p = day >= '2027-01-03' ? 3.5 : 3.25;
    const ends = [j.legs[0].from, j.legs.at(-1).to], paid = sub || (si && ends.some(e => e === 'S31' || e === 'S30'));
    const out = { path: path ? p : 0, subway: paid ? 3 : 0, lirr: 0, mnr: 0, ferry: j.legs.some(l => l.trip && this.sys(l.r) === 'fry') ? 5 : 0, more: [] }; let guess = 0;
    for (const sys of ['lirr', 'mnr', 'njt', 'lrt']) {
      const l = j.legs.filter(x => x.trip && this.sys(x.r) === sys); if (!l.length) continue;
      const f = sys === 'lirr' || sys === 'mnr' ? this.railFare(sys, l[0].from, l.at(-1).to, l.some(x => x.trip.peak)) : null;
      if (f) out[sys] = f; else { out.more.push({ mnr: 'Metro-North', njt: 'NJ Transit', lrt: 'light rail' }[sys] || 'LIRR'); guess += sys === 'lrt' ? 2.5 : 7; }
    }
    out.total = out.ferry + out.path + out.subway + out.lirr + out.mnr; out.guess = out.total + guess; return out;
  }
}
// Every system on land. A boat is used when a trip starts or ends at a dock, or when the rider asks for every way.
Timetable.step = null;
// Lines to stay away from, when the rider says one has a problem
Timetable.shun = null;
Timetable.LAND = new Set(['sub', 'path', 'lirr', 'mnr', 'njt', 'lrt']);
Timetable.FARES = {
  lirr: { zones: [1, 3, 4, 7, 9, 10, 12, 14],
    peak: [[7.25, 7.25, 13.5, 15.25, 18.25, 21.5, 25.5, 33], [7.25, 6, 9, 10.75, 13.25, 16.5, 22, 28.25], [13.5, 9, 3.75, 3.75, 6.5, 8.25, 12.25, 19.5], [15.25, 10.75, 3.75, 3.75, 3.75, 6.5, 10.75, 18], [18.25, 13.25, 6.5, 3.75, 3.75, 3.75, 8.25, 14.75], [21.5, 16.5, 8.25, 6.5, 3.75, 3.75, 3.75, 10.5], [25.5, 22, 12.25, 10.75, 8.25, 3.75, 3.75, 7.25], [33, 28.25, 19.5, 18, 14.75, 10.5, 7.25, 3.75]],
    off: [[5.25, 5.25, 10, 11.25, 13.5, 16, 18.75, 24.5], [5.25, 4.5, 6.75, 8, 9.75, 12.25, 16.25, 21], [10, 6.75, 3.75, 3.75, 6.5, 8.25, 12.25, 19.5], [11.25, 8, 3.75, 3.75, 3.75, 6.5, 10.75, 18], [13.5, 9.75, 6.5, 3.75, 3.75, 3.75, 8.25, 14.75], [16, 12.25, 8.25, 6.5, 3.75, 3.75, 3.75, 10.5], [18.75, 16.25, 12.25, 10.75, 8.25, 3.75, 3.75, 7.25], [24.5, 21, 19.5, 18, 14.75, 10.5, 7.25, 3.75]] },
  mnr: { 1: [7.25, 5.25], 2: [7.25, 5.25], 3: [12.5, 9.25], 4: [13.75, 10.25], 5: [16, 11.75], 6: [19, 14], 7: [21.75, 16], 8: [25, 18.5], 9: [28.25, 21], 10: [29.75, 22], 12: [12.25, 9], 13: [13.75, 10.25], 14: [15, 11], 15: [16, 11.75], 16: [17.75, 13.25], 17: [19, 14], 18: [20.75, 15.25], 19: [22.75, 16.75], 20: [24.25, 18], 21: [27.25, 20.25], 31: [17.75, 13.25], 41: [19.75, 14.5], 42: [20.75, 15.25], 51: [24.25, 18] },
};
if (typeof module !== 'undefined') module.exports = Timetable;
