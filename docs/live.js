// Live trains. Reads the MTA's and PATH's own live feeds and lays them over the printed timetable.
// Anything a feed does not cover keeps its timetable time, and is never marked live.
class Live {
  constructor(T, url) { this.base = T; this.rail = {}; this.url = url; this.feeds = {}; this.path = null; this.alerts = []; this.news = []; this.at = {}; this.fail = {}; }
  // A small reader for the protobuf format the MTA uses: returns { field number: [values] }
  static read(b, s = 0, e = b.length) {
    const o = {}, num = () => { let v = 0, m = 1, c; do { if (s >= e) throw Error('cut short'); c = b[s++]; v += (c & 127) * m; m *= 128; } while (c > 127); return v; };
    while (s < e) {
      const t = num(), f = Math.floor(t / 8), w = t % 8; let v;
      if (w === 0) { const z = s; v = num(); if (v > 2 ** 53) { let n = 0n; for (let i = z, k = 0n; i < s; i++, k += 7n) n |= BigInt(b[i] & 127) << k; v = Number(BigInt.asIntN(64, n)); } } else if (w === 2) { const n = num(); if (s + n > e) throw Error('cut short'); v = b.subarray(s, s += n); } else if (w === 5) { v = 0; s += 4; } else if (w === 1) { v = 0; s += 8; } else throw Error('not a live feed');
      (o[f] ||= []).push(v);
    }
    return o;
  }
  static parse(b) {
    const R = Live.read, str = x => x ? new TextDecoder().decode(x) : '', m = R(b), h = R(m[1][0]), out = { t: h[3]?.[0] || 0, trips: [], until: {} };
    if (h[1001]) for (const p of R(h[1001][0])[2] || []) { const q = R(p), r = q[2] && R(q[2][0]); if (q[1] && r?.[2]) out.until[str(q[1][0])] = r[2][0]; }
    for (const e of m[2] || []) {
      const x = R(e); if (!x[3]) continue; const u = R(x[3][0]), d = R(u[1][0]), n = d[1001] && R(d[1001][0]);
      const miss = (u[2] || []).map(R).filter(z => z[5]?.[0] === 1).map(z => str(z[4]?.[0])), track = {};
      const late = {}, stops = (u[2] || []).map(y => { const z = R(y), h6 = z[6] && str(R(z[6][0])[2]?.[0]), tr = h6 && /^Track:\s*(\w{1,3})$/.exec(h6)?.[1]; if (tr) track[str(z[4]?.[0])] = tr; const ev = z[3] || z[2], dl = ev && R(ev[0])[1]?.[0]; if (dl != null && z[5]?.[0] !== 1) late[str(z[4]?.[0])] = dl; const k = z[1005] && str(R(z[1005][0])[1]?.[0]); if (k) track[str(z[4]?.[0])] = k; const a = z[2] && R(z[2][0])[2]?.[0], p = z[3] && R(z[3][0])[2]?.[0]; return { s: str(z[4]?.[0]), a: a || p, d: p || a, skip: z[5]?.[0] === 1 }; }).filter(y => y.s && y.a && !y.skip);
      out.trips.push({ id: str(d[1]?.[0]), date: str(d[3]?.[0]), r: str(d[5]?.[0]), gone: d[4]?.[0] === 3 || d[4]?.[0] === 7, on: !!n?.[2]?.[0], stops, miss, track, late, eid: str(x[1]?.[0]) });
    }
    return out;
  }
  async get(name, kind) {
    const c = new AbortController(), k = setTimeout(() => c.abort(), 12000);
    try { const r = await fetch(this.url[name.split(':')[0]](name.split(':')[1]), { signal: c.signal, cache: 'no-store' }); if (!r.ok) throw Error(r.status); return kind === 'json' ? await r.json() : new Uint8Array(await r.arrayBuffer()); } finally { clearTimeout(k); }
  }
  // Loads what is due. routes: the lines on screen, which are refreshed most often.
  async refresh(routes, now = Date.now()) {
    const due = (k, s) => now - (this.at[k] || 0) >= s * 1000, jobs = [], run = (k, f) => { this.at[k] = now; jobs.push(f().then(() => { delete this.fail[k]; }, e => { this.fail[k] = String(e.message || e); this.at[k] = now - 1e3 * 15; })); };
    for (const f of Live.FEEDS) { const near = !routes || [...routes].some(r => Live.feed(r) === f); if (due(f, near ? 25 : 170)) run(f, async () => { const x = Live.parse(await this.get('mta:' + f)); if (Math.abs(now / 1000 - x.t) > 600) throw Error('old data'); this.feeds[f] = x; }); }
    for (const f of ['lirr', 'mnr', 'ferry', 'njt']) if ((f !== 'njt' || this.njt) && routes && [...routes].some(r => Live.feed(r) === f)) {
      if (due(f, 30)) run(f, async () => { const x = Live.parse(await this.get(f)); if (Math.abs(now / 1000 - x.t) > 600) throw Error('old data'); this.rail[f] = x; });
      if (f !== 'ferry' && f !== 'njt' && due(f + 'alerts', 240)) run(f + 'alerts', async () => { this[f + 'News'] = Live.parseAlerts(await this.get(f + 'alerts', 'json'), f === 'lirr' ? 'lr' : 'mn'); });
    }
    if (due('path', 20)) run('path', async () => { this.path = Live.parsePath(await this.get('path', 'json')); });
    if (due('alerts', 240)) run('alerts', async () => { this.alerts = Live.parseAlerts(await this.get('alerts', 'json')); });
    if (due('lifts', 300)) run('lifts', async () => { this.lifts = { t: now / 1000, l: Live.parseLifts(await this.get('lifts', 'json'), now) }; });
    if (due('news', 120)) run('news', async () => { this.news = Live.parseNews(await this.get('news', 'json')); });
    await Promise.all(jobs); return jobs.length > 0;
  }
  static feed(r) { return r[0] === 'P' ? 'path' : r.startsWith('lrR') ? 'lirr' : r.startsWith('mnR') ? 'mnr' : r.startsWith('njR') ? 'njt' : r.startsWith('fyR') ? 'ferry' : ({ A: '-ace', C: '-ace', E: '-ace', H: '-ace', FS: '-ace', B: '-bdfm', D: '-bdfm', F: '-bdfm', FX: '-bdfm', M: '-bdfm', G: '-g', J: '-jz', Z: '-jz', N: '-nqrw', Q: '-nqrw', R: '-nqrw', W: '-nqrw', L: '-l', SI: '-si' })[r] || ''; }
  static parsePath(j) {
    const S = { NWK: 'PNWK', HAR: 'PHAR', JSQ: 'PJSQ', GRV: 'PGRV', NEW: 'PNEW', EXP: 'PEXP', HOB: 'PHOB', WTC: 'PWTC', CHR: 'PCHR', '09S': 'P09S', '14S': 'P14S', '23S': 'P23S', '33S': 'P33S' }, C = { '4D92FB': 'PBLU', '4D92FB,FF9900': 'PATW', 'FF9900,4D92FB': 'PATW', '65C100': 'PGRE', FF9900: 'PYEL', D93A30: 'PRED' }, out = [];
    if (!Array.isArray(j?.results)) throw Error('not a PATH feed');
    for (const r of j.results) for (const d of r.destinations || []) for (const m of d.messages || []) {
      const t = Date.parse(m.lastUpdated) / 1000 + +m.secondsToArrival, s = S[r.consideredStation], z = S[m.target]; if (!s || !z || !isFinite(t)) continue;
      out.push({ s, z, r: C[String(m.lineColor).toUpperCase()] || '', t, seen: Date.parse(m.lastUpdated) / 1000, late: /delay/i.test(m.arrivalTimeMessage || '') });
    }
    return out;
  }
  static parseAlerts(j, pre = '') {
    if (!Array.isArray(j?.entity)) throw Error('not an alert feed');
    const pick = t => { const l = t?.translation || []; return (l.find(x => x.language === 'en') || l[0])?.text || ''; }, out = [];
    for (const e of j.entity) {
      const a = e.alert; if (!a) continue; const m = a['transit_realtime.mercury_alert'] || {}, ents = a.informed_entity || [];
      const routes = [...new Set(ents.filter(x => pre || /^MTA ?(SBWY|NYCT)$|^MTASBWY$/.test(x.agency_id || 'MTASBWY')).map(x => x.route_id || x.trip?.route_id).filter(Boolean).map(x => pre ? pre + 'R' + x : x))], stops = [...new Set(ents.map(x => x.stop_id).filter(Boolean).map(s => pre ? pre + s : s.replace(/[NS]$/, '')))];
      const kind = m.alert_type || ''; if (!routes.length && !stops.length) continue;
      // Line and station together: a notice about the A at one station is not about the C there
      const pairs = ents.filter(x => pre || /^MTA ?(SBWY|NYCT)$|^MTASBWY$/.test(x.agency_id || 'MTASBWY')).map(x => [x.route_id || x.trip?.route_id, x.stop_id]).filter(x => x[0]).map(([r, s]) => [pre ? pre + 'R' + r : r, !s ? '' : pre ? pre + s : s.replace(/[NS]$/, '')]);
      out.push({ id: e.id, kind, ents: pairs, plan: /planned_work/.test(e.id) || /^planned/i.test(kind), head: pick(a.header_text), text: pick(a.description_text), when: pick(m.human_readable_active_period), routes, stops, on: (a.active_period || []).map(p => [+p.start || 0, +p.end || Infinity]) });
    }
    return out;
  }
  // PATH's own notices, the ones on its alerts page
  static parseNews(j) {
    if (!Array.isArray(j?.data)) throw Error('not a PATH notice feed');
    return j.data.map(x => String(x?.incidentMessage?.preMessage || '').replace(/<[^>]*>/g, ' ').trim()).filter(Boolean).map(t => ({ kind: 'PATH notice', plan: false, path: true, head: t, text: '', when: '', routes: [], stops: [], on: [] }));
  }
  // Alerts on these lines that apply at a moment (seconds since 1970), the most serious first
  // Elevators that are out of service now: number -> why, and when the MTA expects them back
  static parseLifts(list, now = Date.now()) {
    const m = new Map(), when = s => { const x = /^(\d+)\/(\d+)\/(\d+) (\d+):(\d+):\d+ ([AP])M$/.exec(s || ''); return x ? { day: `${x[3]}-${x[1].padStart(2, '0')}-${x[2].padStart(2, '0')}`, s: ((+x[4] % 12) + (x[6] === 'P' ? 12 : 0)) * 3600 + x[5] * 60 } : null; };
    for (const e of list) if (e.equipmenttype === 'EL' && e.isupcomingoutage !== 'Y') m.set(e.equipment, { why: e.reason || '', back: when(e.estimatedreturntoservice) });
    return m;
  }
  alertsFor(routes, stops, t) {
    const R = new Set([...routes].flatMap(r => [r, r.replace(/X$/, '')])), S = new Set(stops), rank = a => (a.plan ? 2 : 0) + (a.stops.some(s => S.has(s)) ? 0 : 1);
    return [...([...routes].some(r => r[0] === 'P') && Math.abs(t - Date.now() / 1000) < 10800 ? this.news : []), ...this.alerts, ...(this.lirrNews || []), ...(this.mnrNews || [])].filter(a => (a.path || (a.routes.length ? a.routes.some(r => R.has(r)) : a.stops.some(s => S.has(s)))) && (!a.on.length || a.on.some(([x, y]) => t >= x && t < y))).sort((a, b) => rank(a) - rank(b));
  }
  // The shortest believable time between two stops, in seconds
  hop(a, b) {
    if (!this.hops) { this.hops = {}; for (const l of this.base.lines) for (const r of l.rel) for (let i = 1; i < l.s.length; i++) { const k = l.s[i - 1] + l.s[i], d = r[i] - r[i - 1]; if (d > 0 && !(this.hops[k] <= d)) this.hops[k] = d; } }
    const p = this.base.stops[a], q = this.base.stops[b]; return Math.round(this.hops[a + b] * .65 || Math.hypot((p.y - q.y) * 110950, (p.x - q.x) * 84370) / 20);
  }
  // The timetable with live trains in it. now: { day, s } in New York; unix: the same moment in seconds.
  mix(now, unix) {
    const B = this.base, day = now.day, zero = unix - now.s, T = Object.assign(Object.create(B), { root: B }), lines = [...B.lines], extra = [], drop = new Map(), key = (r, dir, b) => `${r}|${dir}|${Math.round(b / 30)}`, sec = t => Math.round(t - zero);
    const net0 = B.net(day), fresh = f => this.feeds[f] && unix - this.feeds[f].t < 300;
    const dayNo = s => Date.UTC(+s.slice(0, 4), +s.slice(4, 6) - 1, +s.slice(6, 8)) / 864e5, today = dayNo(day.replace(/-/g, '')); let count = 0;
    // Where each printed train is, so a live one can be matched to it by line, direction and starting time
    const index = new Map(); B.lines.forEach((l, i) => { if (!l.rail && l.r[0] !== 'P' && fresh(Live.feed(l.r))) net0[i].forEach(t => { for (const k of [0, 1, -1]) { const q = key(l.r, l.d, t.b + k * 30); if (k === 0 || !index.has(q)) index.set(q, [i, t]); } }); });
    const until = {};
    for (const f of Live.FEEDS) if (fresh(f)) {
      const F = this.feeds[f]; for (const r in F.until) until[r === 'S' ? 'GS' : r] = sec(F.until[r]);
      for (const t of F.trips) {
        const r = B.routes[t.r] ? t.r : '', p = t.id.match(/^(-?\d+)_/), dir = /\.\.?N/.test(t.id) ? 0 : 1; if (!r) continue;
        const hit = p && t.date ? index.get(key(r, dir, Math.round(+p[1] * .6) + 86400 * (dayNo(t.date) - today))) : null; if (hit) drop.set(hit[1], 1); if (t.gone) continue;
        const st = t.stops.map(x => ({ s: x.s.replace(/[NS]$/, ''), d: sec(x.d) })).filter(x => B.stops[x.s]); if (st.length < 2) continue;
        // Feeds sometimes predict a second per stop. No train is quicker than about two thirds of the fastest printed run.
        let odd = 0; for (let i = 1; i < st.length; i++) { const least = st[i - 1].d + (st[i].d < now.s ? 0 : this.hop(st[i - 1].s, st[i].s)); if (st[i].d < least) { st[i].d = least; odd++; } }
        const plan = {}; if (hit) B.lines[hit[0]].s.forEach((s, i) => plan[s] = hit[1].b + hit[1].rel[i]);
        extra.push([{ k: 'line', r, d: dir, s: st.map(x => x.s) }, { b: st[0].d, rel: st.map(x => x.d - st[0].d), live: t.on && odd < 4 ? 2 : 1, plan, id: t.id }]); count++;
      }
    }
    // LIRR and Metro-North trains are matched by train number. The feed's times replace the printed ones, and its delay carries on to later stops.
    // NJ Transit too. Its trains are named by the feed's own number for the entry, and some come with a delay and no time.
    for (const f of ['lirr', 'mnr', 'ferry', 'njt']) {
      const F = this.rail[f]; if (!F || unix - F.t > 300) continue; const pre = { lirr: 'lr', mnr: 'mn', ferry: 'fy', njt: 'nj' }[f], id = f === 'njt' ? x => pre + (Live.NJ[x] || x) : x => pre + x, byNum = new Map(), numOf = t => +(f === 'ferry' ? t.id : f === 'mnr' || f === 'njt' ? t.eid : t.id.match(/_(\d+)(?:_|$)/) && t.id.startsWith('GO') ? t.id.match(/_\d+_(\d+)/)?.[1] : t.id.match(/^\d+/)?.[0]);
      B.lines.forEach((l, i) => { if (l.r.startsWith(pre + 'R')) net0[i].forEach(t => { if (t.num) { const k = t.num + '|' + Math.floor(t.b / 86400); byNum.set(k, [...(byNum.get(k) || []), [l, t]]); } }); });
      const todays = F.trips.filter(t => !t.date || Math.abs(dayNo(t.date.replace(/-/g, '')) - today) <= 1), hits = t => byNum.get(numOf(t) + '|' + (t.date ? dayNo(t.date.replace(/-/g, '')) - today : 0)) || [];
      for (const t of todays) if (t.gone) for (const h of hits(t)) drop.set(h[1], 1);
      for (const t of todays) {
        if (t.gone) continue; const seen = new Map(t.stops.map(x => [id(x.s), sec(x.d)])), track = Object.fromEntries(Object.entries(t.track || {}).map(([k, v]) => [id(k), v]));
        if (f === 'njt') for (const [l, p] of hits(t).slice(0, 1)) l.s.forEach((s, i) => { const k = Object.keys(t.late).find(x => id(x) === s); if (k != null && !seen.has(s)) seen.set(s, p.b + p.rel[i] + t.late[k]); });
        const h = hits(t).filter(([l]) => l.s.filter(s => seen.has(s)).length >= Math.min(2, seen.size)).sort((a, b) => b[0].s.filter(s => seen.has(s)).length - a[0].s.filter(s => seen.has(s)).length)[0];
        // NJ Transit: only a train that is surely the printed one. A number alone is not enough when the time is far off
        if (f === 'njt') { if (!h) continue; const [l, p] = h, i = l.s.findIndex(s => seen.has(s)), d = i < 0 ? NaN : seen.get(l.s[i]) - p.b - p.rel[i]; if (!(d > -1200 && d < 5 * 3600)) continue; }
        if (h && seen.size) {
          const [l, p] = h; let late = 0, last = -Infinity; drop.set(p, 1);
          const at = l.s.map((s, i) => { const plan = p.b + p.rel[i]; if (seen.has(s)) late = seen.get(s) - plan; return last = Math.max(last, plan + (seen.has(s) || i > l.s.findIndex(x => seen.has(x)) ? late : late)); }), gone = new Set((t.miss || []).map(id)), plan = {}; l.s.forEach((s, i) => plan[s] = p.b + p.rel[i]);
          const flags = l.s.map((s, i) => gone.has(s) ? 3 : l.p ? +l.p[i] : 0).join('');
          extra.push([{ k: 'line', rail: 1, r: l.r, d: l.d, s: l.s, m: l.m, ...(+flags ? { p: flags } : {}) }, { b: at[0], rel: at.map(x => x - at[0]), live: at[0] < now.s + 7200 ? 2 : 1, plan, id: f + t.id, num: p.num, peak: p.peak, track }]); count++;
        } else if (!h && t.stops.length > 1 && B.routes[pre + 'R' + t.r]) {
          const st = t.stops.map(x => ({ s: pre + x.s, d: sec(x.d) })).filter(x => B.stops[x.s]); if (st.length < 2 || st.some((x, i) => i && x.d < st[i - 1].d)) continue;
          extra.push([{ k: 'line', rail: 1, r: pre + 'R' + t.r, d: 0, s: st.map(x => x.s) }, { b: st[0].d, rel: st.map(x => x.d - st[0].d), live: 2, plan: {}, id: f + t.id, num: numOf(t) || 0, track }]); count++;
        }
      }
    }
    // PATH gives arrivals station by station, so each one becomes a train you can board there, with printed running times after it.
    // It is compared with the printed time only where one printed train is clearly the match
    const cut = {}, P = (this.path || []).filter(m => unix - m.seen < 300 && m.t > unix - 45);
    for (const m of P) {
      const dep = sec(m.t); let best = null, next = Infinity;
      B.lines.forEach((l, i) => { if (l.r[0] !== 'P' || l.s.at(-1) !== m.z) return; const j = l.s.indexOf(m.s); if (j < 0 || j === l.s.length - 1) return; for (const t of net0[i]) { const c = Math.abs(t.b + t.rel[j] - dep) + (m.r && l.r !== m.r ? 1e5 : 0); if (!best || c < best.c) { next = best?.c ?? Infinity; best = { c, l, j, t }; } else if (c < next) next = c; } });
      if (!best) continue; const { l, j, t } = best, o = t.rel[j]; cut[m.s + '|' + m.z] = Math.max(cut[m.s + '|' + m.z] ?? -Infinity, dep);
      extra.push([{ k: 'line', r: m.r || l.r, d: l.d, s: l.s.slice(j), only: true }, { b: dep, rel: t.rel.slice(j).map(x => x - o), live: 2, plan: best.c < 900 && best.c < next * .4 ? { [m.s]: t.b + o } : {}, note: m.late ? 'Delayed' : '' }]); count++;
    }
    for (const [l] of extra) lines.push(l);
    T.lines = lines; T.at = {}; lines.forEach((l, i) => l.s.forEach((s, j) => (T.at[s] ||= []).push([i, j]))); T.days = {}; T.live = { count, unix };
    const today_ = [...net0.map((ts, i) => { const r = lines[i].r, e = r[0] === 'P' || lines[i].rail || !fresh(Live.feed(r)) ? -Infinity : until[r] ?? until[r.replace(/X$/, '')] ?? -Infinity; return ts.filter(t => !drop.has(t) && t.b > e); }), ...extra.map(x => [x[1]])], none = extra.map(() => []), rest = {};
    T.net = d => d === day ? today_ : rest[d] ||= [...B.net(d), ...none];
    // Which trains may be boarded at a stop: a live PATH arrival only where it was reported, a printed one only after the last reported
const mine = new Set(); lines.forEach((l, i) => { if (l.r[0] === 'P' && !l.only) today_[i].forEach(t => mine.add(t)); });
    T.skip = (l, j, dep, t) => l.p ? B.skip(l, j) : l.only ? j > 0 : !t.live && l.r[0] === 'P' && mine.has(t) && dep <= (cut[l.s[j] + '|' + l.s.at(-1)] ?? -Infinity) + 90;
    return T;
  }
  // How a train compares with its printed time at one stop: { live, late in minutes }, or null for a timetable train
  static state(l) {
    if (l.trip.live !== 2) return null; const p = l.trip.plan?.[l.from]; return { late: p == null ? null : Math.round((l.dep - p) / 60), note: l.trip.note || '' };
  }
}
// NJ Transit's arrival and departure platforms, and the two levels at Secaucus, are one station here (MERGE in railgen.py)
Live.NJ = { 42545: '26326', 38174: '38187' };
Live.FEEDS = ['', '-ace', '-bdfm', '-g', '-jz', '-nqrw', '-l', '-si'];
if (typeof module !== 'undefined') module.exports = Live;
