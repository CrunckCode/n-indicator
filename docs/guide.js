// The thinking behind "Guide me", "I'm lost" and "Your trip now": distances, the arrow, the walk against the clock,
// the small street map and the spoken words. No screens here, so tests can run it without a phone.
const Guide = {
  // True north is about 12.6 degrees to the right of where a compass points in New York, so a compass reading is that much too high
  TILT: 12.6,
  metres(a, b) { return Math.hypot((a.y - b.y) * 110950, (a.x - b.x) * 84370); },
  // Direction from a to b in degrees from true north
  bearing(a, b) { return (Math.atan2((b.x - a.x) * 84370, (b.y - a.y) * 110950) * 180 / Math.PI + 360) % 360; },
  // Which way the top of the phone points, from a browser's orientation event. null when the phone cannot tell.
  heading(e, turn = 0) {
    let h = null;
    if (typeof e.webkitCompassHeading === 'number' && !isNaN(e.webkitCompassHeading) && !(e.webkitCompassAccuracy < 0)) h = e.webkitCompassHeading;
    else if (e.absolute && e.alpha != null) {
      const r = Math.PI / 180, a = e.alpha * r, b = (e.beta || 0) * r, g = (e.gamma || 0) * r;
      // The phone's top edge lying flat; once it is held upright, the way its back faces
      const up = Math.abs(Math.cos(b) * Math.cos(g)) < .5;
      const x = up ? -(Math.cos(a) * Math.sin(g) + Math.sin(a) * Math.sin(b) * Math.cos(g)) : -Math.sin(a) * Math.cos(b), y = up ? -(Math.sin(a) * Math.sin(g) - Math.cos(a) * Math.sin(b) * Math.cos(g)) : Math.cos(a) * Math.cos(b);
      h = Math.atan2(x, y) / r;
    }
    return h == null ? null : ((h + turn - Guide.TILT) % 360 + 360) % 360;
  },
  // The short way round from one angle to another, -180 to 180
  turn(from, to) { return ((to - from) % 360 + 540) % 360 - 180; },
  // Where something is, seen by the rider
  side(t) { const a = Math.abs(t); return a < 30 ? 'straight ahead' : a > 150 ? 'behind you' : t > 0 ? a < 65 ? 'ahead, to your right' : 'to your right' : a < 65 ? 'ahead, to your left' : 'to your left'; },
  compass(d) { return ['north', 'north-east', 'east', 'south-east', 'south', 'south-west', 'west', 'north-west'][Math.round(d / 45) % 8]; },
  // Streets are about 1.3 times the straight line. Feet up to a quarter of a mile, then miles.
  far(m) { const f = m * 3.281; return f < 1000 ? `${Math.max(10, Math.round(f / (f < 100 ? 10 : 50)) * (f < 100 ? 10 : 50))} ft` : `${(m / 1609).toFixed(1)} mi`; },
  // Seconds on foot: 80 metres a minute walking, 150 hurrying
  secs(m, fast) { return m * 1.3 / (fast ? 150 : 80) * 60; },
  // From the street to the platform: gates, stairs and finding the sign. Big stations take longer.
  inside(stops, sys) { return sys === 'njt' || sys === 'lirr' || sys === 'mnr' ? stops > 1 ? 300 : 120 : stops > 3 ? 240 : stops > 1 ? 180 : 90; },
  // Will I make it? trains: departure times still to come. m: metres to the entrance.
  verdict(now, trains, m, inside) {
    const walk = Guide.secs(m) + inside, run = Guide.secs(m, true) + inside * .7;
    const next = trains.filter(d => d > now), i = next.findIndex(d => d - now >= walk + 30), h = next.findIndex(d => d - now >= run + 15);
    if (!next.length) return { k: 'none' };
    const v = d => ({ dep: d, left: d - now, spare: d - now - walk });
    if (i === 0) return { k: 'walk', ...v(next[0]) };
    if (h === 0 && m < 1200) return { k: 'hurry', ...v(next[0]), then: next[i] };
    if (i > 0) return { k: 'next', ...v(next[i]), miss: next[i - 1] };
    return { k: 'none' };
  },
  // Entrances of one station, best first for someone standing at "me". dir: 0 north, 1 south (or toward New York / away for PATH).
  // An entrance that leads only to the other direction is left out.
  sort(list, me, { dir = null, step = false, out = false } = {}) {
    const use = list.filter(e => e.n && !e.k.includes(out ? 'n' : 'x') && (!step || 'er'.includes(e.k[0])));
    const right = use.filter(e => e.d == null || e.d === 2 || dir == null || e.d === dir);
    return (right.length ? right : use).map(e => ({ ...e, m: Guide.metres(me, e) })).sort((a, b) => a.m - b.m);
  },
  // streets.json unpacked: { n: name, p: [[lat, lon], ...], and its box }
  open(d) {
    return d.s.map(([k, y, x, ...f]) => {
      const p = [[y / 1e5, x / 1e5]]; for (let i = 0; i < f.length; i += 2) { y += f[i]; x += f[i + 1]; p.push([y / 1e5, x / 1e5]); }
      return { n: d.n[k], p, y0: Math.min(...p.map(q => q[0])), y1: Math.max(...p.map(q => q[0])), x0: Math.min(...p.map(q => q[1])), x1: Math.max(...p.map(q => q[1])) };
    });
  },
  // Streets that cross a box around a point
  streets(all, at, r) { const dy = r / 110950, dx = r / 84370; return all.filter(s => s.y1 > at.y - dy && s.y0 < at.y + dy && s.x1 > at.x - dx && s.x0 < at.x + dx); },
  // The two streets closest to a point, so a rider can say which corner they are at
  corner(all, at, r = 90) {
    const best = new Map();
    for (const s of Guide.streets(all, at, r)) if (!/walkway|greenway|trail\b/i.test(s.n)) for (let i = 1; i < s.p.length; i++) {
      const [a, b] = [s.p[i - 1], s.p[i]], ux = (b[1] - a[1]) * 84370, uy = (b[0] - a[0]) * 110950, vx = (at.x - a[1]) * 84370, vy = (at.y - a[0]) * 110950, l = ux * ux + uy * uy, f = l ? Math.max(0, Math.min(1, (vx * ux + vy * uy) / l)) : 0, m = Math.hypot(vx - f * ux, vy - f * uy);
      if (m < r && m < (best.get(s.n) ?? r)) best.set(s.n, m);
    }
    return [...best].sort((a, b) => a[1] - b[1]).slice(0, 2).map(q => q[0]);
  },
  // Station and street names as they are said, not as they are written
  spoken(t, lang = 'en') {
    const nth = n => n + (/1[123]$/.test(n) ? 'th' : { 1: 'st', 2: 'nd', 3: 'rd' }[n % 10] || 'th'), U = { en: ['feet', 'miles', 'minutes', 'minute'], es: ['pies', 'millas', 'minutos', 'minuto'] }[lang];
    let s = t.replace(/<[^>]*>/g, ' ').replace(/&#39;/g, "'").replace(/&amp;/g, 'and').replace(/→/g, ', ')
      .replace(/\b(\d+)(?= (?:St|Av|Rd|Dr|Pl|Street|Avenue)\b)/g, (_, n) => nth(+n)).replace(/\bSt(?= (?:George|Lawrence|Albans|James|Paul|Mary))/g, 'Saint').replace(/\bMt\b/g, 'Mount').replace(/\bSt\b/g, 'Street')
      .replace(/\bAv(e)?\b/g, 'Avenue').replace(/\bSq\b/g, 'Square').replace(/\bBlvd\b/g, 'Boulevard').replace(/\bPkwy\b/g, 'Parkway').replace(/\bHwy\b/g, 'Highway').replace(/\bPl\b/g, 'Place').replace(/\bRd\b/g, 'Road').replace(/\bCtr\b/g, 'Center').replace(/\bTpke\b/g, 'Turnpike').replace(/\bPATH\b/g, 'Path');
    if (U) s = s.replace(/(?<=\d )ft\b/g, U[0]).replace(/(?<=\d )mi\b/g, U[1]).replace(/(?<=\d )min\b/g, U[2]).replace(new RegExp('\\b1 ' + U[2], 'g'), '1 ' + U[3]);
    return s.replace(/([A-Za-z])-(?=[A-Z\d])/g, '$1, ').replace(/\s+/g, ' ').trim();
  },
};
if (typeof module !== 'undefined') module.exports = Guide;
