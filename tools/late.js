// Counts how late the live trains are now, for "How late is it usually?". GitHub runs this every quarter of an hour (.github/workflows/late.yml).
// node late.js late.json   reads the file if it is there, adds one check of every running train, and writes it again.
// Kept: "line|kind of day|hour" -> n: checks by lateness (under 2 min, 2 to 5, 5 to 10, 10 to 20, more), d: on how many days, l: the last of those days.
const fs = require('fs'); global.Timetable = require('../docs/router.js'); const Live = require('../docs/live.js'), MTA = 'https://api-endpoint.mta.info/Dataservice/mtagtfsfeeds/', file = process.argv[2] || 'late.json', MOST = 3000;
const URLS = { mta: f => `${MTA}nyct%2Fgtfs${f || ''}`, lirr: () => MTA + 'lirr%2Fgtfs-lirr', mnr: () => MTA + 'mnr%2Fgtfs-mnr', path: () => 'https://www.panynj.gov/bin/portauthority/ridepath.json' };
// New York time now, as the app counts it
const clock = t => { const p = Object.fromEntries(new Intl.DateTimeFormat('en-US', { timeZone: 'America/New_York', hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit' }).formatToParts(t).map(x => [x.type, x.value])); return { day: `${p.year}-${p.month}-${p.day}`, s: +p.hour * 3600 + +p.minute * 60 + +p.second }; };
const kind = (T, day) => { const w = new Date(day + 'T12:00Z').getUTCDay(); return T.meta.hol[day] || w === 0 ? 'U' : w === 6 ? 'S' : 'W'; }, box = m => m < 2 ? 0 : m < 5 ? 1 : m < 10 ? 2 : m < 20 ? 3 : 4;
// How late each running train is at the next stop it has a printed time for: [line, minutes]
function lateness(T, now) {
  const out = []; for (let i = T.root.lines.length; i < T.lines.length; i++) {
    const L = T.lines[i], [t] = T.net(now.day)[i]; if (!t || t.live !== 2) continue; const k = L.s.findIndex((s, n) => t.b + t.rel[n] >= now.s - 30 && t.plan[s] != null); if (k < 0) continue;
    const at = t.b + t.rel[k]; if (at > now.s + 900) continue; const late = (at - t.plan[L.s[k]]) / 60; if (late > -15 && late < 120) out.push([L.r, late]);
  } return out;
}
function add(D, list, T, now) {
  for (const [r, m] of list) { const x = D.c[`${r}|${kind(T, now.day)}|${Math.floor(now.s / 3600)}`] ||= { n: [0, 0, 0, 0, 0], d: 0, l: '' }; x.n[box(m)]++; if (x.l !== now.day) { x.d++; x.l = now.day; } if (x.n.reduce((a, b) => a + b, 0) > MOST) x.n = x.n.map(v => Math.round(v / 2)); } // old checks count for less and less
  D.at = now.day; D.from ||= now.day; return D;
}
if (require.main === module) (async () => {
  const T = new Timetable(require('../docs/timetable.json')), live = new Live(T, URLS), F = [...Live.FEEDS.map(f => ['mta:' + f, x => live.feeds[f] = Live.parse(x)]), ['lirr', x => live.rail.lirr = Live.parse(x)], ['mnr', x => live.rail.mnr = Live.parse(x)]];
  await Promise.all([...F.map(([n, f]) => live.get(n).then(f).catch(e => console.log(n || 'subway', 'gave no answer:', e.message))), live.get('path', 'json').then(j => live.path = Live.parsePath(j)).catch(e => console.log('path gave no answer:', e.message))]);
  const unix = Date.now() / 1000, now = clock(new Date()), list = lateness(live.mix(now, unix), now); if (!list.length) { console.log('No live train could be compared. Nothing was changed.'); if (!fs.existsSync(file)) process.exit(1); return; }
  let D = null; try { D = JSON.parse(fs.readFileSync(file, 'utf8')); } catch { /* the first time */ } if (D?.v !== 1) D = { v: 1, from: '', at: '', c: {} };
  fs.writeFileSync(file, JSON.stringify(add(D, list, T, now))); const n = {}; for (const [r, m] of list) (n[r] ||= []).push(Math.round(m)); console.log(now.day, Math.floor(now.s / 3600) + ' h,', list.length, 'trains,', Object.keys(D.c).length, 'boxes'); console.log(Object.entries(n).map(([r, l]) => `${r}: ${l.sort((a, b) => a - b)[l.length >> 1]}`).join(', '));
})();
module.exports = { lateness, add, box, kind, clock };
