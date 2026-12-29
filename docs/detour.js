// Leaving the plan and coming back to it: "Wrong train" and "Stop on the way". No screen code, so tests run without a phone.
// Legs are plain data, as in "Your trip now": { r, d, z, from, to, end, dep, arr, s: [stops], at: [times] }, and between trains { walk, outside, from, to }.
const Detour = {
  // The trains a rider at this station can have boarded: one run for each line and direction, the one that left closest to "at".
  // Live trains no longer list the stops behind them, so the printed time plus their delay says when they left here.
  runs(T, day, place, now, at = now, back = 2700) {
    const net = T.net(day), old = (T.root || T).lines.length, out = new Map(), stops = new Set(T.places[place].stops);
    const add = x => { if (x.dep > now + 60 || x.dep < now - back || x.at.at(-1) <= now + 20) return; const k = x.r + '>' + x.end + '>' + x.from, o = out.get(k); if (!o || Math.abs(x.dep - at) < Math.abs(o.dep - at)) out.set(k, x); };
    for (const from of stops) for (const [li, j] of T.at[from] || []) {
      const L = T.lines[li]; if (j === L.s.length - 1 || L.only && j || L.p && L.p.charCodeAt(j) & 1) continue;
      for (const t of net[li]) { const dep = t.b + t.rel[j]; add({ r: L.r, d: L.d, from, end: L.s.at(-1), dep, s: L.s.slice(j), at: t.rel.slice(j).map(x => t.b + x), id: t.id || '', p: L.p ? L.p.slice(j) : '' }); }
    }
    for (let li = old; li < T.lines.length; li++) for (const t of net[li]) {
      const L = T.lines[li]; for (const from of stops) { const plan = t.plan?.[from]; if (plan == null || L.s.includes(from) || t.plan[L.s[0]] == null || plan > t.plan[L.s[0]]) continue;
        add({ r: L.r, d: L.d, from, end: L.s.at(-1), dep: plan + t.b - t.plan[L.s[0]], s: [from, ...L.s], at: [plan + t.b - t.plan[L.s[0]], ...t.rel.map(x => t.b + x)], id: t.id || '', p: '' }); }
    }
    return [...out.values()].sort((a, b) => a.from.localeCompare(b.from) || a.r.localeCompare(b.r) || a.d - b.d);
  },
  // Can one cross to the other direction without leaving the gates? 'in' when an entrance serves both directions, 'out' when every known one serves a single direction, '' when nobody knows
  cross(exits, s) { const l = exits?.[s] || []; return l.some(e => e[4] === 2) ? 'in' : l.length && l.every(e => e[4] === 0 || e[4] === 1) ? 'out' : ''; },
  // Every stop still ahead where the rider can turn around or change, with the way from there. The best one is first.
  // A stop that needs a new fare to turn around, one more train and a later stop all count against it. stay: this train goes there by itself.
  ways(T, day, now, run, dest, exits = null) {
    const out = []; let best = Infinity;
    for (let i = 0; i < run.s.length; i++) {
      const s = run.s[i], t = run.at[i]; if (!i || t < now + 20) continue; if (t > best) break;
      if (run.p && run.p.charCodeAt(i) & 2 || T.bars({ s: [s], d: run.d }, 0)) continue; const c = T.stops[s].c, n = out.length;
      if (c === dest) { out.push({ i, s, t, stay: true, arr: t, cross: '', score: t }); break; }
      let need = t + Math.max(120, T.changeTime(s)), j = T.plan(day, c, dest, need), turn = Detour.turns(j, s, run), cross = turn ? Detour.cross(exits, s) : '';
      if (cross === 'out') { need += 180; j = T.plan(day, c, dest, need); turn = Detour.turns(j, s, run); if (!turn) cross = ''; }
      if (!j) continue; const score = j.arr + 150 * j.trains + (cross === 'out' ? 400 : turn && !cross ? 60 : 0) + 15 * n; best = Math.min(best, score); out.push({ i, s, t, j, turn, cross, arr: j.arr, score, n });
    }
    return out.sort((a, b) => a.score - b.score);
  },
  // Does the way back start on the same platforms, the other way?
  turns: (j, s, run) => { const l = j?.legs.find(x => x.trip); return !!l && l === j.legs[0] && l.from === s && l.L.d !== run.d; },

  // Shops. A row of shops.json: [lat, lon, kind, name, address, hours, phone]. kind: p pharmacy, g supermarket, c small food shop. tools/shopgen.py explains it.
  shop: (r, i) => ({ i, y: r[0] / 1e5, x: r[1] / 1e5, k: r[2], n: r[3], w: r[4], h: r[5], ph: r[6] || '' }),
  metres: (a, b) => Math.hypot((a.y - b.y) * 110950, (a.x - b.x) * 84370),
  // The moments a rider could leave the trip for a shop. how: start, before the first train; mid, by leaving the gates and coming back in; gate, where the trip goes outside anyway; end, after the last train
  points(T, legs, o) {
    const out = [], trains = legs.filter(l => l.r), last = trains.at(-1);
    if (o.start) out.push({ how: 'start', s: legs[0].from, c: T.stops[legs[0].from].c, t: o.t0, at: o.start });
    legs.forEach((l, k) => { if (!l.r) return; const z = l.s.indexOf(l.to), sys = T.sys(l.r), next = legs[k + 1];
      for (let i = 1; i <= z; i++) { const s = l.s[i], t = l.at[i]; if (t < o.now + 30 || T.bars({ s: [s], d: l.d }, 0)) continue; const how = i < z ? 'mid' : l === last && !legs.slice(k + 1).some(x => x.outside) ? 'end' : next?.outside ? 'gate' : 'mid';
        out.push({ how, s, c: T.stops[s].c, t, at: T.stops[s], k, i, sys }); } });
    return out;
  },
  // Shops on the way, the ones that cost the least time first. o: day, now, t0, start (a place, or null once under way), dest, end (a place after the last station, or null), tail (the walk there), arr (when the trip as it is reaches the last station),
  // need: seconds in the shop. inside: seconds between street and platform. secs: metres to seconds. open(shop, day, minute): as Toilet.state
  stops(T, legs, shops, kinds, o) {
    const plans = new Map(), ok = new Map(), shut = new Map(), plan = (c, t) => { const u = Math.ceil(t / 60) * 60, k = c + u; if (!plans.has(k)) plans.set(k, T.plan(o.day, c, o.dest, u)); return plans.get(k); };
    const near = Detour.points(T, legs, o).map(p => { const a = p.at; return { p, l: shops.filter(x => kinds.includes(x.k) && Math.abs(x.y - a.y) < .0055 && Math.abs(x.x - a.x) < .0072).map(x => ({ x, m: Detour.metres(a, x) })).filter(x => x.m < o.far).sort((a, b) => a.m - b.m) }; });
    for (const { p, l } of near) { let left = 3; for (const { x, m } of l) {
      if (!left) break; const place = T.stops[p.s], inn = p.how === 'start' ? 0 : o.inside(p.c), go = o.secs(m), reach = p.t + inn + go, day = reach >= 86400 ? 1 : 0, st = o.open(x, day, Math.floor(reach / 60) % 1440), done = reach + o.need;
      if (st.open === false || st.open && st.till != null && st.left < o.need / 60) { if (!shut.has(x.i) || shut.get(x.i).m > m) shut.set(x.i, { x, m, s: st, p }); continue; }
      left--; let v;
      if (p.how === 'end') { const on = o.end ? o.secs(Detour.metres(x, o.end)) : go; v = { by: done + on - o.tail, be: null, arr: done + on, add: go + o.need + on - o.tail }; }
      else { const on = o.secs(Detour.metres(x, p.how === 'start' ? T.stops[legs[0].from] : place)) + inn, j = plan(p.c, done + on); if (!j) continue; v = { by: done + on, be: j.dep - inn, j, arr: j.arr + o.tail, add: j.arr - o.arr }; }
      // Coming back in through the gates costs a new fare. Leaving where the trip goes outside anyway does not
      v.fare = p.how === 'mid' ? p.sys : ''; v.add = Math.max(0, v.add); v.score = v.add + (v.fare ? 480 : 0) + (st.open ? 0 : 240) + (x.k === 'c' ? 180 : 0);
      const old = ok.get(x.i); if (!old || v.score < old.score) ok.set(x.i, { x, m, s: st, p, reach, go, ...v }); } }
    for (const k of ok.keys()) shut.delete(k); const seen = {}, list = [...ok.values()].sort((a, b) => a.score - b.score).filter(v => (seen[v.p.c] = (seen[v.p.c] || 0) + 1) <= 2);
    return { list, shut: [...shut.values()].sort((a, b) => a.m - b.m) };
  },
  // The trip with the shop in it, as legs. The walk to the shop, the time inside and the walk back are one leg, so the trip waits for the rider
  legs(T, legs, v, pack) {
    const { p, x } = v, shop = { n: x.n, w: x.w, y: x.y, x: x.x, ph: x.ph, by: v.be }, s = p.s, stay = { walk: Math.round(v.by - p.t), outside: 1, from: s, to: s, shop };
    if (p.how === 'start') return [stay, ...pack(v.j)]; const l = legs[p.k], cut = { ...l, to: s, arr: p.t };
    return [...legs.slice(0, p.k), cut, stay, ...(p.how === 'end' ? [] : pack(v.j))];
  },
};
if (typeof module !== 'undefined') module.exports = Detour;
