// Address book: finds a street address and the stations a rider can walk to from it.
// Everything is on the phone. Nothing typed is sent anywhere.
class Addresses {
  constructor(data, T) {
    this.areas = data.areas; this.T = T; this.near_ = new Map();
    this.zone = this.areas.map(a => a.endsWith('NJ') ? 'NJ' : /^(Brooklyn|Queens)$/.test(a) ? 'LI' : a);
    this.st = data.st;
    this.s = data.s.map(([name, area, dash, ...f]) => ({ name, area, dash, f, key: Addresses.key(name) }));
    for (const s of this.s) { s.bare = s.key.replace(/^[nsew] (?=\S+ )/, ''); s.tight = s.key.replace(/ /g, ''); s.other = Addresses.ALIAS[s.key] || (s.key === 'ave of the americas' ? '6 ave' : ''); }
  }
  static key(q) {
    const t = q.toLowerCase().replace(/[.'’]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
    return t && t.split(' ').map(w => Addresses.SHORT[w] || w.replace(/^(\d+)(st|nd|rd|th)$/, '$1')).join(' ');
  }
  // The house numbers kept for a street, unpacked: [number, lat, lon]
  points(s) {
    if (s.p) return s.p; const p = []; let a = 0, b = 0, c = 0;
    for (let i = 0; i < s.f.length; i += 3) { a += s.f[i]; b += s.f[i + 1]; c += s.f[i + 2]; p.push([a, 40.48 + b / 1e4, -74.27 + c / 1e4]); }
    return s.p = p;
  }
  static metres(a, b, c, d) { return Math.hypot((a - c) * 110950, (b - d) * 84370); }
  length(s) { const p = this.points(s); let y0 = 99, y1 = 0, x0 = 0, x1 = -99; for (const [, y, x] of p) { y0 = Math.min(y0, y); y1 = Math.max(y1, y); x0 = Math.min(x0, x); x1 = Math.max(x1, x); } return Addresses.metres(y0, x0, y1, x1); }
  // Where a house number is. ok is false when the street has no number near it.
  place(s, n) {
    const p = this.points(s);
    if (n == null) {
      const y = (p[0][1] + p.at(-1)[1]) / 2, x = (p[0][2] + p.at(-1)[2]) / 2, all = p.flatMap((q, i) => i ? [q, [0, (q[1] + p[i - 1][1]) / 2, (q[2] + p[i - 1][2]) / 2]] : [q]);
      const b = all.reduce((m, q) => Addresses.metres(q[1], q[2], y, x) < Addresses.metres(m[1], m[2], y, x) ? q : m); return { y: b[1], x: b[2], ok: true };
    }
    if (n <= p[0][0]) return { y: p[0][1], x: p[0][2], ok: p[0][0] - n <= (s.dash ? 2000 : 30), close: p[0][0] };
    const z = p.at(-1); if (n >= z[0]) return { y: z[1], x: z[2], ok: n - z[0] <= (s.dash ? 2000 : 30), close: z[0] };
    const i = p.findIndex(q => q[0] >= n), a = p[i - 1], b = p[i], f = (n - a[0]) / (b[0] - a[0]);
    return { y: a[1] + f * (b[1] - a[1]), x: a[2] + f * (b[2] - a[2]), ok: true };
  }
  // The street and area closest to a point, for a phone's own position
  where(y, x) {
    let b = { m: Infinity };
    for (const s of this.s) { const p = this.points(s); for (let i = 0; i < p.length; i++) {
      const a = p[i], c = p[i + 1] || a; if (Math.abs(a[1] - y) > .03 && Math.abs(c[1] - y) > .03) continue;
      const ux = (c[2] - a[2]) * 84370, uy = (c[1] - a[1]) * 110950, vx = (x - a[2]) * 84370, vy = (y - a[1]) * 110950, l = ux * ux + uy * uy, far = l > 250000, f = far || !l ? 0 : Math.max(0, Math.min(1, (vx * ux + vy * uy) / l)), m = Math.hypot(vx - f * ux, vy - f * uy);
      if (m < b.m) b = { m, street: s.name, area: this.areas[s.area] };
    } }
    let st = { m: Infinity }; for (const s of Object.values(this.T.stops)) { const m = Addresses.metres(y, x, s.y, s.x); if (m < st.m) st = { m, id: s.id }; }
    return b.m < 1200 ? { ...b, station: st.m } : { street: '', area: this.areas[this.st[st.id]] || `near ${this.T.stops[st.id].n}`, station: st.m };
  }
  static zip(z) { return z[0] === '0' ? 'NJ' : z === '10044' ? 'Roosevelt Island' : /^1169[12347]$/.test(z) ? 'Rockaway, Queens' : /^10[012]/.test(z) ? 'Manhattan' : /^103/.test(z) ? 'Staten Island' : /^104/.test(z) ? 'Bronx' : /^112/.test(z) ? 'Brooklyn' : /^11/.test(z) ? 'Queens' : ''; }
  // Which area the words after the street name point to, if any
  area(words) {
    const t = ' ' + words.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim() + ' ', z = t.match(/ (\d{5}) (\d{4} )?$/), code = z ? Addresses.zip(z[1]) : ''; if (code && code !== 'NJ') return code;
    const named = this.areas.find(a => t.includes(' ' + a.toLowerCase().replace(/,.*/, '') + ' ') && a !== 'East Newark, NJ') || (/ (nj|new jersey) /.test(t) ? 'NJ' : / (new york|nyc|manhattan) /.test(t) ? 'NYC' : code);
    return t.includes(' east newark ') ? 'East Newark, NJ' : named;
  }
  search(q, max = 12) {
    q = q.trim(); if (!q) return [];
    const [head, ...rest] = q.split(','), words = head.trim().split(/\s+/);
    // Try the whole line as a street, then without its last words (a town, a flat number, a zip code)
    for (let n = words.length; n > 0; n--) {
      const tail = words.slice(n).join(' '), hits = this.match(words.slice(0, n).join(' '), this.area([tail, ...rest].join(' ')), max);
      if (hits.length) return hits;
      if (words.length - n > 5) break;
    }
    return this.match(head, this.area(rest.join(' ')), max, true);
  }
  match(text, area, max, loose) {
    const out = [], tries = [], m = text.match(/^#?(\d+)(?:\s*-\s*(\d+)|-[a-z]\w*)?[a-z]?\s+(.+)$/i);
    if (m) tries.push([m[2] ? +m[1] * 1000 + +m[2] : +m[1], m[3], m[2] ? `${m[1]}-${m[2]}` : m[1]]);
    tries.push([null, text, '']);
    for (const [n, name, shown] of tries) {
      const k = Addresses.key(name); if (!k || (k.length < 2 && n == null) || (/^\d+$/.test(k) && n == null)) continue;
      const flat = k.replace(/ /g, ''), last = k.split(' ').at(-1), num = /^\d+$/.test(last);
      for (const s of this.s) {
        if (area && area !== this.areas[s.area] && !(area === 'NJ' && this.zone[s.area] === 'NJ') && !(area === 'NYC' && this.zone[s.area] !== 'NJ') && !(area === 'Queens' && this.areas[s.area] === 'Rockaway, Queens')) continue;
        let v = 9;
        for (const [x, add] of [[s.key, 0], [s.bare, this.areas[s.area] === 'Manhattan' ? 0 : .4], [s.other, 0]]) {
          if (!x) continue;
          const c = x === k ? 0 : x.startsWith(k + ' ') ? 1 : x.startsWith(k) ? num ? 3 : 1.2 : (' ' + x).includes(' ' + k + (num ? ' ' : '')) ? 2.2 : 9;
          v = Math.min(v, c + add);
        }
        if (v > 8 && flat.length > 3 && s.tight.startsWith(flat)) v = 1.5;
        if (v > 8 && loose && k.length > 4) { const e = Addresses.typos(k, s.key, 2); if (e <= (k.length > 7 ? 2 : 1)) v = 4 + e; }
        if (v > 8) continue;
        const m_ = s.dash && !shown.includes('-') ? (n > 99 ? Math.floor(n / 100) * 1000 + n % 100 : null) : s.dash || !shown.includes('-') ? n : +shown.split('-')[0], at = this.place(s, m_); if ((n != null && m_ == null) || (shown.includes('-') && !s.dash && this.zone[s.area] !== 'NJ')) at.ok = false; 
        out.push({ s, n, at, v: v + (at.ok ? 0 : 3) + (n != null && v < 1 ? -.5 : 0), label: (n == null ? '' : (s.dash && !shown.includes('-') && n > 99 ? `${Math.floor(n / 100)}-${String(n % 100).padStart(2, '0')}` : shown) + ' ') + s.name, area: this.areas[s.area] });
      }
    }
    const rank = a => ['Manhattan', 'Brooklyn', 'Queens', 'Bronx', 'Harrison, NJ', 'Newark, NJ', 'Jersey City, NJ', 'Hoboken, NJ'].indexOf(a.area) + 1 || 9;
    out.sort((a, b) => a.v - b.v || rank(a) - rank(b) || a.s.name.length - b.s.name.length || a.s.name.localeCompare(b.s.name, 'en', { numeric: true }));
    const seen = new Set(), good = out.some(o => o.at.ok && o.v < 3); return out.filter(o => { const k = o.label + o.area; if (seen.has(k) || (good && !o.at.ok)) return false; seen.add(k); return true; }).slice(0, max);
  }
  static typos(a, b, max) {
    if (Math.abs(a.length - b.length) > max) return 9; let p = [...Array(b.length + 1).keys()], pp;
    for (let i = 1; i <= a.length; i++) { const c = [i]; let low = i; for (let j = 1; j <= b.length; j++) { c[j] = Math.min(p[j] + 1, c[j - 1] + 1, p[j - 1] + (a[i - 1] === b[j - 1] ? 0 : /\d/.test(a[i - 1] + b[j - 1]) ? 9 : 1)); if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) c[j] = Math.min(c[j], pp[j - 2] + 1); low = Math.min(low, c[j]); } if (low > max) return 9; pp = p; p = c; }
    return p.at(-1);
  }
  // Seconds to walk between two points: streets are about 1.3 times the straight line, at 80 metres a minute
  static walk(m) { return Math.max(60, Math.round(m * 1.3 / 80) * 60); }
  // Stations a rider can walk to, nearest first, on the same side of the water
  near(at, area, max = 7) {
    const z = this.zone[this.areas.indexOf(area)], out = [];
    for (const p of Object.values(this.T.places)) {
      let b = null; for (const id of p.stops) { if (this.zone[this.st[id]] !== z || (Timetable.step && !Timetable.step[id])) continue; const s = this.T.stops[id], m = Addresses.metres(at.y, at.x, s.y, s.x); if (!b || m < b.m) b = { id: p.id, stop: id, m }; }
      if (b) out.push({ ...b, walk: Addresses.walk(b.m) });
    }
    out.sort((a, b) => a.m - b.m); if (!out.length) return out;
    const lim = Math.max(1500, out[0].walk + 600); const ok = out.filter((o, i) => i === 0 || o.walk <= lim);
    // PATH is a cheaper trip from New Jersey, so its nearest station always counts, even behind seven subway stations
    // Railroad stations add one choice, the closest: they are a real option but should not crowd out the subway
    const kind = o => this.T.stops[o.stop].s, city = ok.filter(o => kind(o) === 'sub' || kind(o) === 'path'), path = city.find(o => kind(o) === 'path'), few = city.slice(0, max); if (path && !few.includes(path)) few.push(path);
    if (!city.length) return ok.slice(0, 4); const rail = ok.find(o => !city.includes(o) && kind(o) !== 'fry'), boat = ok.find(o => kind(o) === 'fry'); if (rail) few.push(rail); if (boat) few.push(boat); return few.sort((a, b) => a.m - b.m);
  }
  // Which stations to use at each end. a and b are lists from near(), or one fixed station with no walk.
  // Weighs time to the door, plus a little for walking and for paying a second fare.
  best(day, a, b, t0) {
    const T = this.T, out = [];
    for (const f of a) for (const t of b) {
      if (f.id === t.id) continue; let sum = 0, n = 0, j0;
      for (const d of [0, 480]) { const j = T.plan(day, f.id, t.id, t0 + d + f.walk); if (j && !(t.walk && j.legs.at(-1).outside === 1) && !(f.walk && j.legs[0].outside === 1)) { sum += j.arr + t.walk - t0 - d; n++; j0 ||= j; } }
      if (!n) continue; const time = sum / n, { total, guess: fare } = T.fare(j0, day), more = T.fare(j0, day).more;
      out.push({ from: f, to: t, time, fare, cost: { total, more }, trains: j0.trains, score: time + 240 * (j0.trains - 1) + .3 * (f.walk + t.walk) + 120 * fare });
    }
    return out.sort((x, y) => x.score - y.score);
  }
}
Addresses.SHORT = { street: 'st', str: 'st', saint: 'st', avenue: 'ave', av: 'ave', aven: 'ave', road: 'rd', place: 'pl', boulevard: 'blvd', drive: 'dr', lane: 'ln', court: 'ct', parkway: 'pkwy', pky: 'pkwy', terrace: 'ter', expressway: 'expy', crescent: 'cres', circle: 'cir', highway: 'hwy', turnpike: 'tpke', tnpk: 'tpke', concourse: 'conc', plaza: 'plz', square: 'sq', green: 'grn', alley: 'aly', promenade: 'prom', trail: 'trl', cove: 'cv', southwest: 'sw', southeast: 'se', northwest: 'nw', northeast: 'ne', heights: 'hts', mount: 'mt', fort: 'ft', beach: 'bch', north: 'n', south: 's', east: 'e', west: 'w', center: 'ctr', centre: 'ctr', gardens: 'gdns', extension: 'ext', doctor: 'dr', first: '1', second: '2', third: '3', fourth: '4', fifth: '5', sixth: '6', seventh: '7', eighth: '8', ninth: '9', tenth: '10', eleventh: '11', twelfth: '12' };
Addresses.ALIAS = { 'adam clayton powell jr blvd': '7 ave', 'frederick douglass blvd': '8 ave', 'lenox ave': 'malcolm x blvd', 'central park w': '8 ave', 'joe dimaggio hwy': 'w side hwy' };
if (typeof module !== 'undefined') module.exports = Addresses;
