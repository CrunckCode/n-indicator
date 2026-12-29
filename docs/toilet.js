// Public toilets: is one open, when does it open or close, and which are worth walking to. No screen code, so tests run without a phone.
// A row in restrooms.json: [id, lat, lon, name, where, hours, marks, floor]. tools/restroomgen.py explains each part.
const Toilet = {
  SHUT: 720 * 6e4, GONE: 90 * 864e5, // how long the phone remembers what its owner found: closed half a day, not there three months
  read: r => ({ id: r[0], y: r[1], x: r[2], n: r[3], w: r[4], h: r[5], k: r[6] || '', lv: r[7] || 0 }),
  // Station toilets keep their hours in a short form (toiletgen.js)
  hours: h => h === 'sub' ? [[127, 420, 720], [127, 780, 1140]] : Array.isArray(h) && !Array.isArray(h[0]) ? [[127, ...h]] : h,
  // day: 0 is Monday. m: minutes after midnight. { open: true, till } or { open: false, from, day } or { open: null } when nobody publishes the hours
  state(h, day, m) {
    if (h === 24) return { open: true, till: null }; if (!h || !h.length) return { open: null };
    const on = (d, l) => l[0] >> ((d + 7) % 7) & 1;
    let till = -1; for (const l of h) { if (on(day, l) && m >= l[1] && m < l[2]) till = Math.max(till, l[2]); if (on(day - 1, l) && m + 1440 < l[2]) till = Math.max(till, l[2] - 1440); }
    if (till >= 0) return { open: true, till, left: till - m };
    for (let d = 0; d < 8; d++) { const o = h.filter(l => on(day + d, l) && (d || l[1] > m)).map(l => l[1]); if (o.length) return { open: false, from: Math.min(...o), day: d }; }
    return { open: null };
  },
  // One toilet with everything known about it. y: not all year, so probably shut from November to March. l: open later in the warm months.
  // h: shut on many holidays. x: the city says it is out of use. why says which of these it is.
  at(t, day, m, date) {
    if (t.k.includes('x')) return { open: false, why: 'out' }; const month = +date.slice(5, 7), warm = month > 3 && month < 11;
    if (t.k.includes('y') && !warm) return { open: false, why: 'winter' }; if (t.k.includes('h') && Toilet.holiday(date)) return { open: null, why: 'holiday' };
    const s = Toilet.state(t.h, day, m); if (s.open === false && warm && t.k.includes('l') && t.h.some(l => l[0] >> day & 1 && m >= l[2] && m < l[2] + 300)) return { open: null, why: 'late' }; return s;
  },
  // The days on which libraries and offices in New York usually close
  holiday(date) {
    const [, mo, d] = date.split('-').map(Number), w = new Date(date + 'T12:00:00Z').getUTCDay(), nth = Math.ceil(d / 7);
    return ['1-1', '6-19', '7-4', '11-11', '12-24', '12-25', '12-31'].includes(mo + '-' + d) || w === 1 && (mo === 1 && nth === 3 || mo === 2 && nth === 3 || mo === 5 && d > 24 || mo === 9 && nth === 1 || mo === 10 && nth === 2) || w === 4 && mo === 11 && nth === 4;
  },
  // Nearest first. go: worth walking to now. shut: closed by its hours, by riders or by this phone's owner, or closing before one gets there.
  sort(all, me, { day, m, date, step = false, free = false, baby = false, mine = {}, says = () => null, now = Date.now(), secs, far = 5000 }) {
    const go = [], shut = [];
    for (const t of all) {
      if (step && !t.k.includes('s') || free && /[cf]/.test(t.k) || baby && !t.k.includes('b')) continue; const d = Math.hypot((t.y - me.y) * 110950, (t.x - me.x) * 84370); if (d > far) continue;
      const min = Math.max(1, Math.round(secs(d) / 60)), s = Toilet.at(t, day, m, date), own = Toilet.own(mine, t.id, now), said = own ? null : says(t.id);
      (own || said || s.open === false || s.open && s.till != null && s.left <= min ? shut : go).push({ ...t, m: d, min, s, own, said });
    }
    const by = (a, b) => a.m - b.m; return { go: go.sort(by), shut: shut.sort(by) };
  },
  own(mine, id, now) { const x = mine[id]; return x && now - x[1] < (x[0] === 'gone' ? Toilet.GONE : Toilet.SHUT) ? x[0] : null; },
  // The first to offer: the nearest that should be open for everyone, unless one with unknown hours is much closer. Customers only and airport ones come last
  best(go) { const all = go.filter(t => !/[ca]/.test(t.k)), o = all.find(t => t.s.open); return o && o.m < all[0].m * 1.5 + 300 ? o : all[0] || go[0] || null; },
};
if (typeof module !== 'undefined') module.exports = Toilet;
