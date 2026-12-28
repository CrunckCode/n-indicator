// exits.json: every station entrance and exit the app knows, with the street corner it is at. signs.json: what the signs call each direction.
// usage (after streetgen.py): node exitgen.js <data.ny.gov i9wp-a4ja as json> <data.ny.gov 39hk-dx4f as json> <osm-entrances.json from osmentrances.py>
// Subway: MTA 'Subway Entrances and Exits'. PATH and railroads, and which subway stairs serve only one direction: OpenStreetMap (ODbL).
// Each row: [lat, lon, kind, corner, direction]. Kind: s stairs, e elevator, c escalator, r ramp, o other; then x when nobody may
// go in, n when nobody may go out. Direction: 0 or 1 when it leads only to trains that way, 2 when it is known to lead to both.
const fs = require('fs'), R = require('../docs/router.js'), Ad = require('../docs/addr.js'), read = f => JSON.parse(fs.readFileSync(f));
const T = new R(read('../docs/timetable.json')), A = new Ad(read('../docs/addresses.json'), T), [mta, stations, osm] = process.argv.slice(2).map(read), M = Ad.metres;
const kind = { Stair: 's', Elevator: 'e', Escalator: 'c', 'Stair/Escalator': 'c', Ramp: 'r', 'Stair/Ramp': 'r', 'Stair/Ramp/Walkway': 'r', Walkway: 'r' }, out = {}, signs = {};
for (const s of stations) for (const id of s.gtfs_stop_id.split(/; */)) signs[id] = [s.north_direction_label, s.south_direction_label];
const B = { M: /Manhattan|Roosevelt/, B: /Brooklyn/, Q: /Queens/, Bx: /Bronx/, SI: /Staten/ };
// The two streets closest to a point, as a corner: from the street map, or from the address list where that has none
const Gd = require('../docs/guide.js'), ST = Gd.open(read('../docs/streets.json'));
function corner(y, x, boro) {
  const c = Gd.corner(ST, { y, x }, 70); if (c.length > 1 || (c.length && !A.s.length)) return c.join(' and ');
  const best = new Map();
  for (const st of A.s) {
    if (B[boro] && !B[boro].test(A.areas[st.area])) continue; const p = A.points(st);
    for (let i = 0; i < p.length; i++) {
      const a = p[i], c = p[i + 1] || a; if (Math.abs(a[1] - y) > .02 && Math.abs(c[1] - y) > .02) continue;
      const ux = (c[2] - a[2]) * 84370, uy = (c[1] - a[1]) * 110950, vx = (x - a[2]) * 84370, vy = (y - a[1]) * 110950, l = ux * ux + uy * uy, far = l > 250000, f = far || !l ? 0 : Math.max(0, Math.min(1, (vx * ux + vy * uy) / l)), m = Math.hypot(vx - f * ux, vy - f * uy);
      if (m < (best.get(st.name) ?? 90)) best.set(st.name, m);
    }
  }
  return [...best].sort((a, b) => a[1] - b[1]).slice(0, 2).map(q => q[0].replace(/^Nj /, 'NJ ')).join(' and ');
}
// OpenStreetMap describes subway stairs like "F,<F>,M trains Uptown & Queens" or "all 1,2,3 trains", with ; between groups
const groups = t => (t || '').split(';').map(p => p.trim().match(/^(all )?(.*?) trains?\b\s*(?:to )?(.*)$/)).filter(Boolean).map(m => ({ all: !!m[1], lines: m[2].replace(/[<>]/g, '').split(/[,\s]+/), to: m[3] }));
const NORTH = /^(Uptown|The Bronx|Wakefield|Pelham|242nd|Forest Hills|Queens|Flushing|Jamaica|8th Avenue)/, SOUTH = /^(Downtown|Brooklyn$|Euclid|Flatbush|Bay Ridge|Canarsie|Church|Broad Street|Coney)/;
const unknown = new Map();
function way(to, sign) {
  if (/ or /.test(to)) return null; const head = to.split(' & ')[0], hit = sign ? sign.findIndex(l => l === to || l === head) : -1;
  if (hit >= 0) return hit; if (sign && head === 'Manhattan' && sign.includes('Inbound')) return sign.indexOf('Inbound');
  if (NORTH.test(to)) return 0; if (SOUTH.test(to)) return 1; unknown.set(to + ' ' + sign, (unknown.get(to + ' ' + sign) || 0) + 1); return null;
}
const stairs = osm.filter(e => /trains?\b/.test(e[3].description || '')), count = { both: 0, one: 0, none: 0 };
let n = 0, named = 0;
for (const e of mta) for (const s of e.gtfs_stop_id.split(/; */)) {
  if (!T.stops[s]) { console.log('no stop', s); continue; } const y = +e.entrance_latitude, x = +e.entrance_longitude; if (M(y, x, T.stops[s].y, T.stops[s].x) > 900) { console.log('far', s, e.stop_name); continue; }
  const lines = e.daytime_routes ? new Set([...T.stops[s].routes].map(r => T.routes[r].b)) : new Set(); let d = null;
  const near = stairs.map(o => [M(y, x, o[1], o[2]), groups(o[3].description).filter(g => g.lines.some(l => lines.has(l)))]).filter(o => o[0] < 18 && o[1].length).sort((a, b) => a[0] - b[0])[0];
  if (near) { const g = near[1], ds = g.map(q => q.all && !q.to ? 2 : way(q.to, signs[s])); d = ds.includes(2) || (ds.includes(0) && ds.includes(1)) ? 2 : ds.includes(null) ? null : ds[0]; }
  count[d === 2 ? 'both' : d == null ? 'none' : 'one']++; const c = corner(y, x, e.borough); n++; if (c) named++;
  const row = [+y.toFixed(5), +x.toFixed(5), (kind[e.entrance_type] || 'o') + (e.entry_allowed === 'NO' ? 'x' : '') + (e.exit_allowed === 'NO' ? 'n' : ''), c]; if (d != null) row.push(d); (out[s] ||= []).push(row);
}
// A direction must keep a way in. Where the map data leaves one with none, the station's stairs are treated as unknown.
for (const [s, l] of Object.entries(out)) for (const d of [0, 1]) if (l.some(e => e[4] === 0 || e[4] === 1) && !l.some(e => !e[2].includes('x') && (e[4] == null || e[4] === 2 || e[4] === d)) && signs[s]?.[d] !== 'Last Stop') { console.log('one side only', s, T.stops[s].n, d, JSON.stringify(l.map(e => e[4]))); for (const e of l) if (e[4] !== 2) e.length = 4; }
console.log({ n, named, stops: Object.keys(out).length, ...count, unknown: [...unknown].join(' | ') });
// Harrison: two platforms with tracks between them and no way across, checked by hand. The south-west building opened in 2024.
const HAND = { PHAR: [[40.73927, -74.15523, 'o', 'Frank E Rodgers Blvd, east side', 0], [40.73905, -74.1558, 'o', 'Frank E Rodgers Blvd, west side', 0], [40.73983, -74.15547, 'o', 'Frank E Rodgers Blvd, east side', 1], [40.73955, -74.15582, 'o', 'Frank E Rodgers Blvd, west side', 1]] };
const side = (s, y, x) => { const a = Math.atan2((x - s.x) * 84370, (y - s.y) * 110950) * 180 / Math.PI; return M(y, x, s.y, s.x) < 12 ? 'Main entrance' : `Station, ${['north', 'north-east', 'east', 'south-east', 'south', 'south-west', 'west', 'north-west'][Math.round(a / 45 + 8) % 8]} side`; };
const have = {};
for (const s of Object.values(T.stops)) {
  if (['sub', 'fry'].includes(s.s)) continue; have[s.s] ||= [0, 0]; have[s.s][1]++; let l = HAND[s.id];
  if (!l) {
    const big = T.places[s.c].stops.length > 1 || s.routes.size > 3 || /Penn|Grand Central|World Trade|Hoboken|Atlantic|Secaucus|Jamaica/.test(s.n);
    l = osm.map(e => ({ e, m: M(s.y, s.x, e[1], e[2]) })).filter(({ e, m }) => {
      const t = e[3], net = `${t.network || ''} ${t.operator || ''}`, sub = /NYC Subway|New York City Transit/.test(net) || /trains?\b/.test(t.description || '');
      if (m > (big ? 260 : 170) || /exit only/i.test(t.description || '')) return false;
      if (s.s === 'path') return /PATH/.test(`${net} ${t.description || ''} ${t.name || ''}`) || (!sub && !net.trim() && ['PWTC', 'PNWK'].includes(s.id));
      if (sub || /PATH/.test(net + (t.name || ''))) return false; const own = { lirr: /LIRR|Long Island/, mnr: /Metro-North/, njt: /NJ ?T|New Jersey Transit/, lrt: /Light Rail|NJ ?T/ }[s.s]; return !net.trim() || own.test(net) || !/LIRR|Long Island|Metro-North|NJ ?T|Amtrak|AirTrain|SEPTA|MTA/.test(net);
    }).map(({ e }) => {
      const t = e[3]; let d = null; if (s.s === 'path' && t.description) { const g = groups(t.description).filter(q => q.lines.includes('PATH')); if (g.length) d = g[0].all && !g[0].to ? 2 : /New Jersey/.test(g[0].to) ? 1 : /Uptown|New York/.test(g[0].to) ? 0 : null; }
      const row = [+e[1].toFixed(5), +e[2].toFixed(5), 'o', corner(e[1], e[2]) || side(s, e[1], e[2])]; if (d != null) row.push(d); return row;
    });
  }
  // Two doors of one building are one entrance
  l = l.filter((e, i) => !l.slice(0, i).some(o => M(o[0], o[1], e[0], e[1]) < 9 && o[4] === e[4])); if (l.length) { out[s.id] = l; have[s.s][0]++; }
}
console.log('stations with entrances', JSON.stringify(have));
fs.writeFileSync('../docs/exits.json', JSON.stringify(out)); fs.writeFileSync('../docs/signs.json', JSON.stringify(signs));
for (const s of ['127', 'R16', '725', 'D17', '418', 'D19', 'PHAR', 'P14S', 'PWTC', 'PNWK', 'PGRV', 'PHOB', 'PJSQ', 'P33S']) console.log(s, T.stops[s].n, (out[s] || []).map(q => `${q[2]} ${q[3]} ${q[4] ?? '-'}`).join(' | '));
