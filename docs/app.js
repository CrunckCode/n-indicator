{
const $ = id => document.getElementById(id), esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const load = (k, d) => { try { return JSON.parse(localStorage.getItem('ni-' + k)) ?? d; } catch { return d; } };
const keep = (k, v) => { try { localStorage.setItem('ni-' + k, JSON.stringify(v)); } catch {} if (k === 'saved' || Account.KEYS.includes(k)) keep.told?.(); };
{ const t = load('theme', ''); if (t) document.documentElement.dataset.theme = t; window.Phone?.look?.(t); const z = load('size', ''); if (z) document.documentElement.dataset.size = z; }
const VERSION = '22.1';
let T, A, live, places = [], tracks, sel = null, plain_ = false, mapReady, count = 8, shown = [], early = false;
const S = { from: 'PHAR', to: 'PWTC', fromAs: '', toAs: '', fromAt: null, toAt: null, fromPin: '', toPin: '', stn: 'PHAR', stnAt: null, seg: 'rail', now: true, day: '', time: '' };
let ACC = null, stepOn = load('step', false);
let saved = load('saved', []), recent = load('recent', []), recentAt = load('recent-at', []);
const TRIPS = [['PHAR', '127', '', 'Times Square'], ['PHAR', 'PWTC'], ['PHAR', 'P33S'], ['PWTC', 'PHAR'], ['P33S', 'PHAR']];

// New York clock, wherever the phone is
const clock = () => {
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-US', { timeZone: 'America/New_York', hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit' }).formatToParts(new Date()).map(x => [x.type, x.value]));
  return { day: `${p.year}-${p.month}-${p.day}`, s: +p.hour * 3600 + +p.minute * 60 + +p.second };
};
const parts = s => { const m = Math.floor(s / 60) % 1440, h = Math.floor(m / 60); return [`${h % 12 || 12}:${String(m % 60).padStart(2, '0')}`, h < 12 ? 'am' : 'pm']; };
const tm = s => parts(s).join(' '), tms = s => { const [a, b] = parts(s); return `${a}<small>${b}</small>`; };
const mins = s => Math.max(0, Math.floor(s / 60)), dur = s => { const m = Math.round(s / 60); return m < 60 ? `${m} min` : `${Math.floor(m / 60)} h ${m % 60} min`; };
const money = n => '$' + n.toFixed(2);
const badge = id => { const r = T.routes[id]; return `<span class="b${id[0] === 'P' || r.rail ? ' p' : ''}" style="background:${r.c};color:${r.t}">${esc(r.b)}</span>`; };
// The name of the system after a station's name, wherever it is not the subway
const SYS = { path: 'PATH', lirr: 'LIRR', mnr: 'Metro-North', njt: 'NJ Transit', lrt: 'Light Rail', fry: 'Ferry' };
const pn = id => { const p = T.places[id]; return esc(p.name) + (SYS[p.sys] ? ` <em>${SYS[p.sys]}</em>` : ''); };
const isRail = r => !!T.routes[r].rail, nameR = r => { const s = T.sys(r); return s === 'path' ? 'PATH train' : s === 'sub' ? `${T.routes[r].b} train` : s === 'fry' ? `${T.routes[r].n} ferry` : `${SYS[s]} train`; };
// Line badges of a station. A railroad shows its name once, not once for each branch.
const badges = rs => [...new Map([...rs].map(r => [isRail(r) ? T.routes[r].b : T.routes[r].b + T.routes[r].c, r])).values()].sort().map(badge).join('');
// A fare in words. Where the app has no official price it says which ticket is extra.
const cost = f => [f.total ? money(f.total) : '', ...(f.more || []).map(x => `${x} ticket`)].filter(Boolean).join(' + ');
const plain = id => T.places[id].name.replace('Newark Penn Station', 'Newark');
const nameOf = (id, as, at) => at ? `${esc(at.label)} <em>${at.me ? meNote(at) : esc(at.area)}</em>` : as ? `${esc(as)} <em>${esc(T.places[id].name)}</em>` : pn(id);
const meNote = at => (at.street ? `near ${esc(at.street)}` : esc(at.area)) + (Date.now() - at.t > 6e5 ? `, at ${tm(clock().s - Math.round((Date.now() - at.t) / 1000) + 864e5)}` : '');
// How an end is named inside a sentence
const said = end => S[end + 'At']?.me ? 'where you are' : esc(S[end + 'As']);
// One end of a trip: a station, a famous place (as) or an address (at)
const put = (end, id, as = '', at = null) => { S[end] = id; S[end + 'As'] = at ? at.label : as; S[end + 'At'] = at; S[end + 'Pin'] = ''; ends = null; };
const trip = () => [S.from, S.to, S.fromAs, S.toAs, S.fromAt, S.toAt];
const spotKey = (id, at) => at ? at.me ? 'me' : at.label + '|' + at.area : id, tripKey = t => spotKey(t[0], t[4]) + '>' + spotKey(t[1], t[5]);
let ends = null, book;
const addresses = () => book ||= fetch('addresses.json').then(r => r.json()).then(d => A = new Addresses(d, T)).catch(() => { book = null; });
// With an address at either end, choose the stations that make the whole trip best, walks included
function aim(w) {
  if (!S.fromAt && !S.toAt) { ends = null; return true; }
  if (!A) { addresses().then(a => a && show()); return false; }
  const key = JSON.stringify([stepOn, tripKey(trip()), S.fromAt?.t, S.toAt?.t, S.fromPin, S.toPin, w.day, Math.floor(w.s / 900), S.fromAt ? '' : S.from, S.toAt ? '' : S.to]);
  if (ends?.key === key) return true;
  const both = S.fromAt && S.toAt, list = (at, id) => at ? A.near(at, at.area, both ? 4 : 7) : [{ id, stop: T.places[id].stops[0], walk: 0, m: 0 }];
  const a = list(S.fromAt, S.from), b = list(S.toAt, S.to);
  const pairs = A.best(w.day, a, b, w.s), pick = pairs.find(p => (!S.fromPin || p.from.id === S.fromPin) && (!S.toPin || p.to.id === S.toPin)) || pairs[0];
  const y = (at, id) => at || (s => ({ y: s.y, x: s.x }))(T.stops[T.places[id].stops[0]]), p = y(S.fromAt, S.from), q = y(S.toAt, S.to);
  const zone = (at, id) => A.zone[at ? A.areas.indexOf(at.area) : A.st[T.places[id].stops[0]]], foot = zone(S.fromAt, S.from) === zone(S.toAt, S.to) ? Addresses.walk(Addresses.metres(p.y, p.x, q.y, q.x)) : Infinity;
  ends = { key, a, b, pairs, pick, foot };
  if (pick) { S.from = pick.from.id; S.to = pick.to.id; } else { S.from = a[0].id; S.to = b[0].id; }
  return true;
}
const lead = () => S.fromAt && ends?.pick ? ends.pick.from.walk : 0, tail = () => S.toAt && ends?.pick ? ends.pick.to.walk : 0;
const min = s => `${Math.round(s / 60)} min`, miles = m => { const n = m * 1.3 / 1609; return n < .1 ? 'very close' : `${n.toFixed(1)} mile${n.toFixed(1) === '1.0' ? '' : 's'}`; };
const heading = (a, b) => ['north', 'north-east', 'east', 'south-east', 'south', 'south-west', 'west', 'north-west'][Math.round(Math.atan2((b.x - a.x) * .758, b.y - a.y) / Math.PI * 4 + 8) % 8];
const guide = (a, b) => `<a class="ext" href="https://www.google.com/maps/dir/?api=1&amp;origin=${a.y.toFixed(5)},${a.x.toFixed(5)}&amp;destination=${b.y.toFixed(5)},${b.x.toFixed(5)}&amp;travelmode=walking" target="_blank" rel="noopener">Street by street in Google Maps</a>`;
const stn = o => T.stops[o.stop], sname = o => esc(stn(o).n) + (SYS[stn(o).s] ? ' ' + SYS[stn(o).s] : '');
// The answer to "which station": where to start, where to get off, and what the other choices would cost
function door() {
  if (!ends) return ''; const { pick, pairs, a, b, foot } = ends, out = [];
  if (!pick) return `<div class="door"><p><b>Walk it.</b> ${esc(S.fromAs || plain(S.from))} and ${esc(S.toAs || plain(S.to))} share the same nearest station, ${esc(plain(S.from))}. It is about ${min(foot)} on foot.</p></div>`.replace(/My location and|and My location/g, x => x.replace('My location', 'where you are'));
  if (foot <= pick.time) out.push(`<p><b>Walking is quicker.</b> The whole way is about ${min(foot)} on foot. By train it is about ${min(pick.time)}.</p>`);
  if (S.fromAt) out.push(`<p>Start at <b>${sname(pick.from)}</b>, ${min(pick.from.walk)} walk from ${said('from')}.</p>`);
  if (S.toAt) out.push(`<p>Get off at <b>${sname(pick.to)}</b>, then walk ${min(pick.to.walk)} to ${said('to')}.</p>`);
  const why = (end, near) => {
    const mine = pick[end]; if (near.id === mine.id) return ''; const o = pairs.find(p => p[end].id === near.id && p[end === 'to' ? 'from' : 'to'].id === pick[end === 'to' ? 'from' : 'to'].id); if (!o) return '';
    const dt = Math.round((o.time - pick.time) / 60), df = o.fare - pick.fare, bits = []; if (dt > 0) bits.push(`takes about ${dt} min longer in all`); if (df > 0) bits.push(`costs ${money(df)} more`); if (dt < 0 && df <= 0) bits.push(o.trains > pick.trains ? 'needs one more change' : 'means more walking'); if (dt < 0 && df > 0) bits.push(`saves only ${-dt} min`); if (!bits.length) bits.push('is no faster in all');
    return `<p class="why">The nearest station is ${sname(near)}, ${min(near.walk)} walk, but it ${bits.join(' and ')}.</p>`;
  };
  if (S.fromAt && !S.fromPin) out.push(why('from', a[0])); if (S.toAt && !S.toPin) out.push(why('to', b[0]));
  for (const [end, at, list] of [['from', S.fromAt, a], ['to', S.toAt, b]]) {
    if (at && pick[end].walk > 1500) out.push(`<p class="why">No station is close to ${said(end)}. A bus or a taxi may be better for the last part.</p>`);
    if (!at || list.length < 2) continue; const other = end === 'to' ? 'from' : 'to';
    const rows = list.map(n => pairs.find(p => p[end].id === n.id && p[other].id === pick[other].id)).filter(Boolean); if (rows.length < 2) continue;
    out.push(`<details${door.open === end ? ' open' : ''} data-d="${end}"><summary>Stations near ${said(end)}</summary>${rows.map(p => `<button class="near" data-pin="${end}:${p[end].id}"${p === pick ? ' aria-current="true"' : ''}><b>${sname(p[end])}</b><span>${min(p[end].walk)} walk</span><small>${badges(T.places[p[end].id].routes)}</small><small>${min(p.time)} in all, ${cost(p.cost)}</small></button>`).join('')}</details>`);
  }
  return `<div class="door">${out.join('')}</div>`;
}
const stop = id => esc(T.stops[id].n);
const when = () => S.now ? clock() : { day: S.day, s: S.time.split(':').reduce((h, m) => +h * 60 + +m) * 60 };

function form() {
  $('from').lastElementChild.innerHTML = nameOf(S.from, S.fromAs, S.fromAt); $('to').lastElementChild.innerHTML = nameOf(S.to, S.toAs, S.toAt); $('stn').lastElementChild.innerHTML = nameOf(S.stn, '', S.stnAt);
  $('step').setAttribute('aria-checked', stepOn);
  const c = clock(); if (S.now) { S.day = c.day; S.time = `${String(Math.floor(c.s / 3600)).padStart(2, '0')}:${String(Math.floor(c.s / 60) % 60).padStart(2, '0')}`; }
  $('day').value = S.day; $('time').value = S.time; $('day').min = T.meta.from_; $('day').max = T.meta.to; $('now').setAttribute('aria-pressed', S.now); $('later').setAttribute('aria-pressed', !S.now); $('dt').hidden = S.now;
  $('save').setAttribute('aria-pressed', saved.some(t => tripKey(t) === tripKey(trip())));
  // Home and work, both ways, once both are set
  const daily = HOME && WORK && spotKey(HOME[0], HOME[2]) !== spotKey(WORK[0], WORK[2]) ? [[HOME, WORK, 'Home → Work'], [WORK, HOME, 'Work → Home']].map(([a, b, n]) => Object.assign([a[0], b[0], a[1], b[1], a[2], b[2]], { n })) : [];
  const all = [...daily, ...saved.filter(t => !daily.some(x => tripKey(x) === tripKey(t))), ...TRIPS.filter(t => ![...daily, ...saved].some(x => tripKey(x) === tripKey(t)))].filter(t => T.places[t[0]] && T.places[t[1]]);
  strip(); $('trips').innerHTML = all.map((t, i) => [...Array.from({ length: 6 }, (_, k) => t[k]), i, t.n]).map(([a, b, x = '', y = '', p, q, i, n]) => `<button data-trip="${i}"${tripKey([a, b, x, y, p, q]) === tripKey(trip()) ? ' aria-current="true"' : ''}>${n || `${esc(x || plain(a))} → ${esc(y || plain(b))}`}</button>`).join(''); form.all = all;
  const k = tripKey(trip()), on = $('trips').querySelector('[aria-current]'); if (on && form.on !== k) { form.on = k; $('trips').scrollLeft = on.offsetLeft - $('trips').offsetLeft - 16; }
}
function notes(day) {
  const out = [], hol = T.meta.hol[day];
  if (day < T.meta.from_ || day > T.meta.to) return '<p class="msg">This app holds timetables from 22 December 2026 to 15 May 2027. Pick a date in that range.</p>';
  if (hol) out.push('Public holiday. The subway times are its holiday timetable.');
  if (day > T.meta.pathLast) out.push('PATH has not printed its times for this date yet, so PATH trains here follow its current timetable.');
  const far = [['lirr', 'LIRR'], ['mnr', 'Metro-North'], ['njt', 'NJ Transit trains']].filter(([k]) => day > T.meta[k] && [S.from, S.to].some(x => T.places[x].sys === k)).map(x => x[1]); if (far.length) out.push(`${far.join(' and ')}: no printed times for this date yet, so these follow the last printed week.`);
  return out.map(t => `<p class="msg">${t}</p>`).join('');
}
function row(j, i, now) {
  const L = j.legs.filter(l => l.trip), left = j.dep - now;
  const soon = S.now && left < 5400 && left >= 0, d = (soon ? `in ${mins(left)} min · ` : '') + (j.trains === 1 ? 'No change' : `Change at ${changes(j).join(', ')}`);
  return `<button class="tr" data-j="${i}"><span class="t">${tms(j.dep)}</span><span class="m">${L.map(l => badge(l.r)).join('')}${j.speed ? `<span class="sp ${j.speed}">${j.speed}</span>` : ''}${mark(L[0])}</span><span class="r">${tm(j.arr)}<small>${dur(j.arr - j.dep)}</small></span><span class="d">${d}</span></button>`;
}
const walking = j => j.legs.filter(l => l.outside === 1 || l.outside === 3).reduce((n, l) => n + l.walk, 0);
const changes = j => j.legs.slice(1).filter(l => l.trip).map(l => { const n = j.legs.indexOf(l), b = j.legs[n - 1]; return stop(b.trip ? b.to : b.from); });
function way(o, i, day, on) {
  const w = walking(o), L = o.legs.filter(l => l.trip);
  return `<button class="tr way" data-o="${i}"${on ? ' aria-current="true"' : ''}><span class="t">${tms(o.dep)}</span><span class="m">${L.map(l => badge(l.r)).join('')}${tags(o)}</span><span class="r">${tm(o.arr)}<small>${dur(o.arr - o.dep)}</small></span><span class="d">Via ${stop(o.legs.find(l => l.outside)?.[S_path(o)] || L.at(-1).from)}${w ? `, ${Math.round(w / 60)} min walk` : ''}</span><span class="d">${mi(o)} · ${cost(T.fare(o, day))}</span></button>`;
}
const S_path = o => { const l = o.legs.find(x => x.outside); return l && T.stops[l.from].s === 'path' ? 'from' : 'to'; };
// With an address, a way that ends in a walk to some other station first is left out: the station list covers it
const byDoor = (day, t, j) => T.options(day, S.from, S.to, t, j).filter((o, i) => !i || !((S.toAt && !o.legs.at(-1).trip) || (S.fromAt && !o.legs[0].trip)));
// Nothing more on this date: say when it starts again, up to a week ahead
function nextDay(w) {
  for (let n = 1, d = w.day; n < 8; n++) { d = Timetable.shift(d, 1); if (d > T.meta.to) break; const j = T.journeys(d, S.from, S.to, 10800, 1)[0]; if (j) return `<p class="msg">No more trains for this trip today. The next one is ${new Date(d + 'T12:00').toLocaleDateString(Lang.loc, { weekday: 'long', month: 'long', day: 'numeric' })} at ${tm(j.dep)}.</p><div class="more"><button data-act="next" data-d="${d}" data-s="${j.dep}">See those trains</button></div>`; }
  return '<p class="msg">No trains found for this trip. Try another date.</p>';
}
const sameWay = (a, b) => { const k = j => j.legs.filter(l => l.trip).map(l => l.from + '>' + l.to).join(); return k(a) === k(b); };
const ground = o => T.distance(o) + (S.fromAt && ends?.pick ? ends.pick.from.m * 1.3 : 0) + (S.toAt && ends?.pick ? ends.pick.to.m * 1.3 : 0), mi = o => `${(ground(o) / 1609).toFixed(1)} mi`;
// Every way worth showing, with the quickest and the shortest among them named
const lineKey = o => [o.dep, o.arr, ...o.legs.filter(l => l.trip).map(l => l.r)].join();
function ways(day, t, j) {
  const list = byDoor(day, t, j), fits = o => o && !((S.toAt && !o.legs.at(-1).trip) || (S.fromAt && !o.legs[0].trip)), add = o => { if (!list.some(x => sameWay(x, o))) list.push(o); };
  const q = T.plan(day, S.from, S.to, t, null, 4, 0), s = T.shortest(day, S.from, S.to, t, !!(S.fromAt || S.toAt)), least = () => Math.min(...list.map(ground));
  if (fits(q) && q.arr <= j.arr - 60) add(q); if (T.systems(S.from, S.to)) { const r = T.plan(day, S.from, S.to, t, null, 4, 240, true); if (fits(r) && r.arr <= Math.min(...list.map(o => o.arr)) - 300) add(r); } if (fits(s) && s.arr < j.arr + 3600 && ground(s) < least() - 80) add(s);
  // The same trains at the same times with only another station to change at: keep the one with the shortest walk
  for (let i = list.length - 1; i > 0; i--) { const n = list.findIndex((x, k) => k !== i && lineKey(x) === lineKey(list[i]) && (!k || walking(x) <= walking(list[i]))); if (n >= 0) list.splice(i, 1); }
  const a = Math.min(...list.map(o => o.arr)), m = least(), fast = list.find(o => o.arr < a + 60), short = list.filter(o => ground(o) < m + 80).sort((x, y) => x.arr - y.arr)[0];
  for (const o of list) { o.fast = o === fast; o.short = o === short; } return [list[0], ...list.slice(1).sort((x, y) => (y.fast * 2 + y.short) - (x.fast * 2 + x.short))];
}
const tags = o => (o.fast ? '<span class="tg f">Fastest</span>' : '') + (o.short ? '<span class="tg">Shortest</span>' : '');
const ic = d => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`;
const ICON = { walk: ic('M12 2 20 21l-8-4-8 4Z'), steps: ic('M9 6h11M9 12h11M9 18h11M4 6h.01M4 12h.01M4 18h.01'), map: ic('m3 6 6-3 6 3 6-3v15l-6 3-6-3-6 3ZM9 3v15M15 6v15'), bell: ic('M6 9a6 6 0 0 1 12 0c0 6 2.500 7 2.500 7h-17S6 15 6 9M10 20a2.200 2.200 0 0 0 4 0'), share: ic('M12 15V3M8 7l4-4 4 4M5 12v8h14v-8'), say: ic('M4 9v6h4l5 4V5L8 9ZM16.500 8.500a5 5 0 0 1 0 7M19 6a9 9 0 0 1 0 12') };
// The trip at a glance: one bar for each train, as long as the ride, with dots for the walks between them
function strip_(j) {
  const w = (s, c, x = '') => `<i class="${c}" style="flex-grow:${Math.max(2, Math.round(s / 60))}${x}">`, foot = s => s > 0 ? w(s, 'f') + '</i>' : '';
  return `<div class="jr">${foot(lead())}${j.legs.map(l => l.trip ? `${w(l.arr - l.dep, 'r', `;--c:${T.routes[l.r].c}`)}${badge(l.r)}</i>` : foot(l.walk)).join('')}${foot(tail())}</div>`;
}
function trains() {
  if (!T) return; form(); usualCard();
  const w = when(); $('note').innerHTML = notes(w.day);
  if (w.day >= T.meta.from_ && w.day <= T.meta.to && !aim(w)) { $('list').innerHTML = '<p class="load">Finding the nearest stations…</p>'; return; }
  if (stepOn && !stepReady()) { $('list').innerHTML = '<p class="load">Loading the elevator list…</p>'; return; }
  { const no = stepOn && noStep(); if (no) { shown = []; trains.opts = []; sel = null; $('live').innerHTML = ''; $('list').innerHTML = no; return; } }
  if (S.from === S.to && ends) { $('list').innerHTML = door() + '<div id="alt"></div>'; alt(w, null); return; }
  if (S.from === S.to) { $('list').innerHTML = '<p class="msg">Pick two different stations.</p>'; return; }
  if (w.day < T.meta.from_ || w.day > T.meta.to) { $('list').innerHTML = ''; return; }
  shown = T.journeys(w.day, S.from, S.to, early ? 0 : w.s + lead(), count);
  if (!shown.length) { $('list').innerHTML = door() + '<div id="alt"></div>' + (stepOn ? noWay() : nextDay(w)); alt(w, null); return; }
  const j = shown[0], left = j.dep - w.s, L = j.legs.filter(l => l.trip), f = T.fare(j, w.day);
  const opts = early ? [] : ways(w.day, j.dep, j);
  if (!sel || sel.key !== S.from + S.to) sel = { key: S.from + S.to, list: early ? [j] : opts, i: 0, auto: true };
  else if (sel.auto && !early) { sel.list = opts; sel.i = 0; }
  trains.opts = opts;
  const go = (k, i, n) => `<button data-act="${k}">${ICON[i]}<span>${n}</span></button>`;
  // The next train answers four questions in this order: when it goes, when I am there, which trains, and what it costs
  const hero = early ? '' : `<div class="next"><button class="hero" data-j="0"><span class="top"><span class="lv_"><small>${S.now && left < 5940 ? 'Leaves in' : 'Leaves at'}</small>${S.now && left < 5940 ? `<span class="big">${mins(left)}<small>min</small></span>` : `<span class="big">${tms(j.dep)}</span>`}</span><span class="ar_"><small>${tail() ? 'At the door' : 'Arrives'}</small><b>${tm(j.arr + tail())}</b></span></span><span class="fr_"><b>${tm(j.dep)} from ${stop(L[0].from)}</b>${mark(L[0])}</span>${lead() ? `<span class="by_">Leave by ${tm(j.dep - lead())}</span>` : ''}${strip_(j)}<span class="ft_"><span>${dur(j.arr + tail() - j.dep + lead())}</span><span>${L.length > 1 ? L.length === 2 ? '1 change' : `${L.length - 1} changes` : 'No change'}</span><span>${cost(f)}</span></span>${opts.length > 1 ? `<span class="tgs">${tags(j)}<span>${mi(j)}</span></span>` : ''}</button>${S.now ? `<div class="gos"><button data-act="guide">${ICON.walk}<span><b>Guide me to the train</b><small>The right entrance, and if you will make it</small></span></button></div>` : ''}<div class="acts"><button data-j="0">${ICON.steps}<span>Steps</span></button>${go('map', 'map', 'Map')}${go('alerts', 'bell', 'Alerts')}${go('share', 'share', 'Share')}</div></div>`;
  const others = nightNote(w, j) + worksNote() + (!early && opts.length > 1 ? `<h2>Other ways to go</h2><div class="card">${opts.slice(1).map((o, i) => way(o, i + 1, w.day)).join('')}</div>` : ''), above = new Set(opts.map(lineKey)), rows = shown.map((x, i) => [x, i]).filter(([x, i]) => early || i && !above.has(lineKey(x))).slice(0, count > 8 ? 1e3 : 4).map(([x, i]) => row(x, i, w.s)).join(''); // four later ones, without those already above; Later trains shows more
  bar();
  paint(door() + (stepOn ? liftNote(j) : '') + hero + others + (rows && !early ? '<h2>Later</h2>' : '') + (rows ? `<div class="card">${rows}</div>` : '') + `<div class="more">${early ? '<button data-act="now">Back to the next trains</button>' : '<button data-act="later">Later trains</button><button data-act="day">Whole day</button>'}</div>` + '<div id="alt"></div>'); alt(w, j); announce(S.from + S.to + w.day + (S.now ? '' : w.s), `${tm(j.dep)} from ${plain(S.from)}. Arrives ${tm(j.arr)}.`);
}
function board() {
  if (!T) return; form(); for (const b of $('seg').children) b.setAttribute('aria-pressed', b.dataset.seg === S.seg); if (S.seg !== 'rail') return S.seg === 'bus' ? busBoard() : bikeBoard();
  const w = S.now ? clock() : when(), c = clock(), boat = T.places[S.stn].sys === 'fry', long = !['sub', 'path'].includes(T.places[S.stn].sys), span = long ? '3 hours' : '90 minutes', list = T.board(c.day, S.stn, c.s, long ? 10800 : 5400), g = {};
  for (const d of list) (g[d.r + '|' + d.to] ||= []).push(d);
  const rows = Object.values(g).sort((a, b) => a[0].r.localeCompare(b[0].r) || a[0].dep - b[0].dep);
  const by = S.stnAt && A ? `<h2>Stations near ${S.stnAt.me ? 'you' : esc(S.stnAt.label)}</h2>` + A.near(S.stnAt, S.stnAt.area).map(o => `<button class="near" data-ns="${o.id}"${o.id === S.stn ? ' aria-current="true"' : ''}><b>${sname(o)}</b><span>${min(o.walk)} walk</span><small>${badges(T.places[o.id].routes)}</small></button>`).join('') : ''; if (S.stnAt && !A) addresses().then(a => a && board());
  $('board').innerHTML = by + said_([S.stn]) + `<h2>Next ${boat ? 'ferries' : 'trains'}${S.stnAt ? ` at ${esc(T.places[S.stn].name)}` : ''}, ${tm(c.s)}</h2>` + notes(c.day) + (rows.length ? '<div class="card">' + rows.map(x => `<button class="tr bd" data-b="${list.indexOf(x[0])}">${badge(x[0].r)}<span class="m"><b>${stop(x[0].to)}</b>${mark(x[0])}${x[0].trip.track?.[x[0].from] ? `<span class="tk">Track ${esc(x[0].trip.track[x[0].from])}</span>` : ''}</span><span class="t">${mins(x[0].dep - c.s)}<small>min</small></span><span class="d">${x.length > 1 ? 'Then ' + x.slice(1, 4).map((d, n, a) => n < a.length - 1 ? parts(d.dep)[0] : tm(d.dep)).join(', ') : `No other in the next ${span}`}</span><span class="r">${tm(x[0].dep)}</span></button>`).join('') + '</div>' : `<p class="msg">No ${boat ? 'ferries' : 'trains'} in the next ${span}.</p>`) + '<div class="more"><button data-act="fromhere" class="go">Plan a trip from here</button></div><h2>About this station</h2>' + access(S.stn) + wcLine(S.stn) + tellBox(S.stn);
  board.list = list; bar();
}
// Step-free trips. acc.json says which platforms have an elevator, a ramp or a level way in, and lists the MTA's elevators.
const stepReady = () => { if (ACC) return true; stepReady.on ||= fetch('acc.json').then(r => r.json()).then(d => { ACC = d; ACC.at = {}; for (const [n, l] of Object.entries(d.lift)) for (const s of l[0]) (ACC.at[s] ||= []).push(n); Timetable.step = stepOn ? d.ok : null; ends = null; redraw(); }).catch(() => { stepReady.on = null; }); return false; };
const free = id => T.places[id].stops.some(s => ACC.ok[s]), half = s => ACC.ok[s] === 'N' ? 'uptown' : 'downtown';
// A trip that starts or ends where the platform cannot be reached: say so, and offer the closest stations where it can
function noStep() {
  const out = []; for (const end of ['from', 'to']) {
    if (S[end + 'At'] || free(S[end])) continue; const at = middle(S[end]), l = Object.keys(T.places).filter(p => p !== S[end] && free(p) && T.places[p].sys !== 'fry').map(p => ({ p, m: metres(at, middle(p)) })).sort((a, b) => a.m - b.m).slice(0, 4);
    out.push(`<p class="msg"><b>${pn(S[end])} is not step-free.</b> There is no full step-free way to its platforms. The closest step-free stations:</p>` + l.map(x => `<button class="near" data-sf="${end}:${x.p}"><b>${pn(x.p)}</b><span>${min(Addresses.walk(x.m))} away</span><small>${badges(T.places[x.p].routes)}</small></button>`).join(''));
  } return out.length ? out.join('') + '<div class="more"><button data-sf="off">Show all trains</button></div>' : '';
}
const noWay = () => '<p class="msg">No step-free trip found for this time. One of these stations may be step-free in one direction only, or at some hours only.</p><div class="more"><button data-sf="off">Show all trains</button></div>';
const outs = ids => { const u = live?.lifts, on = u && Date.now() / 1000 - u.t < 1200; return { on, l: [...new Set(ids.flatMap(s => ACC?.at[s] || []))].map(n => ({ n, serves: ACC.lift[n][1], ada: ACC.lift[n][2], out: on ? u.l.get(n) : null })) }; };
const backAt = o => !o.back ? '' : ` Expected back ${o.back.day === clock().day ? 'today' : new Date(o.back.day + 'T12:00').toLocaleDateString(Lang.loc, { month: 'long', day: 'numeric' })} at ${tm(o.back.s)}.`;
// Elevators on this trip that are out of service right now
function liftNote(j) {
  if (!ACC) return ''; const seen = [...new Set(j.legs.filter(l => l.trip).flatMap(l => [l.from, l.to]))], mta = seen.filter(s => ACC.at[s]), { on } = outs([]), rows = [], done = new Set(), names = seen.filter(s => !['sub'].includes(T.stops[s].s)).map(s => SYS[T.stops[s].s]);
  if (on && when().day === clock().day) for (const s of mta) for (const x of outs([s]).l) if (x.ada && x.out && !done.has(x.n)) { done.add(x.n); rows.push(`<p><b>${stop(s)}.</b> <span>Elevator out of service:</span> <span data-raw>${esc(x.serves)}.</span>${backAt(x.out)}</p>`); }
  const no = [...new Set(names)].filter(Boolean), tail_ = no.length ? ` Elevator news is not in this app for ${no.join(' and ')}.` : '';
  return rows.length ? `<div class="lifts bad"><p><b>Check the elevators before you go.</b></p>${rows.join('')}</div>` : `<div class="lifts"><p>${on ? mta.length ? 'Step-free all the way. The MTA reports no subway elevator out of service on this trip.' : 'Step-free all the way.' : 'Step-free all the way when the elevators are working. Live elevator status is not available right now.'}${tail_}</p></div>`;
}
// One line about a station, and its elevators
function access(id) {
  if (!ACC) { stepReady(); return ''; } const P = T.places[id], yes = P.stops.filter(s => ACC.ok[s] === 1), part = P.stops.filter(s => ACC.ok[s] && ACC.ok[s] !== 1), { on, l } = outs(P.stops), bad = l.filter(x => x.out);
  const lines = s => badges(T.stops[s].routes), say_ = !yes.length && !part.length ? 'Not step-free' : yes.length === P.stops.length ? 'Step-free station' : 'Step-free for some trains only';
  const which = yes.length === P.stops.length || !yes.length && !part.length ? '' : `<p>${[...yes.map(s => `${lines(s)} step-free`), ...part.map(s => `${lines(s)} ${half(s)} only`), ...P.stops.filter(s => !ACC.ok[s]).map(s => `${lines(s)} not step-free`)].join('<br>')}</p>`;
  if (!l.length && !which) return `<p class="acc${yes.length ? ' y' : ''}">${say_}</p>`;
  return `<details class="acc${yes.length || part.length ? ' y' : ''}"${access.open === id ? ' open' : ''} data-acc="${id}"><summary><span>${say_}</span>${bad.length ? `<b>${bad.length === 1 ? '1 elevator out of service' : `${bad.length} elevators out of service`}</b>` : ''}</summary>${which}${l.length ? `<ul>${[...bad, ...l.filter(x => !x.out)].map(x => `<li><b class="${x.out ? 'no' : ''}">${x.out ? 'Out of service' : on ? 'Working' : 'Elevator'}</b> <span data-raw>${esc(x.serves)}</span>${x.out ? `<small>${backAt(x.out)}</small>` : ''}</li>`).join('')}</ul>${on ? '' : '<p>Live elevator status is not available right now.</p>'}` : ''}</details>`;
}
// The street exit closest to where the rider is going, or the entrance closest to where they start. With Step-free on, only elevators and ramps count.
let EXITS = null; const loadExits = () => fetch('exits.json').then(r => r.json()).then(d => { EXITS = d; }).catch(() => {});
// Entrances of a station, best first between the platform and a point. dir leaves out stairs that lead only to trains the other way.
// Doors of a joined station count too, but the long way round inside is worth a few minutes.
function doors(id, dir, to, out) {
  if (!EXITS) return []; const s0 = T.stops[id], all = T.places[s0.c].stops.flatMap(s => (EXITS[s] || []).filter(e => s === id || !(e[4] < 2)).map(([y, x, k, n, d]) => ({ y, x, k, n, s, d: s === id ? d ?? null : null }))), seen = new Set();
  return Guide.sort(all, to, { dir, step: stepOn, out }).map(e => ({ ...e, all: e.m + metres(s0, e) * .5 + (e.s === id ? 0 : 150) })).sort((a, b) => a.all - b.all).filter(e => { const k = e.y + ',' + e.x; return !seen.has(k) && seen.add(k); });
}
// The M shares its Williamsburg stations with the J, where the platforms are named for the J: they run the other way round for the M
const dirAt = (r, d, id) => r === 'M' && /^M1[1-8]$/.test(id) ? 1 - d : d, dirIn = l => l?.trip ? dirAt(l.r, l.L.d, l.from) : null, dirOut = l => l?.trip ? dirAt(l.r, l.L.d, l.to) : null;
const gate = (id, to, inward, dir = null) => { const e = to && doors(id, dir, to, !inward)[0]; return e ? { ...e, k: e.k[0] } : null; };
const gateSays = (g, inward) => g ? `<br>${inward ? 'Go in' : 'Leave'} by the ${{ s: 'stairs', e: 'elevator', c: 'escalator', r: 'ramp', o: inward ? 'entrance' : 'exit' }[g.k]} at <b>${esc(g.n)}</b>.` : '';
const placeAt = (end, n) => { const p = S[end + 'As'] && !S[end + 'At'] && places.find(x => x.n === S[end + 'As']); return p?.g ? { y: p.g[0], x: p.g[1] } : null; };
function setStep(on) { stepOn = on; keep('step', on); if (ACC) Timetable.step = on ? ACC.ok : null; if (T) (T.root || T).near_ = null; sel = null; other = null; ends = null; count = 8; trains(); }
function sheet(title, body, search) { if (!search && picking === 'app') picking = ''; $('st').textContent = title; $('sq').hidden = !search; $('sb').innerHTML = body; if (!$('sheet').open) $('sheet').showModal(); $('sb').scrollTop = 0; }
function legHTML(l, whole) {
  const L = l.L, r = T.routes[l.r], a = whole ? 0 : l.i, z = whole ? L.s.length - 1 : l.j;
  return `<div class="leg" style="--c:${r.c}"><h3>${badge(l.r)} ${esc(l.r[0] === 'P' || r.rail ? r.n : 'to ' + T.stops[L.s.at(-1)].n)}</h3>` + L.s.slice(a, z + 1).map((s, n) => { const k = a + n, e = k === l.i || k === l.j; return `<time class="${e ? 'e' : ''}">${tm(l.trip.b + l.trip.rel[k])}</time><i class="${n ? k === z ? 'z' : '' : 'a'}"></i><span class="${e ? 'e' : whole && k < l.i ? 'off' : ''}">${stop(s)}</span>`; }).join('') + '</div>';
}
// Pick a journey: remember it for the map and explain it step by step
function open_(list, i) { other = null; sel = { key: S.from + S.to, list, i }; plain_ = false; detail(list[i]); }
function steps(j, bare = false, n = 0) {
  const out = [], a = j.legs[0].from, z = j.legs.at(-1).to;
  if (!bare && S.fromAt && ends?.pick) out.push({ n: ++n, at: a, door: 'from', t: `Walk to ${stop(a)}`, d: `From ${said('from')}, about ${Math.round(lead() / 60)} minutes (${miles(ends.pick.from.m)}), heading ${heading(S.fromAt, stn(ends.pick.from))}.${gateSays(gate(a, S.fromAt, true, dirIn(j.legs[0])), true)}<br>Leave by ${tm(j.dep - lead())}.<br>${guide(S.fromAt, gate(a, S.fromAt, true, dirIn(j.legs[0])) || stn(ends.pick.from))}` });
  j.legs.forEach((l, k) => {
    if (l.trip) {
      const r = T.routes[l.r], end = T.stops[l.L.s.at(-1)].n, c = l.j - l.i;
      out.push({ n: ++n, at: l.from, end: l.to, t: `Take ${badge(l.r)} to ${esc(end)}`, d: `Get on at <b>${stop(l.from)}</b> at ${tm(l.dep)}. ${mark(l)}${l.trip.track?.[l.from] ? ` <b>Track ${esc(l.trip.track[l.from])}</b>` : ''}<br>Get off at <b>${stop(l.to)}</b> at ${tm(l.arr)}, ${c === 1 ? 'the next stop' : `${c} stops later`}.${r.rail ? `<br>${esc(r.n)}${l.r.startsWith('fyR') ? ' ferry' : l.trip.num ? `, train ${l.trip.num}` : ''}. ${l.r.startsWith('fyR') ? 'Buy the ticket in the NYC Ferry app or at the machine on the dock' : 'Buy your ticket before you board'}.` : ''}`, leg: l });
      const x = j.legs[k + 1]; if (x?.trip) out.push({ n: ++n, at: l.to, t: `Change trains at ${stop(l.to)}`, d: `Your next train leaves at ${tm(x.dep)}.` });
    } else if (l.outside === 2) out.push({ n: ++n, at: l.from, t: 'Take the Staten Island Ferry', d: `Free. Allow about ${l.walk / 60} minutes with the wait.` });
    else if (l.outside) out.push({ n: ++n, at: l.from, t: `Walk to ${stop(l.to)}${SYS[T.stops[l.to].s] ? ` (${SYS[T.stops[l.to].s]})` : ''}`, d: l.outside === 3 ? `About ${l.walk / 60} minutes, inside the same building. Go out through the gates and follow the signs.` : `About ${l.walk / 60} minutes, outside. It is a separate station.` });
    else out.push({ n: ++n, at: l.from, t: `Change trains at ${stop(l.from)}`, d: l.walk && T.stops[l.from].n !== T.stops[l.to].n ? `Follow the signs inside to ${stop(l.to)}, about ${Math.max(1, Math.round(l.walk / 60))} minutes.` : `Allow about ${Math.max(1, Math.round(l.walk / 60))} minutes.` });
  });
  if (!bare && S.toAt && ends?.pick) out.push({ n: ++n, at: z, door: 'to', t: `Walk to ${said('to')}`, d: `About ${Math.round(tail() / 60)} minutes (${miles(ends.pick.to.m)}), heading ${heading(stn(ends.pick.to), S.toAt)} from the station.${gateSays(gate(z, S.toAt, false, dirOut(j.legs.at(-1))))}<br>${guide(gate(z, S.toAt, false, dirOut(j.legs.at(-1))) || stn(ends.pick.to), S.toAt)}` });
  return out;
}
// What each part costs
function bill(f, j) {
  const peak = j.legs.some(l => l.trip?.peak) ? 'peak' : 'off-peak', b = [[f.path, 'PATH'], [f.subway, 'subway'], [f.ferry, 'NYC Ferry'], [f.lirr, 'LIRR ' + peak], [f.mnr, 'Metro-North ' + peak]].filter(x => x[0]), m = f.more.map(x => `your ${x} ticket (price not in this app)`);
  return b.length === 1 && !m.length ? `${money(f.total)}, ${b[0][1]}` : [...b.map(([v, n]) => `${n} ${money(v)}`), ...m].join(' + ') + (b.length > 1 ? `. ${money(f.total)}${m.length ? ' before that ticket' : ' in all'}` : '');
}
function detail(j) {
  detail.j = j;
  const day = when().day, f = T.fare(j, day), st = steps(j), w = walking(j) + lead() + tail(), t0 = j.dep - lead(), t1 = j.arr + tail();
  const n = j.legs.filter(l => l.trip).length - 1, go = (k, i, t) => `<button ${k}>${ICON[i]}<span>${t}</span></button>`;
  sheet(`${S.fromAs || plain(S.from)} → ${S.toAs || plain(S.to)}`, `<div class="sum"><p class="tt"><b>${tm(t0)} to ${tm(t1)}</b></p><div class="facts"><span>${dur(t1 - t0)}</span><span>${n ? n === 1 ? '1 change' : `${n} changes` : 'No change'}</span>${w ? `<span>${Math.round(w / 60)} min walk</span>` : ''}</div>${strip_(j)}<p class="bill">Fare: ${bill(f, j)}.</p><p class="bill">Distance ${mi(j)}.</p></div><div class="acts in_">${go('data-map="1"', 'map', 'Map')}${go('data-alerts="1"', 'bell', 'Alerts')}${go('data-share="1"', 'share', 'Share')}${canSpeak() ? go('data-ny="steps"', 'say', 'Read aloud') : ''}</div>${stepOn ? liftNote(j) : ''}${S.now ? said_([...new Set(j.legs.filter(l => l.trip).flatMap(l => [T.stops[l.from].c, T.stops[l.to].c]))], true) : ''}` +
    st.map(s => `<div class="step"><i>${s.n}</i><div><h3>${s.t}</h3><p>${s.d}</p>${s.leg ? newTips(j, s.leg) + `<details><summary>All stops</summary>${legHTML(s.leg)}</details>` : ''}</div></div>`).join('') +
    `<div class="step"><i class="end">✓</i><div><h3>Arrive ${tm(t1)}</h3><p>${S.toAt ? `${esc(S.toAs)}, ${esc(S.toAt.area)}` : S.toAs ? `${esc(S.toAs)} is by ${stop(j.legs.at(-1).to)}.${gateSays(gate(j.legs.at(-1).to, placeAt('to'), false, dirOut(j.legs.at(-1))))}` : stop(j.legs.at(-1).to)}</p></div></div><button class="act wide" data-stop="1">Stop at a shop on the way</button>${lateBox(j, day)}` + (S.now ? '<div class="foot"><button data-start="1">Start this trip</button><button class="go" data-guide="1">Guide me to the train</button></div>' : ''));
}
let picking;
function pick(which) {
  picking = which; $('q').placeholder = Lang.tr('Station, place or address'); sheet({ from: 'Where from?', to: 'Where to?', stn: 'Station, address or bus', home: 'Where is home?', work: 'Where is work?', lost: 'Which station are you in?', wrongat: 'Where did you get on?', wrongto: 'Where to?', meeta: 'Where do you start?', meetb: 'Where does the other person start?', app: 'What do you need?' }[which], '', true); $('q').value = ''; find(''); $('q').focus();
}
const plainName = s => s.toLowerCase().replace(/street/g, 'st').replace(/avenue|ave\b/g, 'av').replace(/(\d)(st|nd|rd|th)\b/g, '$1').replace(/[^a-z0-9]+/g, ' ').trim();
const placeLine = (id, extra) => { const p = T.places[id]; return `<button class="res" data-p="${id}" data-as="${esc(extra || '')}"><b>${extra ? esc(extra) : esc(p.name) + (SYS[p.sys] ? ` (${SYS[p.sys]})` : '')}</b>${extra || p.names.length > 1 ? `<small>${extra ? 'Get off at ' + esc(p.name) : 'also ' + esc(p.names.slice(1).join(', '))}</small>` : ''}${badges(p.routes)}</button>`; };
// Stations whose name fits, best first: [how well, place]
function stationsFor(k) {
  const n = plainName; return Object.values(T.places).map(p => { const ns = p.names.map(n), s = Math.min(...ns.map((x, i) => x === k ? 0 : x.startsWith(k) ? 1 + i * .1 : (' ' + x).includes(' ' + k) ? 2 : k.split(' ').every(w => (' ' + x).includes(' ' + w)) ? 3 : 9)); return [s < 9 && p.sys === 'path' ? s - .5 : s < 9 && p.sys !== 'sub' ? s + .05 : s, p]; }).filter(x => x[0] < 9).sort((a, b) => a[0] - b[0] || a[1].name.localeCompare(b[1].name, 'en', { numeric: true })).slice(0, 40);
}
function find(q) {
  if (picking === 'app') return lookUp(q); const k = plainName(q);
  let html;
  if (!k) { addresses(); find.at = recentAt; } if (picking === 'stn') loadBus();
  const home = recentAt.length ? '<h3 class="grp">Addresses you used</h3>' + recentAt.map((x, i) => `<button class="res" data-at="${i}"><b>${esc(x.label)}</b><small>${esc(x.area)}</small></button>`).join('') + '<h3 class="grp">Stations</h3>' : '';
  const me = '<button class="res me" data-me="1"><svg viewBox="0 0 24 24"><path d="M12 2v4M12 18v4M2 12h4M18 12h4"/><circle cx="12" cy="12" r="5"/></svg><span><b>Use my location</b><small id="mesay">' + (picking === 'stn' ? 'Stations, buses and bikes near you' : 'Find the best station near you') + '</small></span></button>';
  if (!k) html = (picking === 'lost' ? '' : me) + `<p class="tip">${picking === 'stn' ? 'Type a station, an address, or a bus such as M15 or 40.' : picking === 'lost' ? 'Type the name on the station wall.' : 'Type a station, a famous place, or an address such as 11 Wall Street.'}</p>` + (picking === 'lost' ? '' : home) + [...new Set([...recent, 'PHAR', 'PWTC', 'P33S', 'PJSQ', '127', '631', 'A28'].map(x => T.stops[x]?.c).filter(Boolean))].slice(0, 12).map(id => placeLine(id)).join('');
  else {
    const n = plainName, hit = stationsFor(k);
    const pl = (['stn', 'lost'].includes(picking) ? [] : places).filter(p => n(p.n).includes(k)).map(p => placeLine(T.stops[p.s].c, p.n)), st = hit.map(x => placeLine(x[1].id)), exact = hit.filter(x => x[0] <= .05).length;
    const list = [...st.slice(0, exact), ...pl, ...st.slice(exact)]; let ad = [];
    if (picking !== 'lost') {
      if (!A) addresses().then(a => a && $('sheet').open && $('q').value === q && find(q)); else ad = A.search(q);
      find.at = ad.map(h => ({ label: h.label.trim(), area: h.area, y: +h.at.y.toFixed(5), x: +h.at.x.toFixed(5) }));
      ad = ad.map((h, i) => {
        const long = h.n == null && A.length(h.s) > 1200, near = A.near(h.at, h.area)[0];
        return `<button class="res" ${long ? `data-fill="${esc(h.s.name)}, ${esc(h.area.replace(/,.*/, ''))}"` : `data-at="${i}"`}><b>${esc(h.label.trim())}</b><small>${esc(h.area)}. ${long ? 'A long street: tap to add the house number.' : `${h.n == null ? 'Middle of the street. ' : h.at.ok ? '' : `Number not on file, so this uses the closest one. `}Nearest station: ${sname(near)}, ${min(near.walk)} walk`}</small></button>`;
      });
    }
    // A house number means an address, so addresses go first. A bare name shows its stations first.
    const num = /^\s*#?\d+[\w-]*\s+\S/.test(q) && ad.length && !/^\s*\d+(st|nd|rd|th)\b/i.test(q) && !exact, top = num ? [] : list.slice(0, 6), rest = num ? list : list.slice(6), g = (t, x) => x.length ? `<h3 class="grp">${t}</h3>${x.join('')}` : '';
    html = (picking === 'stn' ? g('Buses', busHits(q)) : '') + g('Stations and places', top) + g('Streets and addresses', ad) + g(num ? 'Stations and places' : 'More stations', rest);
    html ||= A ? '<p class="msg">Nothing found. Check the spelling, or type a house number and street, such as 350 5th Avenue. Addresses cover the five boroughs, and the towns near PATH in New Jersey.</p>' : '<p class="load">Looking up addresses…</p>';
  }
  $('sb').innerHTML = html;
}
function chooseAt(at) {
  if (/^wrong/.test(picking)) return wrongPick(A ? A.near(at, at.area)[0].id : S.from, '', at);
  if (/^meet/.test(picking)) { MEET[picking.at(-1)] = { id: A ? A.near(at, at.area)[0].id : S.from, as: '', at }; return meet(); }
  if (picking === 'home' || picking === 'work') { const c = at.me && A ? crossing(at.y, at.x) : []; return (picking === 'work' ? setWork : setHome)([A ? A.near(at, at.area)[0].id : S.from, '', { label: at.me ? c.join(' and ') || at.street || at.area : at.label, area: at.area, y: at.y, x: at.x }]); }
  if (picking === 'stn') { S.stnAt = at; if (A) S.stn = A.near(at, at.area)[0].id; } else put(picking, A ? A.near(at, at.area)[0].id : S[picking], '', at); if (!at.me) recentAt = [at, ...recentAt.filter(x => spotKey('', x) !== spotKey('', at))].slice(0, 5); keep('recent-at', recentAt);
  $('sheet').close(); count = 8; early = false; door.open = ''; remember(); picking === 'stn' ? board() : trains();
}
function choose(id, as) {
  if (/^wrong/.test(picking)) return wrongPick(id, as);
  if (/^meet/.test(picking)) { MEET[picking.at(-1)] = { id, as: as || '', at: null }; return meet(); }
  if (picking === 'home') return setHome([id, as || '', null]); if (picking === 'work') return setWork([id, as || '', null]); if (picking === 'lost') return lostAt(id);
  if (picking === 'stn') { S.stn = id; S.stnAt = null; } else put(picking, id, as || ''); recent = [id, ...recent.filter(x => x !== id)].slice(0, 6); keep('recent', recent);
  $('sheet').close(); count = 8; early = false; remember(); picking === 'stn' ? board() : trains();
}
function setWork(h) { WORK = h; keep('work', h); $('sheet').close(); more(); form(); }
function setHome(h) { HOME = h; keep('home', h); way_.k = ''; form(); if (!$('v-more').hidden) { $('sheet').close(); return more(); } if (lostNow.at || !way_.from) lost(); else lostAt(way_.from); }
const remember = () => { sel = null; other = null; plain_ = false; ends = null; keep('trip', [S.from, S.to, S.stn, S.fromAs, S.toAs, S.fromAt, S.toAt, S.stnAt, S.seg]); };

// Map: a scrolling picture that is redrawn at the zoom you pick, so it stays sharp
// There are two: the city map, and the suburban one for trips on LIRR, Metro-North, NJ Transit or light rail.
let W = 0, VB = [-60, -330, 3680, 4190], mode = '', wantFar = false; const MAPS = { city: { file: 'map.svg', vb: VB }, far: { file: 'region.svg', vb: [0, 0, 5250, 4450] } };
async function useMap(k) {
  const m = $('map'), M = MAPS[k]; if (mode === k && m.querySelector('svg')) return true;
  try { M.el ||= await fetch(M.file).then(r => { if (!r.ok) throw 0; return r.text(); }).then(t => { const d = document.createElement('div'); d.innerHTML = t; return d.firstElementChild; }); } catch { m.innerHTML = '<p class="msg">The map did not load. Try again.</p>'; mode = ''; return false; }
  M.el.querySelector('#hl')?.remove(); m.replaceChildren(M.el); mode = k; VB = M.vb; $('far').textContent = k === 'far' ? 'City' : 'Suburbs';
  if (k === 'far') size(Math.max(m.clientWidth * 3.2, 1700), 2000, 2590, 0, 0, true); else size(Math.max(m.clientWidth * 2.6, 1500), 420, 1870, 0, 0, true); return true;
}
// The same drawing rule as regionmap.py
const region = id => spotOf(T.stops[id]), spotOf = s => { const x = (s.x + 73.99) * 84.37, y = -(s.y - 40.752) * 110.95, h = Math.hypot(x, y) || 1e-9, k = h ** .62 * 26.2 * 4.6 / h; return [2000 + x * k, 2590 + y * k]; };
const byRail = j => j.legs.some(l => [l.from, l.to].some(s => !['sub', 'path'].includes(T.stops[s].s)));
async function map() { if (other) return otherMap(); if (!(await useMap(mode || 'city'))) return; await route(); }
// The way along the drawn tracks between two stops of one train
function along(a, b, color) {
  const cost = { [a]: 0 }, via = {}, open = new Set([a]);
  while (open.size) {
    let u = null; for (const x of open) if (u === null || cost[x] < cost[u]) u = x;
    open.delete(u); if (u === b) break;
    for (const e of tracks[u] || []) { const c = cost[u] + e.len * (e.c === color ? 1 : 1.6) + 40; if (c < (cost[e.to] ?? Infinity)) { cost[e.to] = c; via[e.to] = { u, e }; open.add(e.to); } }
  }
  const pts = []; for (let x = b; x !== a;) { const v = via[x]; if (!v) return null; pts.unshift(...v.e.p); x = v.u; } return pts;
}
// Draw the picked journey over a faded map, with numbers that match the steps
const l0 = id => [...T.stops[id].routes][0];
const far = (a, b) => Math.hypot(T.stops[a].x - T.stops[b].x, T.stops[a].y - T.stops[b].y);
async function route() {
  const m = $('map'); if (S.fromAt || S.toAt) { await addresses(); if (!A || !aim(when())) return; }
  m.querySelector('#hl')?.remove(); $('rbar').hidden = plain_ || S.from === S.to; if ($('rbar').hidden) { if (mode !== (wantFar ? 'far' : 'city')) await useMap(wantFar ? 'far' : 'city'); return; }
  if (!sel) { const w = when(), j = T.journeys(w.day, S.from, S.to, w.s + lead(), 1)[0]; if (!j) { $('rbar').hidden = true; return; } sel = { key: S.from + S.to, list: ways(w.day, j.dep, j), i: 0, auto: true }; }
  const far_ = byRail(sel.list[sel.i]); if (!(await useMap(far_ ? 'far' : 'city'))) return; const svg = m.querySelector('svg');
  if (!tracks) { const t = {}; for (const [a, b, c, f] of await fetch('tracks.json').then(r => r.json())) { const p = []; let len = 0; for (let i = 0; i < f.length; i += 2) { p.push([f[i], f[i + 1]]); if (i) len += Math.hypot(f[i] - f[i - 2], f[i + 1] - f[i - 1]); } (t[a] ||= []).push({ to: b, c, p, len }); (t[b] ||= []).push({ to: a, c, p: [...p].reverse(), len }); } tracks = t; }
  svg.querySelector('#hl')?.remove();
  const j = sel.list[sel.i], spot = id => far_ ? region(id) : tracks[id][0].p[0], lines = [], ids = new Set();
  for (const l of j.legs) if (l.trip) { const s = l.L.s, c = T.routes[l.r].c; l.pts = []; for (let k = l.i; k < l.j; k++) l.pts.push(...((!far_ && along(s[k], s[k + 1], c)) || [spot(s[k]), spot(s[k + 1])])); for (let k = l.i; k <= l.j; k++) ids.add(s[k]); lines.push([l.pts, c]); }
  const walks = j.legs.map((l, k) => l.trip ? null : [j.legs[k - 1]?.pts?.at(-1) || spot(l.from), j.legs[k + 1]?.pts?.[0] || spot(l.to), l.outside]).filter(Boolean);
  j.legs.forEach(l => { ids.add(l.from); ids.add(l.to); });
  // An address is drawn as a pin beside its station, in the true direction. The map is not to scale.
  const homes = {}; for (const [end, at, o, p] of [['from', S.fromAt, ends?.pick?.from, j.legs[0].pts?.[0] || spot(j.legs[0].from)], ['to', S.toAt, ends?.pick?.to, j.legs.at(-1).pts?.at(-1) || spot(j.legs.at(-1).to)]]) if (at && o) { const dx = (at.x - stn(o).x) * .758, dy = -(at.y - stn(o).y), h = Math.hypot(dx, dy) || 1, r = 110 + Math.min(90, o.walk / 12); homes[end] = [p[0] + (dx / h || 0) * r, p[1] + (dy / h || 0) * r].map((v, i) => Math.min(VB[i] + VB[i + 2] - 40, Math.max(VB[i] + 40, v))); walks.push(end === 'from' ? [homes.from, p, 1] : [p, homes.to, 1]); }
  const d = p => 'M' + p.map(q => q.join(' ')).join('L'), all = [...lines.flatMap(l => l[0]), ...walks.flatMap(w => [w[0], w[1]])];
  const g = document.createElementNS('http://www.w3.org/2000/svg', 'g'); g.id = 'hl';
  g.innerHTML = `<rect x="${VB[0]}" y="${VB[1]}" width="${VB[2]}" height="${VB[3]}" fill="#fff" opacity=".8"/>` + ['#fff 38', '#111 28'].map(x => { const [c, w] = x.split(' '); return lines.map(l => `<path d="${d(l[0])}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"/>`).join(''); }).join('') + lines.map(l => `<path d="${d(l[0])}" fill="none" stroke="${l[1]}" stroke-width="19" stroke-linejoin="round" stroke-linecap="round"/>`).join('') + walks.map(w => `<path d="${d([w[0], w[1]])}" fill="none" stroke="#111" stroke-width="9" stroke-dasharray="1 15" stroke-linecap="round"/>`).join('') + Object.values(homes).map(([x, y]) => `<circle cx="${x}" cy="${y}" r="17" fill="#D93A30" stroke="#fff" stroke-width="6"/>`).join('');
  if (far_) for (const id of ids) if (['sub', 'fry'].includes(T.sys(l0(id)))) { const [x, y] = region(id); g.insertAdjacentHTML('beforeend', `<circle cx="${x}" cy="${y}" r="6" fill="#fff" stroke="#111" stroke-width="3"/>`); }
  for (const id of ids) { if (far_ && !svg.querySelector(`.st[data-id="${id}"]`)) continue; const twin = svg.querySelector(`.st[data-id="${id}"]`) ? id : id === 'Q01' ? 'R23' : T.places[T.stops[id].c].stops.filter(x => svg.querySelector(`.st[data-id="${x}"]`)).sort((x, y) => far(x, id) - far(y, id))[0]; svg.querySelectorAll(`.st[data-id="${twin}"]`).forEach(e => g.append(e.cloneNode(true))); }
  for (const [id, as] of [[S.from, S.fromAs], [S.to, S.toAs]]) if (as && !(as === S.fromAs ? S.fromAt : S.toAt)) { const e = [...svg.querySelectorAll('.pl')].find(x => x.querySelector('text').textContent === as || x.querySelector('title').textContent.startsWith(as + ':')); if (e) g.append(e.cloneNode(true)); }
  const pt = {}; j.legs.forEach((l, k) => { if (l.pts) { pt[l.from + 'a'] = l.pts[0]; pt[l.to + 'z'] = l.pts.at(-1); } });
  const X = all.map(p => p[0]), Y = all.map(p => p[1]), x0 = Math.min(...X), x1 = Math.max(...X), y0 = Math.min(...Y), y1 = Math.max(...Y), fit = () => Math.min((m.clientWidth - 70) / (x1 - x0 + 40), (m.clientHeight - 110) / (y1 - y0 + 40)) * VB[2], day = when().day;
  // Name tags are sized for the screen, so they read well on a phone at this zoom
  const pts_ = [], tag = (p, n, id, own) => { const t = own || T.stops[id].n, o = pts_.find(q => q.t === t && Math.hypot(q.p[0] - p[0], q.p[1] - p[1]) < 60); o ? o.n.push(n) : pts_.push({ p, n: [n], t }); };
  for (const s of steps(j)) s.door === 'from' ? tag(homes.from, s.n, s.at, S.fromAs) : tag((s.leg ? pt[s.at + 'a'] : pt[s.at + 'z']) || spot(s.at), s.n, s.at);
  if (homes.to) tag(homes.to, '✓', j.legs.at(-1).to, S.toAs); else tag(walks.length && !j.legs.at(-1).trip ? walks.filter(w => w[1] !== homes.to).at(-1)[1] : j.legs.at(-1).pts.at(-1), '✓', j.legs.at(-1).to);
  $('rbar').innerHTML = `<div class="rh"><b>${esc(S.fromAs || plain(S.from))} → ${esc(S.toAs || plain(S.to))}</b><button data-r="steps">Steps</button><button data-r="clear">Clear</button></div>` + (sel.list.length > 1 ? `<div class="chips">${sel.list.map((o, i) => `<button data-r="${i}"${i === sel.i ? ' aria-current="true"' : ''}>${o.legs.filter(l => l.trip).map(l => badge(l.r)).join('')} ${dur(o.arr - o.dep + lead() + tail())}${tags(o)}<small>${tm(o.dep - lead())}, ${mi(o)}, ${cost(T.fare(o, day))}</small></button>`).join('')}</div>` : `<p>${tm(j.dep - lead())} to ${tm(j.arr + tail())}, ${dur(j.arr - j.dep + lead() + tail())}${ends ? ', with the walk' : ''}</p>`);
  const chip = $('rbar').querySelector('[aria-current]'); if (chip) chip.parentElement.scrollLeft = chip.offsetLeft - 16;
  const w = Math.min(5200, Math.max(least(), fit())), u = VB[2] / w, clamp = (c, lo, len, see) => see >= len ? lo + len / 2 : Math.min(lo + len - see / 2, Math.max(lo + see / 2, c)), high = m.clientHeight * u / 2, cx = clamp((x0 + x1) / 2, VB[0], VB[2], m.clientWidth * u), cy = clamp((y0 + y1) / 2, VB[1], VB[3], 2 * high), half = Math.min(m.clientWidth, w) * u / 2, done = [], stems = [];
  const pins = document.createElementNS('http://www.w3.org/2000/svg', 'g'); pins.setAttribute('pointer-events', 'none');
  const seg = []; for (const l of [...lines.map(l => l[0]), ...walks.map(w => w.slice(0, 2))]) for (let i = 1; i < l.length; i++) for (let k = 0; k <= 8; k++) seg.push([l[i - 1][0] + (l[i][0] - l[i - 1][0]) * k / 8, l[i - 1][1] + (l[i][1] - l[i - 1][1]) * k / 8]);
  pins.innerHTML = pts_.map(({ p: [x, y], n, t }) => {
    const num = n.join(' '), W1 = (num.length * 8 + 16) * u, W2 = (t.length * 7.6 + 14) * u, H = 26 * u, WW = W1 + W2, G = 16 * u; let best;
    for (const [dx, dy] of [[0, -1], [0, 1], [1, 0], [-1, 0], [1, -1], [-1, -1], [1, 1], [-1, 1], [0, -2.4], [0, 2.4], [1, -2.4], [-1, -2.4], [1, 2.4], [-1, 2.4], [0, -3.8], [0, 3.8], [1, -3.8], [-1, 3.8]]) {
      let bx = x + dx * (WW / 2 + G) - WW / 2; let by = y + dy * (H / 2 + G) - H / 2; by = Math.min(cy + high - H - 6 * u, Math.max(cy - high + 6 * u, by)); bx = Math.min(cx + half - WW - 6 * u, Math.max(cx - half + 6 * u, bx));
      const c = done.filter(d => bx < d[0] + d[2] + 4 * u && bx + WW + 4 * u > d[0] && by < d[1] + H + 4 * u && by + H + 4 * u > d[1]).length * 100 + seg.filter(q => q[0] > bx && q[0] < bx + WW && q[1] > by - 6 * u && q[1] < by + H + 6 * u).length;
      if (!best || c < best[0]) best = [c, bx, by];
    }
    // Still no free spot: look over the whole visible map for the nearest one
    if (best[0] >= 100) for (let by = cy - high + 6 * u, near = Infinity; by < cy + high - H - 6 * u; by += 10 * u) for (let bx = cx - half + 6 * u; bx < cx + half - WW - 6 * u; bx += 12 * u) { const q = Math.hypot(bx + WW / 2 - x, by + H / 2 - y); if (q < near && !done.some(d => bx < d[0] + d[2] + 3 * u && bx + WW + 3 * u > d[0] && by < d[1] + H + 3 * u && by + H + 3 * u > d[1])) { near = q; best = [0, bx, by]; } }
    const [, bx, by] = best, f = t && n.includes('✓') ? '#0a7a3d' : '#111'; done.push([bx, by, WW]);
    stems.push(`<path d="M${x} ${y}L${Math.min(bx + WW, Math.max(bx, x))} ${by + H / 2}" stroke="#111" stroke-width="${2 * u}"/>`); return `<rect x="${bx}" y="${by}" width="${WW}" height="${H}" rx="${7 * u}" fill="#fff" stroke="${f}" stroke-width="${2 * u}"/><path d="M${bx + W1} ${by}V${by + H}H${bx + 7 * u}a${7 * u} ${7 * u} 0 0 1 ${-7 * u} ${-7 * u}V${by + 7 * u}a${7 * u} ${7 * u} 0 0 1 ${7 * u} ${-7 * u}Z" fill="${f}"/><g font-size="${14 * u}" font-weight="700"><text x="${bx + W1 / 2}" y="${by + 18 * u}" fill="#fff" text-anchor="middle">${num}</text><text x="${bx + W1 + W2 / 2}" y="${by + 18 * u}" fill="#111" text-anchor="middle">${esc(t)}</text></g>`;
  }).join('');
  pins.innerHTML = stems.join('') + pins.innerHTML;
  g.append(pins); svg.append(g);
  size(w, (x0 + x1) / 2, (y0 + y1) / 2, 0, 0, true);
}
function size(w, mx, my, px = $('map').clientWidth / 2, py = $('map').clientHeight / 2, centre) {
  const m = $('map'), svg = m.firstElementChild; w = Math.min(9000, Math.max(least(), w)); W = w; svg.style.marginInline = 'auto'; svg.style.width = w + 'px'; svg.style.height = w * VB[3] / VB[2] + 'px';
  if (centre) { px = m.clientWidth / 2; py = m.clientHeight / 2; }
  m.scrollLeft = (mx - VB[0]) / VB[2] * w - px; m.scrollTop = (my - VB[1]) / VB[2] * w - py;
}
const least = () => Math.min($('map').clientWidth, $('map').clientHeight * VB[2] / VB[3]);
const at = (px, py) => [($('map').scrollLeft + px - Math.max(0, ($('map').clientWidth - W) / 2)) / W * VB[2] + VB[0], ($('map').scrollTop + py) / W * VB[2] + VB[1]];
{ let g; const m = $('map'), mid = e => { const r = m.getBoundingClientRect(), [a, b] = e.touches; return [(a.clientX + b.clientX) / 2 - r.left, (a.clientY + b.clientY) / 2 - r.top, Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY)]; };
  m.addEventListener('touchstart', e => { if (e.touches.length === 2 && W) { const [x, y, d] = mid(e); g = { x, y, d, k: 1, p: at(x, y), sl: m.scrollLeft, st: m.scrollTop }; } }, { passive: true });
  m.addEventListener('touchmove', e => { if (g && e.touches.length === 2) { e.preventDefault(); const [, , d] = mid(e); g.k = d / g.d; const s = m.firstElementChild.style; s.transformOrigin = `${g.sl + g.x}px ${g.st + g.y}px`; s.transform = `scale(${g.k})`; } }, { passive: false });
  const end = () => { if (g) { m.firstElementChild.style.transform = ''; size(W * g.k, ...g.p, g.x, g.y); g = null; } }; m.addEventListener('touchend', end); m.addEventListener('touchcancel', end);
  m.addEventListener('wheel', e => { if (e.ctrlKey && W) { e.preventDefault(); const r = m.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top; size(W * Math.exp(-e.deltaY / 200), ...at(x, y), x, y); } }, { passive: false });
  let drag; m.addEventListener('pointerdown', e => { if (e.pointerType === 'mouse') drag = [e.clientX, e.clientY, m.scrollLeft, m.scrollTop, 0]; });
  addEventListener('pointermove', e => { if (drag) { m.scrollLeft = drag[2] - e.clientX + drag[0]; m.scrollTop = drag[3] - e.clientY + drag[1]; drag[4] ||= Math.hypot(e.clientX - drag[0], e.clientY - drag[1]) > 6; } });
  let moved; addEventListener('pointerup', () => { moved = drag && drag[4]; drag = null; });
  m.addEventListener('click', e => { const s = e.target.closest('[data-id]'); if (s && !moved) here(T.stops[s.dataset.id].c, s.classList.contains('pl') ? s.querySelector('title').textContent.split(':')[0] : ''); }); }

function here(id, as) {
  here.at = [id, as]; const p = T.places[id];
  sheet(as || p.name, `<p>${as ? `Station: ${esc(p.name)}. ` : ''}${badges(p.routes)}</p><div class="more"><button data-h="from">Go from here</button><button data-h="to">Go to here</button><button data-h="stn">Next trains</button></div>`);
}
function more() {
  const d = clock().day, p = d >= '2027-01-03' ? 3.5 : 3.25;
  $('places').innerHTML = places.map((x, i) => `<button data-pl="${i}"><svg viewBox="-17 -17 34 34" aria-hidden="true"><g>${x.v}</g></svg><span><b>${esc(x.n)}</b><small>${stop(x.s)}</small></span></button>`).join('');
  $('fares').innerHTML = [['PATH, one ride', money(p)], ...(d < '2027-01-03' ? [['PATH, from 3 January 2027', '$3.50']] : []), ['PATH, 65 and over or disability', 'half fare'], ['Subway, one ride', '$3.00'], ['Subway, most you pay in 7 days with the same card', '$35.00'], ['Subway, reduced fare', '$1.50'], ['LIRR or Metro-North inside the city', '$5.25, or $7.25 peak'], ['LIRR and Metro-North farther out', 'shown with each trip'], ['City bus, one ride', '$3.00'], ['City express bus', '$7.25'], ['NYC Ferry, one ride', '$5.00'], ['Citi Bike without a membership', '$4.99 to unlock, e-bikes $0.41 a minute'], ['NJ Transit trains, buses and light rail', 'see njtransit.com'], ['Harrison to a subway station', `${money(p + 3)}, PATH plus subway`]].map(([a, b]) => `<div><b>${a}</b><span>${b}</span></div>`).join('');
  $('help').innerHTML = [['PATH live alerts', 'https://www.panynj.gov/path/en/alerts.html', 'panynj.gov'], ['Subway service status', 'https://www.mta.info/', 'mta.info'], ['PATH phone', '', '(800) 234-7284'], ['MTA phone', '', '511, or 718-330-1234'], ['Emergency', '', '911'], ['New York City services', '', '311']].map(([a, u, b]) => u ? `<a href="${u}" target="_blank" rel="noopener"><b>${a}</b><span>${b}</span></a>` : `<div><b>${a}</b><span>${b}</span></div>`).join('');
  $('about').textContent = `${canLive ? 'Live times come from the MTA and PATH live feeds and are marked Live. Other times are printed timetables.' : 'Times are printed timetables, not live positions.'} Subway: MTA timetable for 1 November 2026 to 15 May 2027. LIRR: to 28 February 2027. Metro-North: to 22 May 2027. NJ Transit: to 1 May 2027. NYC Ferry: its timetable of 26 December 2026. City buses: MTA timetable to 2 January 2027, used here for later dates too. NJ Transit buses: the ones that stop near Harrison or a PATH station in New Jersey. Citi Bike: its station list of December 2026. Railroad fares: MTA tables of January and July 2026. PATH: its timetable for 22 December 2026 to 26 March 2027, used here for later dates too. Step-free stations and elevators: MTA and NJ Transit lists. Subway entrances: MTA list on data.ny.gov. Other entrances, one-direction stairs and the small street map: © OpenStreetMap contributors, December 2026, under the Open Database License. Toilets: New York City open data, November 2026, the MTA and OpenStreetMap. Shops: OpenStreetMap and Overture Maps, December 2026. Walking times are estimates. Addresses: Overture Maps Foundation, December 2026, from New York City open data and the US National Address Database. They are stored in the app, so what you type, and your location, stay on your phone unless you tap a Google Maps link.${SERVER ? ' A rider report sends only the station or toilet and your choice. It has no name and is deleted within a day.' : ''}${ACCOUNTS ? ' If you log in, your name, email, saved trips, home, work and settings are also kept in your account, with any address in them, until you delete it.' : ''} N-Indicator is not connected to the MTA, PATH, NJ Transit or m-Indicator.`;
  if (ABOUT[Lang.now]) $('about').textContent = ABOUT[Lang.now] + (SERVER ? { es: ' Un aviso de pasajero envía solo la estación y su elección. No lleva nombre y se borra en un día.', hi: ' यात्री की सूचना में सिर्फ़ स्टेशन और आपकी पसंद भेजी जाती है। उसमें नाम नहीं होता और वह एक दिन में मिटा दी जाती है।', zh: '乘客报告只发送车站和您的选择，不含姓名，一天内删除。' }[Lang.now] : '') + (ACCOUNTS ? { es: ' Si inicia sesión, su nombre, su correo, sus viajes guardados, su casa, su trabajo y sus ajustes también se guardan en su cuenta, con las direcciones que tengan, hasta que la elimine.', hi: ' लॉग इन करने पर आपका नाम, ईमेल, सेव की गई यात्राएँ, घर, काम की जगह और सेटिंग, उनमें दिए पतों के साथ, आपके खाते में भी रहती हैं, जब तक आप खाता न मिटाएँ।', zh: '如果您登录，您的姓名、邮箱、已存行程、家、工作地点和设置（包括其中的地址）也会保存在账户中，直到您删除账户。' }[Lang.now] : ''); for (const [b, h, t] of [['homeb', HOME, 'Set my home'], ['workb', WORK, 'Set my work']]) $(b).textContent = h ? h[2]?.label || h[1] || plain(h[0]) : t; $('voice').value = voice ? '1' : ''; $('lang').value = Lang.now; $('theme').value = load('theme', ''); $('lnote').hidden = Lang.now === 'en';
  taxi(); install(); account(); $('fbk').hidden = !FEEDBACK; $('owb').hidden = !TRIPS_ON; $('size').value = load('size', '');
}
const ABOUT = {
  es: 'Los horarios son oficiales: metro hasta el 15 de mayo de 2027, LIRR hasta el 28 de febrero, Metro-North hasta el 22 de mayo, NJ Transit hasta el 1 de mayo, PATH hasta el 26 de marzo y autobuses de la MTA hasta el 2 de enero de 2027. Para fechas posteriores se repite el último horario. Los tiempos a pie son aproximados. Direcciones: Overture Maps Foundation, diciembre de 2026. Entradas y calles: © colaboradores de OpenStreetMap, licencia ODbL. Todo se guarda en la app: lo que escribe y su ubicación no salen del teléfono, salvo si abre un enlace de Google Maps. N-Indicator no está vinculada a la MTA, PATH, NJ Transit ni m-Indicator.',
  hi: 'समय-सारणी आधिकारिक है: सबवे 15 मई 2027 तक, LIRR 28 फ़रवरी तक, Metro-North 22 मई तक, NJ Transit 1 मई तक, PATH 26 मार्च तक और MTA बसें 2 जनवरी 2027 तक। उसके बाद की तारीख़ों पर आख़िरी समय-सारणी दोहराई जाती है। पैदल का समय अनुमान है। पते: Overture Maps Foundation, दिसंबर 2026। प्रवेश द्वार और गलियाँ: © OpenStreetMap योगदानकर्ता, ODbL लाइसेंस। सब कुछ ऐप में ही रहता है: आप जो लिखते हैं और आपकी लोकेशन फ़ोन से बाहर नहीं जाती, जब तक आप Google Maps का लिंक न खोलें। N-Indicator का MTA, PATH, NJ Transit या m-Indicator से कोई संबंध नहीं है।',
  zh: '时刻表来自官方：地铁至2027年5月15日，LIRR 至2月28日，Metro-North 至5月22日，NJ Transit 至5月1日，PATH 至3月26日，MTA 巴士至2027年1月2日。之后的日期沿用最近的时刻表。步行时间为估算。地址：Overture Maps Foundation，2026年12月。入口和街道：© OpenStreetMap 贡献者，ODbL 许可。所有数据都保存在应用中：您输入的内容和您的位置不会离开手机，除非您打开 Google 地图链接。N-Indicator 与 MTA、PATH、NJ Transit 或 m-Indicator 无关。',
};
function taxi() {
  const mi = Math.max(0, +$('mi').value || 0), sl = Math.max(0, +$('slow').value || 0), t = 3 + .7 * Math.ceil(mi * 5 - 1e-9) + .7 * Math.ceil(sl) + 1.5 + +$('tw').value + +$('ta').value;
  $('taxi').innerHTML = `<b>About ${money(t)}</b>before tip and tolls, within New York City. Includes the state and city surcharges.`;
}
let prompt;
addEventListener('beforeinstallprompt', e => { e.preventDefault(); prompt = e; install(); });
const inApp = matchMedia('(display-mode: standalone)').matches || navigator.standalone || /NIndicatorApp/.test(navigator.userAgent), top_ = window.top === window, IOS = /iPhone|iPad|iPod/.test(navigator.userAgent) || /Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1;
const IPHONE = `<ol class="how"><li>Tap the menu at the left end of the address bar, then Share. On iOS 26 the menu is three dots on the right. If you see a Share button instead, tap that.</li><li>Tap View More or scroll down, then tap Add to Home Screen.</li><li>Leave Open as Web App on and tap Add.</li><li>Open N-Indicator from the Home Screen once while you have internet. After that it opens without internet too.</li></ol>`;
const DIFF = () => `<p class="fine"><span>On iPhone there is no widget, alerts cannot ring while the app is closed, and ${SERVER ? 'NYC Ferry shows' : 'PATH and NYC Ferry show'} timetable times instead of live times.</span></p>`;
let kept = false;
function install() {
  if (APP || !top_ || location.hostname.includes('claude')) return; $('insb').hidden = inApp && !IOS;
  const here = kept ? '<p class="ok">Saved on this phone. It opens without internet.</p>' : '';
  $('hs').innerHTML = IOS && !inApp && !load('hs', 0) ? '<div class="msg hs"><b>Put N-Indicator on your Home Screen</b><button class="lnk" data-hs="how">Show me how</button><button class="lnk" data-hs="no">Not now</button></div>' : '';
  if (inApp) { $('install').innerHTML = IOS || here ? `<p><b>On this phone</b></p>${here}${IOS ? DIFF() : ''}` : ''; return; }
  const ios = IOS;
  $('install').innerHTML = `${here}${prompt ? '<button class="act" id="inst" style="width:100%">Install N-Indicator</button>' : ios ? IPHONE + DIFF() : '<p>Open the browser menu and choose Install app or Add to Home screen.</p>'}`;
  const b = $('inst'); if (b) b.onclick = () => { prompt.prompt(); prompt = null; install(); };
}
$('hs').onclick = e => { const k = e.target.dataset.hs; if (k === 'how') sheet('Put it on your Home Screen', IPHONE + DIFF()); if (k === 'no') { keep('hs', 1); install(); } };
// Live times. The Android app fetches the feeds itself; a website reads them directly; inside claude.ai pages the outside world is closed off.
const APP = /NIndicatorApp/.test(navigator.userAgent), canLive = APP || (top_ && !location.hostname.includes('claude')), M = 'https://api-endpoint.mta.info/Dataservice/mtagtfsfeeds/';
const FEED = APP ? { mta: f => 'live/mta' + f, path: () => 'live/path', alerts: () => 'live/alerts', lirr: () => 'live/lirr', mnr: () => 'live/mnr', ferry: () => 'live/ferry', lirralerts: () => 'live/lirralerts', mnralerts: () => 'live/mnralerts', news: () => 'live/news', lifts: () => 'live/lifts', njt: () => SERVER + '/njt/rail' } : { mta: f => M + 'nyct%2Fgtfs' + f, path: () => SERVER ? SERVER + '/path' : 'https://www.panynj.gov/bin/portauthority/ridepath.json', alerts: () => M + 'camsys%2Fsubway-alerts.json', lirr: () => M + 'lirr%2Fgtfs-lirr', mnr: () => M + 'mnr%2Fgtfs-mnr', ferry: () => 'https://nycferry.connexionz.net/rtt/public/utility/gtfsrealtime.aspx/tripupdate', lirralerts: () => M + 'camsys%2Flirr-alerts.json', mnralerts: () => M + 'camsys%2Fmnr-alerts.json', news: () => SERVER ? SERVER + '/news' : 'https://www.panynj.gov/bin/portauthority/everbridge/incidents?status=All&department=Path', lifts: () => M + 'nyct%2Fnyct_ene.json', njt: () => SERVER + '/njt/rail' };
let base, polling, polled = 0;
const onScreen = () => new Set(!$('v-stations').hidden ? T.places[S.stn].routes : [...shown, ...(trains.opts || [])].flatMap(j => j.legs.filter(l => l.trip).map(l => l.r)));
async function poll() {
  if (!live || polling || document.hidden) return; polling = true;
  try { if (navigator.onLine === false) { live.feeds = {}; live.path = null; live.at = {}; } else await live.refresh(polled ? onScreen() : null); } finally { polling = false; }
  if (live.lifts && !ACC) stepReady(); polled = Date.now(); lay(); retime(); if (!$('sheet').open) redraw();
}
function lay() { if (!live) return; T = live.mix(clock(), Date.now() / 1000); if (A) A.T = T; ends = null; }
const redraw = () => { if (early) return; if (!$('v-trains').hidden && S.now) trains(); else if (!$('v-trains').hidden) bar(); if (!$('v-stations').hidden) board(); };
// What is live right now, in one line
function status(routes) {
  if (!canLive) return ['off', 'Printed timetable. Live times work in the Android app, not on this page.'];
  if (!polled) return ['wait', 'Getting live times…'];
  const u = Date.now() / 1000, all = [...new Set([...routes].map(r => live.njt && T.routes[r]?.s === 'lrt' ? 'lrt' : Live.feed(r)))], need = all.filter(f => f !== 'lrt' && (f !== 'njt' || live.njt)), ok = f => f === 'lirr' || f === 'mnr' || f === 'ferry' || f === 'njt' ? live.rail[f] && u - live.rail[f].t < 300 : f === 'path' ? live.path?.some(m => u - m.seen < 300) : live.feeds[f] && u - live.feeds[f].t < 300, good = need.filter(ok), bad = need.filter(f => !ok(f));
  // The time of the oldest feed on screen, not of this moment
  const age = f => live.rail[f]?.t ?? (f === 'path' ? u : live.feeds[f]?.t ?? u), at = tm(clock().s - Math.max(0, u - Math.min(u, ...good.map(age))) + 86400); if (navigator.onLine === false) return ['off', 'No internet. These are printed timetable times.'];
  if (!need.length) return ['off', live.njt ? 'Light rail times are printed timetable times.' : 'NJ Transit and light rail times are printed timetable times.'];
  // PATH and NYC Ferry do not let web pages read their live times
  if (!APP && !good.length && bad.every(f => f === 'path' && !SERVER || f === 'ferry')) return ['off', `${bad.length > 1 ? 'PATH and NYC Ferry live' : bad[0] === 'path' ? 'PATH live' : 'NYC Ferry live'} times show only in the Android app. These are official timetable times.`];
  if (!good.length) return ['off', 'Live times are not available right now. These are printed timetable times.'];
  const lack = [...bad, ...all.filter(f => f === 'lrt' || f === 'njt' && !live.njt)]; if (lack.length) return ['part', `Live at ${at}, except ${[...new Set(lack.map(f => ({ path: 'PATH', lirr: 'LIRR', mnr: 'Metro-North', njt: 'NJ Transit', lrt: 'light rail', ferry: 'NYC Ferry' })[f] || 'some subway lines'))].join(' and ')}: timetable times.`];
  return ['on', `Live at ${at}. Unmarked trains are timetable times.`];
}
function bar() {
  if (!$('v-stations').hidden && S.seg !== 'rail') return;
  const board_ = !$('v-stations').hidden, w = when(), today = board_ || w.day === clock().day, [k, t] = today ? status(onScreen()) : ['off', 'Printed timetable for this date. Live times are for today only.'], el = board_ ? $('live2') : $('live'), r = board_ ? onScreen() : new Set((shown[0]?.legs || []).filter(l => l.trip).map(l => l.r));
  const stops = board_ ? T.places[S.stn].stops : (shown[0]?.legs || []).flatMap(l => l.trip ? l.L.s.slice(l.i, l.j + 1) : [l.from, l.to]);
  el.innerHTML = `<p class="lv ${k}"><i></i>${t}</p>` + warn(live && r.size ? live.alertsFor(r, stops, board_ ? Date.now() / 1000 : moment(w)) : []);
}
const moment = w => { const c = clock(); return Date.now() / 1000 + (Date.parse(w.day) - Date.parse(c.day)) / 1000 + w.s - c.s; };
const signs = t => esc(t).replace(/\[([A-Z0-9]{1,3})\]/g, (m, r) => T.routes[r] ? badge(r) : r).replace(/\n+/g, '<br>');
function warn(list) {
  if (!list.length) return ''; const one = a => `<details class="al${a.plan ? ' plan' : ''}"><summary data-raw><span><b>${esc(a.kind || 'Service change')}</b> ${signs(a.head)}</span></summary><p${a.text ? ' data-raw' : ''}>${a.when ? `<b>${esc(a.when)}</b><br>` : ''}${signs(a.text) || 'No more detail given.'}</p></details>`;
  return one(list[0]) + (list.length > 1 ? `<details class="al rest"${warn.open ? ' open' : ''}><summary>${list.length - 1} more service ${list.length > 2 ? 'changes' : 'change'} on these lines</summary>${list.slice(1).map(one).join('')}</details>` : '');
}
// The mark beside one train: live and how late, or nothing for a timetable time
function mark(l) {
  const s = Live.state(l); if (!s) return ''; const n = s.late;
  return s.note ? `<span class="lm late">Live · ${esc(s.note)}</span>` : n == null ? '<span class="lm">Live</span>' : n >= 2 ? `<span class="lm late">Live · ${n} min late</span>` : n <= -2 ? `<span class="lm">Live · ${-n} min early</span>` : '<span class="lm">Live · on time</span>';
}
// The phone's own position. It stays on the phone: it is only compared with the stations and streets in the app.
const spot_ = () => new Promise((ok, no) => navigator.geolocation ? navigator.geolocation.getCurrentPosition(p => ok(p.coords), no, { enableHighAccuracy: true, timeout: 20000, maximumAge: 60000 }) : no({ code: 1 }));
async function findMe() {
  const [c] = await Promise.all([spot_(), addresses()]); if (!A) throw { code: 9 };
  const w = A.where(c.latitude, c.longitude); if (w.station > 30000) throw { code: 8, m: w.station };
  return { me: true, t: Date.now(), label: 'My location', street: w.street, area: w.area, y: +c.latitude.toFixed(5), x: +c.longitude.toFixed(5) };
}
async function useMe() {
  const el = $('mesay'), end = picking; if (!el) return; el.textContent = 'Finding you…';
  try {
    const at = await findMe(); if (!$('sheet').open || picking !== end || !el.isConnected) return;
    chooseAt(at);
  } catch (e) {
    if (!el.isConnected) return;
    el.textContent = e.code === 8 ? `You are about ${Math.round(e.m / 1609)} miles from the nearest station here. Type an address instead.` : e.code === 1 ? APP ? 'Location is off for N-Indicator. Allow it in the phone settings, or type an address.' : location.hostname.includes('claude') || !top_ ? 'This page may not read your location. It works in the Android app.' : IOS ? 'Location is off. In the iPhone settings, open Privacy & Security, Location Services, Safari Websites and choose While Using the App. Or type an address.' : 'Location is off for this page. Allow it in the browser, or type an address.' : 'Could not find you just now. Try again near a window or outside, or type an address.';
  }
}
// Buses and Citi Bike. Both files load after the timetable, so the first screen is not held up.
let BUS, BIKES, MIX, other = null, busy; const HOL = () => base.meta.hol;
const loadBus = () => busy ||= Promise.all([fetch('bus.json').then(r => r.json()), fetch('bikes.json').then(r => r.json())]).then(([b, k]) => { BUS = new Buses(b); MIX = null; BIKES = k.map(([n, y, x, cap, id]) => ({ n, y, x, cap, id })); if ($('sheet').open) return $('q').value && picking === 'stn' && !$('sq').hidden ? find($('q').value) : 0; if (!$('v-trains').hidden && !early) trains(); if (!$('v-stations').hidden) board(); }).catch(e => { console.error(e); busy = null; });
const bb = r => `<span class="b p" style="background:${r.c};color:${r.t}">${esc(r.b)}</span>`;
const middle = id => { const l = T.places[id].stops.map(s => T.stops[s]); return { y: l.reduce((n, s) => n + s.y, 0) / l.length, x: l.reduce((n, s) => n + s.x, 0) / l.length }; };
const metres = (a, b) => Addresses.metres(a.y, a.x, b.y, b.x), bm = m => tm(m * 60 + 86400), nowMin = c => Math.floor(c.s / 60);
const busFare = r => r.nj ? 'NJ Transit bus ticket (price not in this app)' : /^(BM|QM|SIM|BXM|X)\d/i.test(r.b) ? '$7.25, express bus' : /^Q70/.test(r.b) ? 'free' : '$3.00, with a free change to the subway or another bus within 2 hours';
const busNote = day => (day > BUS.d.mta ? '<p class="msg">The MTA has printed its bus times up to 2 January 2027. After that this app repeats the same week, so check the sign at the stop.</p>' : '');
// Bus lines whose number matches what was typed
function busHits(q) {
  const k = q.toLowerCase().replace(/\b(bus|nj ?transit|sbs|line|route)\b/g, '').replace(/[^a-z0-9]/g, ''); if (!k || !BUS) return []; const key = r => r.b.toLowerCase().replace(/[^a-z0-9]/g, '');
  return BUS.routes.filter(r => key(r) === k || (/\d/.test(k) || k.length < 4) && key(r).startsWith(k)).sort((a, b) => (key(b) === k) - (key(a) === k) || a.b.localeCompare(b.b, 'en', { numeric: true })).slice(0, 6).map(r => `<button class="res" data-br="${r.i}"><b>${esc(r.b)} bus</b><small>${esc(r.n)}${r.nj ? '. NJ Transit' : ''}</small>${bb(r)}</button>`);
}
// Live bus times, through the small server, which holds the MTA key. Only the stops on screen are asked for, at most every 30 seconds.
async function askBus(stops) {
  if (!BUS_ON || !SERVER || !BUS || askBus.on || document.hidden || navigator.onLine === false) return; const now = Date.now(), at = askBus.at, want = [...new Set(stops)].filter(s => BUS.stops[s].id && !BUS.at[s].every(([p]) => p.r.nj) && now - (at.get(s)?.asked || 0) > 30000).slice(0, 10); if (!want.length) return;
  askBus.on = true; let hit = false; for (const s of want) at.set(s, { ...at.get(s), asked: now });
  try {
    const r = await fetch(`${SERVER}/bus?s=${want.map(s => BUS.stops[s].id)}`, { cache: 'no-store', signal: AbortSignal.timeout(12000) }); if (!r.ok) throw Error(r.status); const j = (await r.json()).stops;
    for (const s of want) { const x = j?.[BUS.stops[s].id]; if (x && Array.isArray(x.l)) { at.set(s, { asked: now, t: x.t, l: x.l.filter(v => Array.isArray(v) && typeof v[0] === 'string' && v[3] > 0 && (!v[4] || x.t - v[4] < 300)) }); hit = true; } }
    askBus.bad = !hit;
  } catch { askBus.bad = true; } finally { askBus.on = false; }
  layBus(); if (!$('sheet').open) redraw(); else if (busStop.on != null && $('sb').querySelector('[data-busat]')) busStop(busStop.on, true);
}
askBus.at = new Map();
// Times older than two minutes are not live any more: the printed ones come back
const busFresh = s => { const x = askBus.at.get(s); return x?.l && Date.now() / 1000 - x.t < 120 ? x : null; };
function layBus() { if (!BUS || !BUS_ON && !BUS.live) return; const c = clock(), m = new Map(); if (BUS_ON) for (const [s, x] of askBus.at) { if (busFresh(s)) m.set(s, x.l); else if (Date.now() - x.asked > 6e5) askBus.at.delete(s); } BUS.lay(c.day, Math.round(Date.now() / 1000) - Math.floor(c.s), m, HOL()); }
function busLv(stops) {
  if (!BUS_ON) return ['off', 'Printed bus times. Live bus times are not in this app.']; if (navigator.onLine === false) return ['off', 'No internet. These are printed timetable times.'];
  const f = stops.map(busFresh).filter(Boolean); return f.length ? ['on', `Live at ${tm(clock().s - Math.max(0, Date.now() / 1000 - Math.min(...f.map(x => x.t))) + 86400)}. Unmarked buses are printed times.`] : askBus.bad ? ['off', 'Live times are not available right now. These are printed timetable times.'] : stops.some(s => BUS.stops[s].id && !BUS.at[s].every(([p]) => p.r.nj)) ? ['wait', 'Getting live times…'] : ['off', 'NJ Transit bus times are printed times.'];
}
// The mark beside one bus. When its last report is over a minute old, the mark says so
function busMark(x) {
  if (!x.live) return ''; const old = Math.floor((Date.now() / 1000 - x.seen) / 60); if (x.seen && old >= 1) return `<span class="lm">Live · seen ${old} min ago</span>`;
  const n = x.plan == null ? null : x.dep - x.plan; return n == null ? '<span class="lm">Live</span>' : n >= 2 ? `<span class="lm late">Live · ${n} min late</span>` : n <= -2 ? `<span class="lm">Live · ${-n} min early</span>` : '<span class="lm">Live · on time</span>';
}
const here_ = () => S.stnAt || middle(S.stn), hereName = () => S.stnAt ? S.stnAt.me ? 'you' : S.stnAt.label : plain(S.stn);
function busBoard() {
  if (!BUS) { loadBus(); $('live2').innerHTML = ''; $('board').innerHTML = '<p class="load">Loading the buses…</p>'; return; }
  layBus(); const c = clock(), list = BUS.around(here_(), 500, c.day, nowMin(c), 90, HOL()), show_ = busBoard.all ? list : list.slice(0, 14); busBoard.list = list.map(x => x.list[0]);
  const near_ = [...new Set(show_.map(x => x.s.i))], [k, say] = busLv(near_); askBus(near_); $('live2').innerHTML = `<p class="lv ${k}"><i></i>${say}</p>`;
  $('board').innerHTML = `<h2>Buses near ${esc(hereName())}, ${tm(c.s)}</h2>` + busNote(c.day) + (list.length ? '<div class="card">' + show_.map((x, i) => { const l = x.list; return `<button class="tr bd" data-bb="${i}">${bb(l[0].p.r)}<span class="m"><b>${esc(l[0].p.head)}</b>${busMark(l[0])}</span><span class="t">${l[0].dep - nowMin(c)}<small>min</small></span><span class="d">${esc(x.s.n)}, ${Buses.foot(x.m)} min walk.${l.length > 1 ? ` Then ${l.slice(1, 4).map(d => bm(d.dep)).join(', ')}` : ''}</span><span class="r">${bm(l[0].dep)}</span></button>`; }).join('') + '</div>' : '<p class="msg">No buses within a short walk in the next 90 minutes. The app has all New York City buses, and the NJ Transit buses that stop near Harrison or a PATH station.</p>') + (list.length > 14 ? `<div class="more"><button data-act="wide">${busBoard.all ? 'Show fewer' : `Show all ${list.length} buses`}</button></div>` : '');
}
const busTimes = (p, b, k, i, j) => { const q = Buses.rel(p, k); return `<div class="leg" style="--c:${p.r.c}">` + p.s.map((s, n) => { const e = n === i || n === j; return `<time class="${e ? 'e' : ''}">${bm(b + q[n])}</time><i class="${n ? n === p.s.length - 1 ? 'z' : '' : 'a'}"></i><span class="${e ? 'e' : n < i || (j != null && n > j) ? 'off' : ''}">${esc(BUS.stops[s].n)}</span>`; }).slice(j == null ? 0 : i, j == null ? undefined : j + 1).join('') + '</div>'; };
function busRun(l) { sheet(`${l.p.r.b} → ${l.p.head}`, `<p class="msg">${bm(l.dep)} from <b>${esc(BUS.stops[l.stop].n)}</b>.${l.live ? ` ${busMark(l)}` : ''} Fare: ${busFare(l.p.r)}.</p><div class="more"><button data-br="${l.p.r.i}" data-dir="${l.p.dir}">Whole ${esc(l.p.r.b)} line</button><button data-bs="${l.stop}">All buses at this stop</button></div>${busTimes(l.p, l.b, l.k, l.j)}`); $('sb').querySelector('.e')?.scrollIntoView({ block: 'center' }); }
function busLine(r, dir) {
  const L = BUS.line(r), p = L.find(x => x.dir === dir) || L[0], R = BUS.routes[r], c = clock(), runs = BUS.runs(p, c.day, HOL()).filter(x => x[0] >= 0 && x[0] < 1440).length;
  sheet(`${R.b} bus`, `<p class="msg"><b>${esc(R.n)}</b>. Fare: ${busFare(R)}.</p><div class="more">${L.map(x => `<button data-br="${r}" data-dir="${x.dir}"${x === p ? ' aria-current="true"' : ''}>To ${esc(x.head)}</button>`).join('')}</div>${runs ? '' : '<p class="msg">This direction has no buses today on its main route.</p>'}<p class="tip">Tap a stop for its next buses.</p>${p.s.map(s => `<button class="res st_" data-bs="${s}"><b>${esc(BUS.stops[s].n)}</b></button>`).join('')}`);
}
function busStop(s, again) {
  busStop.on = s; const down = again ? $('sb').scrollTop : 0; layBus(); askBus([s]); const c = clock(), l = BUS.board(s, c.day, nowMin(c), 180, HOL()), g = new Map(); for (const x of l) { const k = x.p.r.i + '|' + x.p.head; g.set(k, [...(g.get(k) || []), x]); }
  sheet(BUS.stops[s].n, `<p class="msg" data-busat>Next buses at this stop, ${tm(c.s)}.${busFresh(s) ? '' : ' Printed times.'}</p>` + ([...g.values()].map(x => `<button class="tr" data-br="${x[0].p.r.i}" data-dir="${x[0].p.dir}"><span class="t">${x[0].dep - nowMin(c)}<small>min</small></span><span class="m">${bb(x[0].p.r)}<b>${esc(x[0].p.head)}</b>${busMark(x[0])}</span><span class="r">${bm(x[0].dep)}</span><span class="d">${x.length > 1 ? 'Then ' + x.slice(1, 5).map(d => bm(d.dep)).join(', ') : 'No other in the next 3 hours'}</span></button>`).join('') || '<p class="msg">No buses here in the next 3 hours.</p>'));
  $('sb').scrollTop = down;
}
// Citi Bike: how many bikes and free docks each station has now
let dock = null; const bikeState = b => dock?.m.get(b.id);
async function docks() {
  if (!canLive || docks.on || (dock && Date.now() - dock.t < 6e4) || Date.now() - (docks.last || 0) < 2e4) return; docks.on = true; docks.last = Date.now();
  try { const r = await fetch(APP ? 'live/bikes' : 'https://gbfs.lyft.com/gbfs/2.3/bkn/en/station_status.json', { cache: 'no-store' }); if (!r.ok) throw 0; const j = await r.json(); dock = { t: Date.now(), m: new Map(j.data.stations.map(s => [s.station_id.slice(0, 8) + s.station_id.slice(-4), { bikes: Math.max(0, s.num_bikes_available - (s.num_ebikes_available || 0)), e: s.num_ebikes_available || 0, free: s.num_docks_available, on: !!s.is_renting && !!s.is_installed }])) }; if (!$('v-stations').hidden && S.seg === 'bike') bikeBoard(); if (!$('v-trains').hidden && !$('sheet').open && !early) trains(); } catch {} finally { docks.on = false; }
}
const bikesNear = (at, m, n) => BIKES.map(b => ({ b, m: metres(at, b) })).filter(x => x.m <= m).sort((a, b) => a.m - b.m).slice(0, n), freshDocks = () => dock && Date.now() - dock.t < 3e5;
const some_ = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;
function bikeBoard() {
  if (!BIKES) { loadBus(); $('live2').innerHTML = ''; $('board').innerHTML = '<p class="load">Loading the bike stations…</p>'; return; } docks();
  const l = bikesNear(here_(), 1000, 12), live_ = freshDocks(), at = here_();
  $('live2').innerHTML = `<p class="lv ${live_ ? 'on' : 'off'}"><i></i>${live_ ? `Bikes and docks at ${tm(clock().s - (Date.now() - dock.t) / 1000 + 86400)}.` : canLive ? 'Getting the number of bikes…' : 'The number of bikes shows in the Android app, not on this page.'}</p>`;
  $('board').innerHTML = `<h2>Citi Bike near ${esc(hereName())}</h2>` + (l.length ? '<div class="card">' + l.map(({ b, m }) => { const s = live_ && bikeState(b); return `<a class="tr bk" href="https://www.google.com/maps/dir/?api=1&amp;origin=${at.y.toFixed(5)},${at.x.toFixed(5)}&amp;destination=${b.y},${b.x}&amp;travelmode=walking" target="_blank" rel="noopener"><span class="t">${Buses.foot(m)}<small>min</small></span><span class="m"><b>${esc(b.n)}</b></span><span class="d">${s ? s.on ? `${some_(s.bikes, 'bike')}, ${some_(s.e, 'e-bike')}, ${some_(s.free, 'free dock')}` : 'Closed right now' : `${b.cap} docks`}</span></a>`; }).join('') + '</div><p class="fine">Minutes are on foot. Tap a station for the way there in Google Maps. Without a membership: $4.99 to unlock, and e-bikes cost $0.41 a minute in New York or $0.35 in New Jersey. Rent in the Citi Bike app.</p>' : '<p class="msg">No Citi Bike station within a 15 minute walk. In New Jersey, Citi Bike is in Jersey City and Hoboken.</p>');
}
// The same trip without a train: one bus all the way, or a bike
const endAt = end => S[end + 'At'] || middle(S[end]);
function alt(w, j) {
  const el = $('alt'); if (!el || early) return; if (!BUS) { loadBus(); return; } layBus(); const a = endAt('from'), b = endAt('to'), m = metres(a, b), t = Math.ceil(w.s / 60), last = j ? (j.arr + tail()) / 60 + 30 : Infinity;
  const L = m < 250 ? [] : BUS.direct(a, b, w.day, t, HOL()).filter(o => o.end <= last).map(o => ({ ...o, start: o.b, kind: 'bus', a, b })), nj = p => p.x < -74.022 && p.y > 40.65, isle = p => p.y > 40.683 && p.y < 40.6945 && p.x < -74.01 && p.x > -74.027;
  if (!stepOn && m > 500 && m < 6500 && nj(a) === nj(b) && isle(a) === isle(b)) { docks(); const f = freshDocks(), p = bikesNear(a, 500, 6), q = bikesNear(b, 500, 6), p1 = p.find(x => !f || (bikeState(x.b)?.on && bikeState(x.b).bikes + bikeState(x.b).e > 0)), q1 = q.find(x => !f || bikeState(x.b)?.free > 0); if (p1 && q1 && p1.b !== q1.b) { const d = metres(p1.b, q1.b) * 1.35, ride = Math.max(2, Math.round(d / 220)); L.push({ kind: 'bike', a, b, p: p1, q: q1, d, ride, w0: Buses.foot(p1.m), w1: Buses.foot(q1.m), dep: t + Buses.foot(p1.m), end: t + Buses.foot(p1.m) + ride + Buses.foot(q1.m) }); } }
  const both = m < 900 ? [] : mixes(w, a, b, j, L); alt.list = [...L, ...both];
  if (w.day === clock().day) askBus([...L.filter(o => o.kind === 'bus'), ...both.flatMap(o => [o.first.bus, o.last.bus].filter(Boolean))].filter(o => o.dep - nowMin(clock()) < 75).map(o => o.p.s[o.i]));
  el.innerHTML = mixRows(both, L.length) + (L.length ? '<h2>Without a train</h2><div class="card">' + L.map((o, i) => o.kind === 'bus' ? `<button class="tr way" data-alt="${i}"><span class="t">${tms(o.dep * 60 + 86400)}</span><span class="m">${bb(o.p.r)}<b>Bus, no change</b>${busMark(o)}</span><span class="r">${bm(o.end)}<small>${o.end - o.dep + o.w0} min</small></span><span class="d">From ${esc(BUS.stops[o.p.s[o.i]].n)}, ${o.w0 + o.w1} min walk in all</span></button>` : `<button class="tr way" data-alt="${i}"><span class="t">${o.ride}<small>min</small></span><span class="m"><span class="b p" style="background:#0A5CA8;color:#fff">Citi Bike</span></span><span class="r">${bm(o.end)}<small>${o.end - o.dep + o.w0} min</small></span><span class="d">From ${esc(o.p.b.n)}, about ${(o.d / 1609).toFixed(1)} mi</span></button>`).join('') + '</div>' : '');
}
// A bus and a train in one trip, from mix.js. Shown only when it is clearly quicker, or saves a long walk
function mixes(w, a, b, j, L) {
  MIX ||= new Mix(base, BUS); const end = (at, id) => ({ y: at.y, x: at.x, ...(S[id + 'At'] ? {} : { stops: T.places[S[id]].stops }) }), rival = j ? { end: j.arr + tail(), walk: walking(j) + lead() + tail() } : null;
  const only = T.systems(S.from, S.to) || Timetable.LAND, one = Math.min(...L.filter(o => o.kind === 'bus').map(o => o.end * 60));
  return MIX.find(T, w.day, end(a, 'from'), end(b, 'to'), w.s, HOL(), only, rival).filter(o => o.end < one - 300).map(o => ({ ...o, a, b }));
}
const mixBadges = o => [o.first.bus && bb(o.first.bus.p.r), ...o.j.legs.filter(l => l.trip).map(l => badge(l.r)), o.last.bus && bb(o.last.bus.p.r)].filter(Boolean).join('');
const mixRows = (l, from) => l.length ? '<h2>Bus and train together</h2><div class="card">' + l.map((o, i) => `<button class="tr way" data-alt="${from + i}"><span class="t">${tms(o.start)}</span><span class="m">${mixBadges(o)}</span><span class="r">${tm(o.end)}<small>${dur(o.end - o.start)}</small></span><span class="d">${Math.round(o.walk / 60)} min walk in all</span></button>`).join('') + '</div>' : '';
// One free change is included with each paid ride on the subway and city buses, within two hours
function mixBill(o) {
  const f = T.fare(o.j, when().day), bus = [o.first.bus, o.last.bus].filter(Boolean).map(b => b.p.r), city = bus.filter(r => !r.nj && !/^Q70/.test(r.b)), fast = city.some(r => /^(BM|QM|SIM|BXM|X)\d/i.test(r.b)), taps = city.length + !!f.subway, mta = 3 * Math.ceil(taps / 2) + (fast ? 4.25 : 0);
  const b = [[f.path, 'PATH'], [mta, f.subway ? city.length ? 'subway and bus' : 'subway' : 'bus'], [f.lirr, 'LIRR'], [f.mnr, 'Metro-North']].filter(x => x[0]), extra = [...f.more, ...(bus.some(r => r.nj) ? ['NJ Transit bus'] : [])].map(x => `your ${x} ticket (price not in this app)`), sum = b.reduce((n, x) => n + x[0], 0);
  return [...b.map(([v, n]) => `${n} ${money(v)}`), ...extra].join(' + ') + (b.length > 1 ? `. ${money(sum)}${extra.length ? ' before that ticket' : ' in all'}` : '');
}
function mixSteps(o, name = endName('to')) {
  const out = [], add = (t, d) => out.push({ n: out.length + 1, t, d }), h = o.first, z = o.last, from = T.stops[o.j.legs[0].from], to = T.stops[o.j.legs.at(-1).to], sys = s => SYS[s.s] ? ` (${SYS[s.s]})` : '';
  const ride = b => { const y = BUS.stops[b.p.s[b.j]], n = b.j - b.i; add(`Take the ${bb(b.p.r)} to ${esc(b.p.head)}`, `Get on at ${bm(b.dep)}. ${busMark(b)} Get off at <b>${esc(y.n)}</b> at ${bm(b.arr)}, ${n === 1 ? 'the next stop' : `${n} stops later`}.<details><summary>All stops</summary>${busTimes(b.p, b.b, b.k, b.i, b.j)}</details>`); };
  if (h.bus) { const x = BUS.stops[h.bus.p.s[h.bus.i]], y = BUS.stops[h.bus.p.s[h.bus.j]]; add(`Walk to the bus stop at ${esc(x.n)}`, `About ${h.w} min from ${esc(endName('from'))}.<br>${guide(o.a, x)}`); ride(h.bus); add(`Walk to ${esc(from.n)}${sys(from)}`, `About ${h.w1} min.<br>${guide(y, from)}`); }
  else if (h.w) add(`Walk to ${esc(from.n)}${sys(from)}`, `About ${h.w} min.<br>${guide(o.a, from)}`);
  out.push(...steps(o.j, true, out.length));
  if (z.bus) { const x = BUS.stops[z.bus.p.s[z.bus.i]], y = BUS.stops[z.bus.p.s[z.bus.j]]; add(`Walk to the bus stop at ${esc(x.n)}`, `About ${z.w0} min.<br>${guide(to, x)}`); ride(z.bus); add(`Walk to ${esc(name)}`, `About ${z.w} min.<br>${guide(y, o.b)}`); }
  else if (z.w) add(`Walk to ${esc(name)}`, `About ${z.w} min.<br>${guide(to, o.b)}`);
  return out.map(s => `<div class="step"><i>${s.n}</i><div><h3>${s.t}</h3><p>${s.d}</p>${s.leg ? `<details><summary>All stops</summary>${legHTML(s.leg)}</details>` : ''}</div></div>`).join('') + `<div class="step"><i class="end">✓</i><div><h3>Arrive ${tm(o.end)}</h3><p>${esc(name)}</p></div></div>`;
}
const mixSheet = o => `<p class="msg"><b>${tm(o.start)} to ${tm(o.end)}</b>, ${dur(o.end - o.start)}. Fare: ${mixBill(o)}.</p><p class="msg">${[o.first.bus, o.last.bus].some(b => b?.live) ? 'Only bus times marked Live are live.' : 'Bus times are printed times, and buses can run late in traffic.'} Leave a little early.</p>` + busNote(when().day) + '<button class="act map" data-omap="1">Show this route on the map</button>' + mixSteps(o);
const endName = end => S[end + 'At']?.me ? 'where you are' : S[end + 'As'] || plain(S[end]);
function otherSheet(o) {
  otherSheet.o = o; const st = (n, t, d) => `<div class="step"><i>${n}</i><div><h3>${t}</h3><p>${d}</p></div></div>`, gm = (a, b, how) => guide(a, b).replace('walking', how); let h;
  if (o.kind === 'mix') h = mixSheet(o);
  else if (o.kind === 'bus') { const p = o.p, x = BUS.stops[p.s[o.i]], y = BUS.stops[p.s[o.j]], n = o.j - o.i; h = `<p class="msg"><b>${bm(o.dep - o.w0)} to ${bm(o.end)}</b>, ${o.end - o.dep + o.w0} min. Fare: ${busFare(p.r)}. ${o.live ? 'The time at your stop is live. The arrival is worked out from it.' : 'These are printed times, and buses can run late in traffic.'}</p>` + busNote(when().day) + '<button class="act map" data-omap="1">Show this route on the map</button>' + st(1, `Walk to the bus stop at ${esc(x.n)}`, `About ${o.w0} min from ${esc(endName('from'))}.<br>${guide(o.a, x)}`) + st(2, `Take the ${bb(p.r)} to ${esc(p.head)}`, `Get on at ${bm(o.dep)}. ${busMark(o)} Get off at <b>${esc(y.n)}</b> at ${bm(o.arr)}, ${n === 1 ? 'the next stop' : `${n} stops later`}.`) + `<details><summary>All stops</summary>${busTimes(p, o.start, o.k, o.i, o.j)}</details>` + st(3, `Walk to ${esc(endName('to'))}`, `About ${o.w1} min.<br>${guide(y, o.b)}`); }
  else { const f = freshDocks(), s = f && bikeState(o.p.b), e = f && bikeState(o.q.b); h = `<p class="msg"><b>About ${o.end - o.dep + o.w0} min</b>, with ${o.ride} min of riding over about ${(o.d / 1609).toFixed(1)} miles. Without a membership: $4.99 to unlock, and e-bikes are charged by the minute.</p><button class="act map" data-omap="1">Show this route on the map</button>` + st(1, `Walk to ${esc(o.p.b.n)}`, `About ${o.w0} min.${s ? ` It has ${some_(s.bikes, 'bike')} and ${some_(s.e, 'e-bike')} now.` : ''}<br>${guide(o.a, o.p.b)}`) + st(2, `Ride to ${esc(o.q.b.n)}`, `About ${o.ride} min.${e ? ` It has ${some_(e.free, 'free dock')} now.` : ''}<br>${gm(o.p.b, o.q.b, 'bicycling')}`) + st(3, `Walk to ${esc(endName('to'))}`, `About ${o.w1} min.`); }
  sheet(`${S.fromAs || plain(S.from)} → ${S.toAs || plain(S.to)}`, h);
}
// A bus or bike trip on the map, drawn in true directions like the suburban trips
async function otherMap() {
  const o = other; if (!(await useMap('far'))) return; const m = $('map'), svg = m.querySelector('svg'); m.querySelector('#hl')?.remove();
  const busPart = b => ({ c: b.p.r.c, l: b.p.s.slice(b.i, b.j + 1).map(s => BUS.stops[s]) }), part = o.kind === 'mix' ? [o.first.bus && busPart(o.first.bus), ...o.j.legs.filter(l => l.trip).map(l => ({ c: T.routes[l.r].c, l: l.L.s.slice(l.i, l.j + 1).map(s => T.stops[s]) })), o.last.bus && busPart(o.last.bus)].filter(Boolean) : o.kind === 'bus' ? [busPart(o)] : [{ c: '#0A5CA8', l: [o.p.b, o.q.b] }];
  for (const x of part) x.l = x.l.map(spotOf); const pts = part.flatMap(x => x.l), A0 = spotOf(o.a), B0 = spotOf(o.b), all = [A0, ...pts, B0], X = all.map(p => p[0]), Y = all.map(p => p[1]), d = l => 'M' + l.map(p => p.join(' ')).join('L');
  $('rbar').hidden = false; $('rbar').innerHTML = `<div class="rh"><b>${esc(S.fromAs || plain(S.from))} → ${esc(S.toAs || plain(S.to))}</b><button data-r="steps">Steps</button><button data-r="clear">Clear</button></div><p>${o.kind === 'mix' ? `${mixBadges(o)} ${tm(o.start)} to ${tm(o.end)}, ${dur(o.end - o.start)}` : `${o.kind === 'bus' ? bb(o.p.r) : 'Citi Bike'} ${bm(o.dep - o.w0)} to ${bm(o.end)}, ${o.end - o.dep + o.w0} min`}</p>`;
  const x0 = Math.min(...X), x1 = Math.max(...X), y0 = Math.min(...Y), y1 = Math.max(...Y), w = Math.min(9000, Math.max(least(), Math.min((m.clientWidth - 90) / (x1 - x0 + 8), (m.clientHeight - 130) / (y1 - y0 + 8)) * VB[2])), u = VB[2] / w, cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, half = m.clientWidth * u / 2 - 6 * u, g = document.createElementNS('http://www.w3.org/2000/svg', 'g'); g.id = 'hl';
  const low = A0[1] > B0[1], tag = (p, t, up, end) => { const W1 = (t.length * 8 + 22) * u, H = 28 * u, x = Math.min(cx + half - W1, Math.max(cx - half, p[0] - W1 / 2)), y = p[1] + (up ? -44 : 16) * u; return `<rect x="${x}" y="${y}" width="${W1}" height="${H}" rx="${7 * u}" fill="#fff" stroke="${end ? '#0a7a3d' : '#111'}" stroke-width="${2 * u}"/><text x="${x + W1 / 2}" y="${y + 19 * u}" font-size="${14 * u}" font-weight="700" text-anchor="middle" fill="#111">${esc(t)}</text>`; };
  g.innerHTML = `<rect x="${VB[0]}" y="${VB[1]}" width="${VB[2]}" height="${VB[3]}" fill="#fff" opacity=".88"/>${part.map(x => `<path d="${d(x.l)}" fill="none" stroke="#111" stroke-width="${11 * u}" stroke-linejoin="round" stroke-linecap="round"/><path d="${d(x.l)}" fill="none" stroke="${x.c}" stroke-width="${7 * u}" stroke-linejoin="round" stroke-linecap="round"/>`).join('')}<path d="${d([A0, pts[0]])}${part.slice(1).map((x, i) => d([part[i].l.at(-1), x.l[0]])).join('')}${d([pts.at(-1), B0])}" fill="none" stroke="#111" stroke-width="${4 * u}" stroke-dasharray="${u} ${7 * u}" stroke-linecap="round"/>${part.flatMap(x => [x.l[0], x.l.at(-1)]).map(p => `<circle cx="${p[0]}" cy="${p[1]}" r="${6 * u}" fill="#fff" stroke="#111" stroke-width="${3 * u}"/>`).join('')}${[A0, B0].map(p => `<circle cx="${p[0]}" cy="${p[1]}" r="${8 * u}" fill="#D93A30" stroke="#fff" stroke-width="${3 * u}"/>`).join('')}<g pointer-events="none">${tag(A0, S.fromAs || plain(S.from), !low)}${tag(B0, S.toAs || plain(S.to), low, true)}</g>`;
  svg.append(g); size(w, cx, cy, 0, 0, true);
}
// A trip that starts or ends at "My location" follows the phone
async function freshMe() {
  const old = !$('v-stations').hidden && S.stnAt?.me ? S.stnAt : S.fromAt?.me ? S.fromAt : S.toAt?.me ? S.toAt : null; if (!old || Date.now() - old.t < 12e4 || freshMe.on) return; freshMe.on = true;
  try { const at = await findMe(); let hit = 0; if (S.stnAt?.me) { S.stnAt = at; S.stn = A.near(at, at.area)[0].id; if (!$('v-stations').hidden && !$('sheet').open) board(); } for (const end of ['from', 'to']) if (S[end + 'At']?.me) { S[end + 'At'] = at; S[end + 'Pin'] = ''; hit = 1; } if (hit) { remember(); if (!$('v-trains').hidden && !$('sheet').open) trains(); } } catch {} finally { freshMe.on = false; }
}
// Sharing: the plan as plain text. A location is only ever called "my location".
function words(j) {
  const L = j.legs.filter(l => l.trip), t0 = j.dep - lead(), t1 = j.arr + tail(), me = end => S[end + 'At']?.me ? 'my location' : S[end + 'As'] || T.places[S[end]].name, name = l => nameR(l.r), w = when(), far = w.day !== clock().day;
  return [`My trip from ${me('from')} to ${me('to')}${far ? ', ' + new Date(w.day + 'T12:00').toLocaleDateString(Lang.loc, { weekday: 'long', month: 'long', day: 'numeric' }) : ''}`, `Leaving ${tm(t0)}, arriving about ${tm(t1)}.`, ...L.map((l, i) => `${i + 1}. ${name(l)} from ${T.stops[l.from].n} at ${tm(l.dep)}, off at ${T.stops[l.to].n} at ${tm(l.arr)}.`), 'Sent from N-Indicator'].map(Lang.tr).join('\n');
}
async function share(j) {
  if (!j) return; const t = words(j); if (window.Phone) return Phone.share(t);
  if (navigator.share) try { return await navigator.share({ text: t }); } catch (e) { if (e.name === 'AbortError') return; }
  let ok = false; try { await navigator.clipboard.writeText(t); ok = true; } catch {}
  sheet('Share this trip', `<p class="msg">${ok ? 'Copied. Paste it into a message.' : 'Select the text and copy it into a message.'}</p><p class="words">${esc(t).replace(/\n/g, '<br>')}</p>`);
}
// Alerts. The phone rings them itself, so they work with the app closed and with no signal.
let bells = load('bells', []).filter(b => b.at > Date.now() - 6e4), walk0 = load('walk0', 10);
const at_ = (day, s) => Math.round(moment({ day, s }) * 1000), clockAt = b => tm((b.at - Date.now()) / 1000 + clock().s + 864e5 + 2);
const planOf = (t, s, dep) => t.live ? t.plan?.[s] ?? null : dep;
const say = b => b.kind === 'leave' ? [`Time to leave for ${b.a}`, `Your ${b.name} leaves ${b.a} at ${tm(b.dep)}.`] : b.kind === 'stop' ? [`Get off soon: ${b.b}`, `Due at ${tm(b.arr)}.${b.next ? ' ' + b.next : ' This is your last stop.'}`] : [`Last good train at ${tm(b.dep)}`, `${b.a} → ${b.b}. ${b.next}`];
const ring = b => { const [t, x] = say(b).map(Lang.tr); window.Phone?.alarm(b.id, String(b.at), t, x); }, storeBells = () => { keep('bells', bells); strip(); };
const mine = (kind, j) => bells.filter(b => b.kind === kind && b.trip === tripKey(trip()) && (kind === 'last' || b.jd === alerts.day + j.legs.filter(l => l.trip)[0].from + (planOf(j.legs.find(l => l.trip).trip, j.legs.find(l => l.trip).from, j.legs.find(l => l.trip).dep) ?? j.legs.find(l => l.trip).trip.id)));
function build(kind, j) {
  const day = alerts.day, L = j.legs.filter(l => l.trip), f = L[0], n = l => nameR(l.r), jd = day + f.from + (planOf(f.trip, f.from, f.dep) ?? f.trip.id), base_ = { kind, trip: tripKey(trip()), jd, day };
  const leg = l => ({ r: l.r, from: l.from, to: l.to, dep: l.dep, arr: l.arr, plan: planOf(l.trip, l.from, l.dep), live: l.trip.id || '', a: T.stops[l.from].n, b: T.stops[l.to].n, name: n(l) });
  if (kind === 'leave') { const o = 120 + (S.fromAt ? lead() : walk0 * 60 + (f.dep - j.dep)); return [{ ...base_, ...leg(f), off: o, at: at_(day, f.dep - o) }]; }
  if (kind === 'stop') return L.map((l, i) => { const o = Math.min(120, Math.round((l.arr - l.dep) / 2)), x = L[i + 1]; return { ...base_, ...leg(l), off: o, at: at_(day, l.arr - o), next: x ? `Then take the ${n(x)} to ${T.stops[x.L.s.at(-1)].n}.` : '' }; });
  const z = alerts.last; return [{ ...base_, at: at_(day, z.dep - 1800 - (S.fromAt ? lead() : walk0 * 60)), dep: z.dep, a: S.fromAs && !S.fromAt ? S.fromAs : plain(S.from), b: S.toAs || plain(S.to), next: z.why }];
}
// The last train before the night service gets thin. Most of these trains never stop, so "last" means last good one.
function lastGood(day, from, to, now) {
  const start = Math.max(now, 20 * 3600); if (now < 4 * 3600) return lastGood.night(day, from, to, now);
  return lastGood.scan(base.journeys(day, from, to, start, 60, 86400 + 4 * 3600), t => nextAfter(day, from, to, t));
}
lastGood.night = (day, from, to, now) => lastGood.scan(base.journeys(day, from, to, now, 30, 4 * 3600), t => nextAfter(day, from, to, t));
// The next trip after a moment, looking into the next day's timetable when this one has ended
const nextAfter = (day, from, to, t) => { const j = base.plan(day, from, to, t); if (j || t < 86400) return j; const n = base.plan(Timetable.shift(day, 1), from, to, t - 86400); return n && { dep: n.dep + 86400 }; };
lastGood.scan = (list, after) => {
  if (!list.length) return null; const gaps = list.slice(1, 7).map((x, i) => x.dep - list[i].dep).sort((a, b) => a - b), usualGap = gaps[gaps.length >> 1] || 0, limit = Math.max(1500, usualGap * 1.8), run = list.map(j => j.arr - j.dep), usual = Math.min(...run.slice(0, 6));
  for (let i = 0; i < list.length - 1; i++) { const gap = list[i + 1].dep - list[i].dep, slow = Math.min(...run.slice(i + 1, i + 4)) - usual; if (gap >= limit) return { dep: list[i].dep, why: `After it the next one is at ${tm(list[i + 1].dep)}.` }; if (slow >= 900) return { dep: list[i].dep, why: `After it the trip takes about ${Math.round(slow / 60)} min longer.` }; }
  // The list stops at 4 am. Look one train further before calling this the last one
  const z = list.at(-1); if (list.length >= 30 || 28 * 3600 - z.dep % 86400 - (z.dep < 43200 ? 86400 : 0) <= limit) return null; const n = after?.(z.dep + 60); return n && n.dep - z.dep < limit ? null : { dep: z.dep, why: n ? `After it the next one is at ${tm(n.dep)}.` : 'It is the last one tonight.' };
};
// The first train on the list the rider can still be reminded about
const inTime = j => { alerts.day = when().day; return [j, ...shown].find(x => build('leave', x)[0].at > Date.now() + 5000) || j; };
function alerts(j) {
  if (!j) return; const some = [...new Map([j, ...shown].map(x => [x.dep, x])).values()].sort((a, b) => a.dep - b.dep).slice(0, 12); alerts.some = some; const w = when(), c = clock(); alerts.j = j; alerts.day = w.day;
  const key = [w.day, S.from, S.to, Math.floor(c.s / 600)].join(); if (alerts.key !== key) { alerts.key = key; alerts.last = lastGood(w.day, S.from, S.to, w.day === c.day ? c.s : 72000); }
  const L = j.legs.filter(l => l.trip), late = x => x.every(b => b.at < Date.now() + 5000), item = (k, head, text, no) => { const on = mine(k, j).length; return `<button class="res al_" data-al="${k}" ${window.Phone ? `role="switch" aria-checked="${!!on}"` : 'data-plain'}${no && !on ? ' disabled' : ''}><span><b>${head}</b><small>${text}</small></span><i></i></button>`; };
  const a = build('leave', j)[0], s = build('stop', j), z = alerts.last && build('last', j)[0];
  sheet('Alerts for this trip', (window.Phone ? '' : IOS ? '<p class="msg">This app cannot ring on an iPhone while it is closed. Set an alarm in the Clock app for the times below.</p>' : '<p class="msg">Alerts ring in the Android app. A web page cannot ring once it is closed.</p>') + (alerts.off ? '<p class="msg">Notifications are off for N-Indicator, so alerts cannot ring. <button class="lnk" data-al="settings">Open settings</button></p>' : '') +
    (some.length > 1 ? `<label class="wk">Train<select id="atrain">${some.map((x, i) => `<option value="${i}"${x.dep === j.dep ? ' selected' : ''}>${tm(x.dep)}, arrives ${tm(x.arr)}</option>`).join('')}</select></label>` : '') +
    item('leave', 'Time to leave', late([a]) ? `For the ${tm(L[0].dep)} train. It is too late for this one, so pick a later train.` : window.Phone ? `Rings at ${clockAt(a)} for the ${tm(L[0].dep)} train from ${stop(L[0].from)}.` : `Set it for ${clockAt(a)}, for the ${tm(L[0].dep)} train from ${stop(L[0].from)}.`, !window.Phone || late([a])) +
    (S.fromAt ? '' : `<label class="wk">Minutes you need to reach ${stop(L[0].from)}<select id="walk0">${[0, 5, 10, 15, 20, 30].map(n => `<option${n === walk0 ? ' selected' : ''}>${n}</option>`).join('')}</select></label>`) +
    item('stop', L.length > 1 ? 'Before each stop where you get off' : 'Before your stop', `${s.map(b => `${clockAt(b)} for ${esc(b.b)}`).join(', ')}. It goes by train times, so if your train is held up after you lose signal it can ${window.Phone ? 'ring' : 'be'} early.`, !window.Phone || late(s)) +
    '<button class="res al_" data-pa="usual"><span><b>My usual trip</b><small>Pick the days and the time, and get a warning when your lines have a problem.</small></span></button>' + (z ? item('last', 'Last good train tonight', `The ${tm(z.dep)}. ${esc(z.next)} ${late([z]) ? 'It is too late for a warning.' : window.Phone ? `Rings at ${clockAt(z)}.` : `Set it for ${clockAt(z)}.`}`, !window.Phone || late([z])) : `<p class="msg">Last train: this trip has trains all night with no long gap, so there is no last train to miss.</p>`) +
    (window.Phone?.samsung?.() ? '<p class="fine"><span>Samsung phones can put an app to sleep when you rarely open it, and then alerts stay silent. To prevent that, open settings, tap Battery and choose Unrestricted.</span> <button class="lnk" data-al="settings">Open settings</button></p>' : ''));
  const tr = $('atrain'); if (tr) tr.onchange = () => alerts(some[tr.value]);
  const wk = $('walk0'); if (wk) wk.onchange = () => { walk0 = +wk.value; keep('walk0', walk0); for (const k of ['leave', 'last']) if (mine(k, j).length) { drop_(mine(k, j)); add(build(k, j)); } alerts(j); };
}
const drop_ = l => { for (const b of l) window.Phone?.cancel(b.id); bells = bells.filter(b => !l.includes(b)); storeBells(); };
const add = l => { let id = load('bell-id', 1); for (const b of l) if (b.at > Date.now()) { b.id = id++; bells.push(b); ring(b); } keep('bell-id', id % 100000 || 1); storeBells(); };
function tapAlert(k) {
  if (k === 'settings') return Phone.settings(); const j = alerts.j, on = mine(k, j);
  if (on.length) { drop_(on); return alerts(j); }
  if (!Phone.canNotify()) { alerts.want = k; return Phone.askNotify(); }
  alerts.off = false; add(build(k, j)); alerts(j);
}
// The Android app reports back here once the rider has answered its permission question
// The phone's Back button: close the open panel, if there is one
window.closePanel = () => { if ($('login').open) { lgShut(); return true; } if (!$('sheet').open) return false; $('sheet').close(); return true; };
window.fromPhone = (what, ok) => { if (what === 'signin') return T && fromBrowser(); if (what === 'voice') return noTongue(); if (what !== 'notify') return; const k = alerts.want; alerts.want = null; alerts.off = !ok; if (k === 'usual') return ok ? saveUsual() : usual(); if (ok && k) add(build(k, alerts.j)); if ($('sheet').open && alerts.j) alerts(alerts.j); };
// While the app is open, alerts move with the live times
function retime() {
  let hit = false;
  for (const b of bells) {
    if (b.kind === 'last' || b.day !== clock().day || b.at < Date.now()) continue; const P = s => T.stops[s].c; let dep, arr;
    const x = T.direct(b.day, P(b.from), P(b.to), b.dep - 1800, b.dep + 5400).map(d => d.legs[0]).find(l => l.r === b.r && l.from === b.from && l.to === b.to && (b.live && l.trip.id === b.live || b.plan != null && planOf(l.trip, l.from, l.dep) === b.plan));
    if (x) { dep = x.dep; arr = x.arr; if (x.trip.id) b.live = x.trip.id; }
    else if (b.live && b.kind === 'stop') { const net = T.net(b.day); T.lines.forEach((l, i) => { const k = l.r === b.r ? l.s.indexOf(b.to) : -1; if (k >= 0) for (const t of net[i]) if (t.id === b.live) arr = t.b + t.rel[k]; }); }
    const was = b.at; if (dep != null) b.dep = dep; if (arr != null) b.arr = arr; b.at = at_(b.day, (b.kind === 'leave' ? b.dep : b.arr) - b.off);
    if (Math.abs(b.at - was) >= 3e4) { ring(b); hit = true; } else b.at = was;
  }
  if (hit) storeBells();
}
function strip() {
  const n = bells.length; bells = bells.filter(b => b.at > Date.now() - 6e4); if (n !== bells.length) keep('bells', bells);
  $('bells').innerHTML = [...bells].sort((a, b) => a.at - b.at).map(b => `<p class="bell"><span><b>${clockAt(b)}</b> ${esc(b.kind === 'leave' ? `Leave for ${b.a}` : b.kind === 'stop' ? `Get off at ${b.b}` : `Last good train to ${b.b}`)}</span><button data-off="${b.id}" aria-label="Cancel this alert">Cancel</button></p>`).join('');
}
$('bells').onclick = e => { const id = e.target.dataset.off; if (id) drop_(bells.filter(b => b.id === +id)); };
// Finding the way: the arrow to the right entrance, "Will I make it?", "I'm lost", the trip while it happens, and the voice.
// The position and the compass are read only while one of these screens is open or a trip is running. Nothing leaves the phone.
let HOME = load('home', null), WORK = load('work', null), voice = load('voice', false), fix = null, face = null, SIGNS = null, ride = null;
const loadSigns = () => SIGNS || fetch('signs.json').then(r => r.json()).then(d => SIGNS = d).catch(() => {});
let STREETS = null; const loadStreets = () => loadStreets.on ||= fetch('streets.json').then(r => r.json()).then(d => { STREETS = Guide.open(d); }).catch(() => { loadStreets.on = null; });
const G = { on: '', said: new Set() }, now_ = day => { const c = clock(); return c.s + (Date.parse(c.day) - Date.parse(day)) / 1000; };
function watchMe(on) {
  if (!on) { if (watchMe.id != null) navigator.geolocation.clearWatch(watchMe.id); watchMe.id = null; return; }
  if (watchMe.id != null) return; if (!navigator.geolocation?.watchPosition) { watchMe.err = 1; return setTimeout(tick); }
  watchMe.err = 0; watchMe.id = navigator.geolocation.watchPosition(seen_, e => { watchMe.err = e.code; tick(); }, { enableHighAccuracy: true, maximumAge: 4000, timeout: 20000 });
}
const seen_ = p => { const c = p.coords; watchMe.err = 0; watchMe.asking = 0; fix = { y: c.latitude, x: c.longitude, acc: c.accuracy || 0, course: c.speed > .8 && c.heading >= 0 ? c.heading : null, t: Date.now() }; tick(); };
// Some phones stop reporting while the rider stands still, so ask again. Underground this simply gets no answer.
const again = () => { if (watchMe.id == null || watchMe.asking || (fix && Date.now() - fix.t < 25000)) return; watchMe.asking = 1; navigator.geolocation.getCurrentPosition(seen_, () => { watchMe.asking = 0; }, { enableHighAccuracy: true, maximumAge: 10000, timeout: 15000 }); };
const fresh = (s = 60) => fix && Date.now() - fix.t < s * 1000 ? fix : null;
const swing = () => screen.orientation?.angle ?? window.orientation ?? 0, turned = e => faces(Guide.heading(e, swing())), faces = h => { if (h == null) return; face = { h, t: Date.now() }; if (!faces.f) faces.f = requestAnimationFrame(() => { faces.f = 0; point(); }); };
// The Android app reads the phone's compass itself and passes on what it shows
window.phoneFaces = h => { if (G.on) faces(((h + swing() - Guide.TILT) % 360 + 360) % 360); };
const TURN = 'ondeviceorientationabsolute' in window ? 'deviceorientationabsolute' : 'deviceorientation';
// An iPhone asks before it shares its compass, and only right after a tap
function compass(on) {
  if (window.Phone?.compass) { Phone.compass(on); if (!on) face = null; return; }
  removeEventListener(TURN, turned); if (!on) { face = null; return; }
  const D = window.DeviceOrientationEvent; if (!D) return; if (D.requestPermission) D.requestPermission().catch(() => {}).then(() => { if (G.on) addEventListener(TURN, turned); }); else addEventListener(TURN, turned);
}
// Which way the rider faces: the compass, or the way they are walking
const facing = () => face && Date.now() - face.t < 5000 ? face.h : fresh(12)?.course ?? null;
let lamp = null; const awake = on => { if (window.Phone?.awake) return Phone.awake(on); if (on) navigator.wakeLock?.request('screen').then(l => { lamp?.release(); lamp = l; }).catch(() => {}); else { lamp?.release(); lamp = null; } };
const leaveGo = () => { G.on = ''; compass(false); awake(false); if (!ride) { watchMe(false); fix = null; } };
$('sheet').addEventListener('close', () => { rideNow.ask = null; if (G.on && !$('sheet').open) leaveGo(); });
// A web page may only start talking right after a tap
const prime = () => { if (voice && !window.Phone && window.speechSynthesis) speechSynthesis.speak(new SpeechSynthesisUtterance('')); };

// Voice. The Android app speaks through the phone's own voice; a web page uses the browser's.
const TONGUE = { en: 'en-US', es: 'es-US', hi: 'hi-IN', zh: 'zh-CN' };
function speak(t, must) {
  if (!voice && !must) return; const s = Guide.spoken(t.split('|').map(x => Lang.tr(x.trim())).join(' '), Lang.now), l = TONGUE[Lang.now]; speak.last = s;
  if (window.Phone?.say) return Phone.say(s, l); if (!window.speechSynthesis) return; speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(s), v = speechSynthesis.getVoices(); u.lang = l; const own = v.find(x => x.lang.replace('_', '-') === l) || v.find(x => x.lang.startsWith(Lang.now)); if (own) u.voice = own; if (v.length && !own) return noTongue(); speechSynthesis.speak(u);
}
// The phone has no voice for this language: say where to get one
const noTongue = () => { for (const b of document.querySelectorAll('.gb')) if (!b.nextElementSibling?.matches('.nov')) b.insertAdjacentHTML('afterend', '<p class="msg nov">This phone has no voice for this language yet. Add it in the phone settings, under Text-to-speech.</p>'); };
const once = (k, t) => { if (!G.said.has(k)) { G.said.add(k); speak(t); } };
const canSpeak = () => !!(window.Phone?.say || window.speechSynthesis);
const voiceBtn = () => canSpeak() ? `<button data-g="voice" aria-pressed="${voice}">${voice ? 'Voice is on' : 'Turn on voice'}</button>` : '';
function setVoice(on) { voice = on; keep('voice', on); if (!on) { window.Phone?.hush?.(); window.speechSynthesis?.cancel(); } for (const b of document.querySelectorAll('[data-g=voice]')) { b.setAttribute('aria-pressed', on); b.textContent = on ? 'Voice is on' : 'Turn on voice'; } if ($('voice')) $('voice').value = on ? '1' : ''; }

const KIND = { s: 'Stairs', e: 'Elevator', c: 'Escalator', r: 'Ramp', o: 'Entrance' };
const signOf = (id, d) => { const l = SIGNS?.[id]?.[d]; return l && l !== 'Last Stop' ? l : ''; };
// What to look for on the sign, and what to do inside
function inside(g) {
  const l = g.leg, sys = T.sys(l.r), end = stop(l.end), b = badge(l.r), a = signOf(l.from, l.d), z = signOf(l.from, 1 - l.d), li = (h, d) => `<li><b>${h}</b>${d ? `<span>${d}</span>` : ''}</li>`, out = [];
  if (sys === 'path') {
    const both = (EXITS?.[l.from] || []).some(e => e[4] === 0) && (EXITS[l.from] || []).some(e => e[4] === 1), to = l.d ? 'New Jersey' : 'New York';
    out.push(li(`Look for the PATH sign for ${to}`, both ? 'This station has separate entrances for each direction, and you cannot cross over inside. The arrow goes to the right one.' : ''), li('Tap your card or phone at the gate'), li(`Take the train marked ${end}`));
  } else if (sys === 'sub') {
    out.push(li(`Look for ${b} ${a ? `on the sign, with the word ${esc(a)}` : 'on the sign'}`, g.e?.d < 2 && g.e?.d != null ? 'This entrance serves only your direction.' : g.e?.d === 2 ? 'This entrance leads to both directions.' : 0 ? 'This entrance serves only your direction.' : a && z ? `If the sign says only ${esc(z)}, that side is for the other direction. Cross the street.` : ''), li('Tap your card or phone at the gate'), li(`Follow the signs to ${b}${a ? ` ${esc(a)}` : ''}`), li(`Take the train marked ${end}`));
  } else if (sys === 'fry') out.push(li('Go to the dock'), li(`Take the boat marked ${end}`));
  else out.push(li('Find your train on the departure board', l.track ? `Track ${esc(l.track)}.` : 'The board shows the track.'), li('Buy your ticket before you board'), li(`Take the train marked ${end}`));
  return `<ol class="in">${out.join('')}</ol>`;
}
const legOf = l => ({ r: l.r, d: dirIn(l), z: dirOut(l), from: l.from, to: l.to, end: l.L.s.at(-1), dep: l.dep, arr: l.arr, s: l.L.s.slice(l.i), at: l.L.s.slice(l.i).map((_, k) => l.trip.b + l.trip.rel[l.i + k]), live: l.trip.id || '', plan: planOf(l.trip, l.from, l.dep), track: l.trip.track?.[l.from] || '' });
const photo = e => `https://www.google.com/maps/@?api=1&amp;map_action=pano&amp;viewpoint=${e.y.toFixed(5)},${e.x.toFixed(5)}`;
// The guide to one train. Called right after a tap, so an iPhone lets it ask for the compass.
function guideTo(j, trainless) {
  const l = j.legs.find(x => x.trip); if (!l) return; compass(true); prime(); awake(true); watchMe(true); loadSigns(); if (!EXITS) loadExits().then(tick); loadStreets().then(tick);
  Object.assign(G, { on: 'guide', j, leg: legOf(l), e: null, pin: null, list: [], said: new Set(), best: Infinity, drawn: '', rot: null, side: '' });
  sheet(`To ${T.stops[l.from].n}${SYS[T.stops[l.from].s] ? ' ' + SYS[T.stops[l.from].s] : ''}`, `<div id="gv" class="gv" aria-live="polite"><b>Finding you…</b><span>Stand still for a moment, outside if you can.</span></div><div class="aim"><div class="dial" id="dial"><svg viewBox="-50 -50 100 100" aria-hidden="true"><path id="arrow" d="M0-34 22 26 0 14-22 26Z"/></svg></div><div><b id="gd">…</b><span id="gw"></span></div></div><div id="ge"></div><div id="gm"></div><div class="two gb">${voiceBtn()}<button data-g="ride">I am on the train</button></div><div id="gi"></div><div id="gr"></div>`); tick();
}
// Trains the rider could still catch at that station
const catchable = g => { const day = clock().day, t = clock().s, P = T.stops[g.leg.from].c; if (g.tk !== Math.floor(t / 15) + S.to) { g.tk = Math.floor(t / 15) + S.to; g.next = T.journeys(day, P, S.to, t, 10).map(j => j.legs.find(l => l.trip)).filter(l => l && T.stops[l.from].c === P); }
  // Stay with the platform the arrow leads to, unless nothing comes there for a long time
  const same = g.next.filter(l => l.from === g.leg.from && dirIn(l) === g.leg.d); return same[0] && same[0].dep - t < 1500 ? same : g.next; };
function guideNow() {
  const v = $('gv'); if (!v) return; const me = fresh(90), g = G, set = (k, h, t) => { const x = `${h}|${t}`; if (v.dataset.x === x) return; v.dataset.x = x; v.className = 'gv ' + k; v.firstElementChild.innerHTML = h; v.lastElementChild.innerHTML = t; };
  if (!me) { g.list = doors(g.leg.from, g.leg.d, T.stops[g.leg.from]); g.e = g.pin || g.list[0] || null; if (watchMe.err) set('off', 'I cannot see where you are', watchMe.err === 1 ? noPlace() : 'Go outside or near a window. Underground there is no signal for this.'); $('dial').hidden = true; $('gd').textContent = ''; $('gw').textContent = ''; return doorSay(); }
  $('dial').hidden = false; const list = g.list = doors(g.leg.from, g.leg.d, me), s0 = T.stops[g.leg.from];
  if (g.pin) g.e = { ...g.pin, m: metres(me, g.pin) }; else { const old = g.e && list.find(e => e.y === g.e.y && e.x === g.e.x); g.e = old && list[0].all > old.all - 12 ? old : list[0] || null; }
  const e = g.e || { y: s0.y, x: s0.x, m: metres(me, s0), mid: true }, near = e.m < Math.min(40, Math.max(18, me.acc * .7)), next = catchable(g), c = clock().s;
  g.at = e; g.near = near; g.back = Guide.bearing(me, e); $('gd').textContent = near ? 'You are here' : Guide.far(e.m);
  // The walk against the clock
  const r = Guide.verdict(c, next.map(l => l.dep), near ? 0 : e.m, Guide.inside(T.places[s0.c].stops.length, s0.s)), m = s => Math.max(0, Math.floor(s / 60)), n = nameR(g.leg.r);
  if (e.m > 5000) set('off', `You are ${Guide.far(e.m)} away`, 'That is too far to walk. Set From to your location, and the app will find a closer station.');
  else if (r.k === 'walk') set('good', 'You will make it', `The ${tm(r.dep)} leaves in ${m(r.left)} min. ${r.spare < 60 ? 'Walk now, with no stops.' : `Walk normally: you have ${m(r.spare)} min to spare.`}`);
  else if (r.k === 'hurry') set('warn', 'Hurry', `The ${tm(r.dep)} leaves in ${m(r.left)} min.${r.then ? ` If you miss it, the next one is at ${tm(r.then)}.` : ''}`);
  else if (r.k === 'next') set('next', `Take the ${tm(r.dep)}`, `You would miss the ${tm(r.miss)}. No need to rush: it leaves in ${m(r.left)} min.`);
  else set('off', 'No train to catch now', 'See the later trains on the first screen.');
  if (['walk', 'hurry', 'next'].includes(r.k) && e.m <= 5000) { if (g.verdict && g.verdict !== r.k + r.dep) speak(v.firstElementChild.textContent + '. | ' + v.lastElementChild.textContent); g.verdict = r.k + r.dep; const l = next.find(x => x.dep === r.dep); if (l) { const k = legOf(l); if (k.r !== g.leg.r || k.from !== g.leg.from || k.d !== g.leg.d) { const move = k.from !== g.leg.from || k.d !== g.leg.d; g.leg = k; g.in = ''; if (move) { g.e = g.pin = null; return guideNow(); } } g.leg = k; } }
  doorSay(); point(); chart(me, e); talk(me, e, near);
}
const noPlace = () => APP ? 'Location is off for N-Indicator. Allow it in the phone settings.' : IOS ? 'Location is off. In the iPhone settings, open Privacy & Security, Location Services, Safari Websites and choose While Using the App.' : location.hostname.includes('claude') || !top_ ? 'This page may not read your location. It works in the Android app and on the website.' : 'Location is off for this page. Allow it in the browser.';
// The entrance in words, the steps inside, and the other entrances
function doorSay() {
  const g = G, e = g.e, k = [e && e.y + ',' + e.x, g.list.length, g.leg.r, g.leg.end, g.leg.track, !!SIGNS, g.list.slice(0, 5).map(x => x.y).join(), REPS.t, tellBox.t].join('|'); if (g.in === k && $('gi').firstChild) return; g.in = k;
  $('ge').innerHTML = e ? `<p class="ent"><small>${KIND[e.k[0]]}</small><b>${esc(e.n)}</b></p><p class="lk"><a class="ext" href="${photo(e)}" target="_blank" rel="noopener">Street photo</a><a class="ext" href="https://www.google.com/maps/dir/?api=1&amp;destination=${e.y.toFixed(5)},${e.x.toFixed(5)}&amp;travelmode=walking" target="_blank" rel="noopener">Google Maps</a></p>` : `<p class="msg">${EXITS ? 'The app does not have the doors of this station, so the arrow goes to the middle of it. Follow the signs from there.' : 'Loading the entrances…'}</p>`;
  const c = T.stops[g.leg.from].c, shut = e && REPS.find(r => r.place === c && r.kind === 'closed' && r.spot === doorKey(e)); $('gr').innerHTML = said_([c]) + tellBox(c, e);
  if (shut) { $('ge').insertAdjacentHTML('afterbegin', `<div class="lifts bad"><p><b>Riders say this entrance is closed.</b></p>${openDoor() ? '<button data-g="other">Go to another entrance</button>' : ''}</div>`); once('shut' + shut.spot, 'Riders say this entrance is closed.'); }
  const names = new Set(e ? [e.n] : []), more = g.list.filter(x => !(e && x.y === e.y && x.x === e.x) && !names.has(x.n) && names.add(x.n)).slice(0, 6);
  $('gi').innerHTML = `<h3 class="grp">At the station</h3>${inside(g)}` + (more.length ? `<details><summary>Other entrances</summary>${more.map(x => `<button class="near" data-door="${x.y},${x.x}"><b>${esc(x.n)}</b><span>${KIND[x.k[0]]}</span></button>`).join('')}</details>` : ''); g.more = [...more, e].filter(Boolean);
}
// Turn the arrow. Without a compass it is drawn for a map with north up, and says so.
function point() {
  if (!['guide', 'lost', 'wc', 'aim'].includes(G.on) || !$('arrow') || G.back == null) return; const h = facing(), to = h == null ? G.back : Guide.turn(h, G.back); G.rot = G.rot == null ? to : G.rot + Guide.turn(G.rot, to);
  $('arrow').style.transform = `rotate(${G.rot.toFixed(1)}deg)`; $('dial').classList.toggle('flat', h == null); $('dial').classList.toggle('here', !!G.near); const t = G.near ? 'Look for the sign and go in.' : h == null ? `Go ${Guide.compass(G.back)}. Up on this arrow is north.` : `It is ${Guide.side(Guide.turn(h, G.back))}.`; if ($('gw').dataset.x !== t) { $('gw').dataset.x = t; $('gw').textContent = t; }
  const c = $('cone'); if (c) { c.style.display = h == null ? 'none' : ''; if (h != null) c.setAttribute('transform', `${c.dataset.at} rotate(${h.toFixed(0)})`); }
}
// The streets around. They are kept in the app, so this works with no signal
function chart(me, e) {
  if (!STREETS) return; const far = metres(me, e), k = [Math.round(me.y * 9000), Math.round(me.x * 7000), e.y, e.x, G.list.length].join(); if (G.drawn === k) return; G.drawn = k; if (far > 2500) { $('gm').innerHTML = ''; return; }
  const W = Math.max(280, $('sb').clientWidth - 32), H = 230, r = Math.max(110, far * .62), mid = { y: (me.y + e.y) / 2, x: (me.x + e.x) / 2 }, sc = (H / 2 - 26) / r, px = p => [W / 2 + (p.x - mid.x) * 84370 * sc, H / 2 - (p.y - mid.y) * 110950 * sc], wide = W / 2 / sc + 60;
  const st = Guide.streets(STREETS, mid, wide).map(s => ({ n: s.n, p: s.p.map(q => px({ y: q[0], x: q[1] })) })), f = n => n.toFixed(1), tags = [], done = new Set();
  const lines = st.map(s => `<path d="M${s.p.map(q => q.map(f).join(' ')).join('L')}"/>`).join('');
  // A name is written once, along its street, where there is room for it
  for (const s of st) { if (done.has(s.n)) continue; const n = s.n.replace(/\bStreet\b/, 'St').replace(/\bAvenue\b/, 'Ave').replace(/\bBoulevard\b/, 'Blvd').replace(/\bPlace\b/, 'Pl').replace(/\bWest\b(?= )/, 'W').replace(/\bEast\b(?= )/, 'E').replace(/\bRoad\b/, 'Rd'), w = n.length * 6.2; let best = null;
    for (let i = 1; i < s.p.length; i++) { let [a, b] = [s.p[i - 1], s.p[i]]; if (a[0] > b[0]) [a, b] = [b, a]; const L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L < w * .7) continue; for (let q = .1; q < .95; q += .1) { const x = a[0] + (b[0] - a[0]) * q, y = a[1] + (b[1] - a[1]) * q, an = Math.atan2(b[1] - a[1], b[0] - a[0]), hx = Math.abs(Math.cos(an)) * w / 2 + 7, hy = Math.abs(Math.sin(an)) * w / 2 + 7; if (x - hx < 2 || x + hx > W - 2 || y - hy < 2 || y + hy > H - 2) continue; const pts = [-.5, -.25, 0, .25, .5].map(z => [x + Math.cos(an) * w * z, y + Math.sin(an) * w * z]); if (tags.some(t => t.pts.some(p => pts.some(z => Math.hypot(p[0] - z[0], p[1] - z[1]) < 17))) || [me, e].some(o => { const c = px(o); return pts.some(z => Math.hypot(c[0] - z[0], c[1] - z[1]) < 24); })) continue; const score = Math.hypot(x - W / 2, y - H / 2); if (!best || score < best.score) best = { score, x, y, an, pts, n }; } }
    if (best) { done.add(s.n); tags.push(best); } if (tags.length > 13) break; }
  const [mx, my] = px(me), [ex, ey] = px(e), R = Math.min(60, me.acc * sc);
  $('gm').innerHTML = `<svg class="chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="${G.on === 'wc' ? 'Map of the streets between you and the toilet' : G.on === 'aim' ? 'Map of the streets between you and the shop' : 'Map of the streets between you and the entrance'}"><g class="ln">${lines}</g><g class="nm">${tags.map(t => `<text x="${f(t.x)}" y="${f(t.y)}" transform="rotate(${f(t.an * 180 / Math.PI)} ${f(t.x)} ${f(t.y)})">${esc(t.n)}</text>`).join('')}</g><path class="wy" d="M${f(mx)} ${f(my)}L${f(ex)} ${f(ey)}"/>${G.list.filter(x => x.y !== e.y || x.x !== e.x).map(x => { const [a, b] = px(x); return `<circle class="od" cx="${f(a)}" cy="${f(b)}" r="4.500"/>`; }).join('')}<circle class="ac" cx="${f(mx)}" cy="${f(my)}" r="${f(R)}"/><path id="cone" class="cn" data-at="translate(${f(mx)} ${f(my)})" d="M0 0-15-34A37 37 0 0 1 15-34Z"/><circle class="me_" cx="${f(mx)}" cy="${f(my)}" r="8"/><circle class="to_" cx="${f(ex)}" cy="${f(ey)}" r="10"/><path class="n_" d="M${W - 18} 30V12m-5 6 5-6 5 6"/></svg><p class="key"><i class="k1"></i>You<i class="k2"></i>${G.on === 'aim' ? 'The shop' : G.on === 'wc' ? 'The toilet' : 'Your entrance'}${G.on === 'aim' ? '' : `<i class="k3"></i>${G.on === 'wc' ? 'Other toilets' : 'Other entrances'}`}</p>`; point();
}
// Spoken directions: at the start, as the distance drops, and when the rider walks the wrong way
function talk(me, e, near) {
  const g = G, h = facing(), where = h == null ? `Go ${Guide.compass(g.back)}.` : `It is ${Guide.side(Guide.turn(h, g.back))}.`, at = g.e ? `The entrance is at ${g.e.n}.` : '';
  if (near) { if (!g.said.has('here')) { g.said.add('here'); const sys = T.sys(g.leg.r), a = signOf(g.leg.from, g.leg.d); speak(`You are at the entrance. | ${sys === 'path' ? `Look for the PATH sign for ${g.leg.d ? 'New Jersey' : 'New York'}.` : sys === 'sub' && a ? `Look for the sign ${a}.` : 'Look for the sign and go in.'} | Take the train marked ${T.stops[g.leg.end].n}.`); } g.best = e.m; return; }
  const band = e.m < 45 ? 1 : e.m < 95 ? 2 : e.m < 190 ? 3 : e.m < 400 ? 4 : 5, k = 'b' + band + (g.e ? g.e.y : '');
  if (!g.said.has(k)) { for (let b = band; b < 6; b++) g.said.add('b' + b + (g.e ? g.e.y : '')); g.best = e.m; return speak(`${Guide.far(e.m)}. | ${where} | ${at}`); }
  if (e.m < g.best) g.best = e.m; else if (e.m > g.best + Math.max(60, me.acc)) { g.best = e.m; speak(`You are going away from the entrance. | ${where}`); }
}

// I'm lost: where am I, the closest way into a station, and the way home
const crossing = (y, x) => STREETS ? Guide.corner(STREETS, { y, x }) : [];
function lost() { compass(true); prime(); awake(true); watchMe(true); loadSigns(); Object.assign(G, { on: 'lost', said: new Set(), key: '', rot: null, back: null, list: [], e: null, drawn: '', near: false }); sheet("I'm lost", '<div id="lo"><p class="load">Finding you…</p></div>'); Promise.all([addresses(), loadStreets(), EXITS || loadExits()]).then(tick); tick(); }
const danger = '<p class="fine"><span>In danger? Call</span> <a class="ext" href="tel:911">911</a>.</p>';
const under = '<button class="act wide" data-g="under">I am inside a station</button>';
function lostNow() {
  const el = $('lo'), me = fresh(120); if (!el) return;
  if (!me || !A || !(STREETS || !loadStreets.on)) { if (watchMe.err && G.key !== 'e' + watchMe.err) { G.key = 'e' + watchMe.err; el.innerHTML = `<p class="msg"><b>I cannot see where you are.</b> ${watchMe.err === 1 ? noPlace() : 'Go outside or near a window. Underground there is no signal for this.'}</p><p>Inside a station? Read the name on the wall and pick it here.</p>${under}${danger}`; } return; }
  const w = A.where(me.y, me.x); if (w.station > 30000) { if (G.key !== 'far') { G.key = 'far'; el.innerHTML = `<p class="msg">You are about ${Math.round(w.station / 1609)} miles from the nearest station here.</p>${danger}`; } return; }
  const near = A.near(me, w.area, 4).slice(0, 4), first = near[0], d0 = doors(first.stop, null, me)[0], t = d0 || { ...T.stops[first.stop], m: first.m }; G.back = Guide.bearing(me, t); G.near = t.m < 25; G.e = d0 || null; G.list = doors(first.stop, null, me);
  const k = [Math.round(me.y * 4000), Math.round(me.x * 3000), Math.floor(clock().s / 60), HOME && JSON.stringify(HOME), first.id].join(); if (G.key !== k) { G.key = k;
    const c = crossing(me.y, me.x), place = c.length > 1 ? `${c[0]} and ${c[1]}` : c[0] || w.street || w.area; lostNow.place = place + (place === w.area ? '' : ', ' + w.area); lostNow.at = { me: true, t: Date.now(), label: 'My location', street: w.street, area: w.area, y: +me.y.toFixed(5), x: +me.x.toFixed(5) }; lostNow.near = near;
    el.innerHTML = `<div class="gv good"><b>You are near ${esc(place)}</b><span>${esc(w.area)}${me.acc > 60 ? `. This may be off by ${Guide.far(me.acc)}.` : ''}</span></div>${way_()}<h3 class="grp">The nearest station</h3><div class="aim"><div class="dial" id="dial"><svg viewBox="-50 -50 100 100" aria-hidden="true"><path id="arrow" d="M0-34 22 26 0 14-22 26Z"/></svg></div><div><b id="gd"></b><span id="gw"></span></div></div><p class="ent"><small>${sname(first)} ${badges(T.places[first.id].routes)}</small><b>${d0 ? esc(d0.n) : 'The middle of the station'}</b></p><div id="gm"></div><div class="two gb"><button data-g="tell">Tell someone where I am</button>${voiceBtn()}</div><h3 class="grp">Other stations near you</h3>${near.slice(1).map(o => `<button class="near" data-lp="${o.id}"><b>${sname(o)}</b><span>${min(o.walk)} walk</span><small>${badges(T.places[o.id].routes)}</small></button>`).join('')}${under}<button class="act wide" data-wc="me">Nearest toilets</button>${danger}`; G.drawn = ''; G.rot = null;
    once('lost', `You are near ${place}.`); once('st' + first.id, `The nearest station is ${T.stops[first.stop].n}, ${min(first.walk)} walk.`); }
  $('gd').textContent = G.near ? 'You are here' : Guide.far(t.m); point(); chart(me, t);
}
// The way home from where the rider is
function way_(from) {
  if (!HOME) return '<button class="act map" data-g="home">Set my home, for the way back</button>'; const c = clock(), at = lostNow.at, [id, as, ha] = HOME, name = ha ? ha.label : as || plain(id);
  if (!from && metres(at, ha || middle(id)) < 500) return `<p class="msg"><b>You are close to home.</b> ${esc(name)}: ${Guide.far(metres(at, ha || middle(id)))}. ${guide(at, ha || middle(id))}</p>`;
  const b = ha ? A.near(ha, ha.area, 4) : [{ id, stop: T.places[id].stops[0], walk: 0, m: 0 }], a = from ? [{ id: from, stop: T.places[from].stops[0], walk: 0, m: 0 }] : A.near(at, at.area, 4); { const k = [Math.floor(c.s / 60), from || [at.y.toFixed(3), at.x.toFixed(3)], name].join(); if (way_.k !== k) { way_.k = k; way_.p = A.best(c.day, a, b, c.s)[0]; } } way_.from = from; const p = way_.p; if (!p) return `<p class="msg">No way home found right now: ${esc(name)}.</p>`;
  const j = T.plan(c.day, p.from.id, p.to.id, c.s + p.from.walk), l = j?.legs.find(x => x.trip); return `<button class="act map tall" data-g="gohome"><b>Take me home</b><small>${esc(name)}: about ${min(p.time)}${l ? `. ${nameR(l.r)} from ${stop(l.from)} at ${tm(l.dep)}` : ''}</small></button>`;
}
function goHome() {
  const [id, as, ha] = HOME; if (way_.from) put('from', way_.from); else put('from', way_.p.from.id, '', { ...lostNow.at, t: Date.now() }); put('to', ha ? way_.p.to.id : id, ha ? '' : as, ha); S.now = true; count = 8; early = false; remember(); if (location.hash !== '#trains') location.hash = 'trains'; trains(); if (trains.opts?.[0]) guideTo(trains.opts[0]); else $('sheet').close();
}
// Inside a station with no signal: the name on the wall is enough
function lostAt(id) { const c = clock(), l = T.board(c.day, id, c.s, 3600), seen = new Map(); for (const d of l) { const k = d.r + d.to; if (!seen.has(k)) seen.set(k, d); } G.on = ''; lostNow.at = null; addresses().then(() => { sheet(T.places[id].name, `<p>${badges(T.places[id].routes)}</p>${HOME ? way_(id) : '<button class="act map" data-g="home">Set my home, for the way back</button>'}<h3 class="grp">Next trains here</h3>${[...seen.values()].slice(0, 8).map(d => `<div class="near"><b>${badge(d.r)} ${stop(d.to)}</b><span>${mins(d.dep - c.s)} min</span></div>`).join('') || '<p class="msg">No trains in the next hour.</p>'}${danger}`); }); }
async function tell() { const at = lostNow.at, t = `${Lang.tr('I am near')} ${lostNow.place}. https://www.google.com/maps?q=${at.y},${at.x}`; if (window.Phone) return Phone.share(t); if (navigator.share) try { return await navigator.share({ text: t }); } catch (e) { if (e.name === 'AbortError') return; } let ok = false; try { await navigator.clipboard.writeText(t); ok = true; } catch {} sheet('Tell someone where I am', `<p class="msg">${ok ? 'Copied. Paste it into a message.' : 'Select the text and copy it into a message.'}</p><p class="words" data-raw>${esc(t)}</p>`); }

// The trip while it happens. Legs are kept as plain data, so it survives the app being closed.
// "I am on the train": the one that is just leaving, or the one the guide was pointing at
function aboard() {
  const c = clock(), P = T.stops[G.leg.from].c, l = T.journeys(c.day, P, S.to, Math.max(0, c.s - 90), 5).map(j => [j, Math.abs(j.dep - c.s)]).filter(x => x[1] <= 90).sort((a, b) => a[1] - b[1])[0];
  return l ? l[0] : T.plan(c.day, P, S.to, G.leg.dep) || G.j;
}
const pack = j => j.legs.map(l => l.trip ? legOf(l) : { walk: l.walk, outside: l.outside, from: l.from, to: l.to });
const storeRide = () => { keep('ride', ride); onway(); };
function startRide(j) {
  ride = { day: clock().day, to: S.to, name: S.toAs || plain(S.to), at: S.toAt, tail: tail(), legs: pack(j), no: [], t: Date.now() }; G.said = new Set(); storeRide(); watchMe(true); rideSheet();
}
function endRide() { if (ride?.share && !ride.share.here) stopShare(true); startShare.note = ''; ride = null; keep('ride', null); if (G.on !== 'guide') watchMe(false); onway(); }
const trainsOf = () => ride.legs.filter(l => l.r);
// Follow each train in the live feed: new times, and the platform if it is known
function follow() {
  const net = T.net(ride.day);
  for (const l of trainsOf()) T.lines.forEach((L, i) => {
    if (L.r !== l.r || l.fix) return; const z = L.s.indexOf(l.to); if (z < 0) return; const a = L.s.indexOf(l.from);
    for (const t of net[i]) { if (!(l.live ? t.id === l.live : a >= 0 && l.plan != null && planOf(t, l.from, t.b + t.rel[a]) === l.plan)) continue; if (t.id) l.live = t.id; if (a >= 0 && a < z) l.dep = t.b + t.rel[a]; l.arr = t.b + t.rel[z]; l.s.forEach((s, k) => { const n = L.s.indexOf(s); if (n >= 0) l.at[k] = t.b + t.rel[n]; }); if (t.track?.[l.from]) l.track = t.track[l.from]; return; }
  });
}
// Where the rider should be now: waiting, riding, walking or there
function phase(now) {
  const L = ride.legs; for (let k = 0; k < L.length; k++) { const l = L[k]; if (l.r) { if (now < l.dep) return { at: 'wait', k, l }; if (now < l.arr) return { at: 'ride', k, l }; } }
  const end = Math.max(...trainsOf().map(l => l.arr)) + L.slice(L.findLastIndex(l => l.r) + 1).reduce((n, l) => n + l.walk, 0) + (ride.tail || 0); return { at: now < end + 60 && end > Math.max(...trainsOf().map(l => l.arr)) ? 'walk' : 'done', k: L.length, l: trainsOf().at(-1) };
}
const same_ = r => new Set(Object.keys(T.routes).filter(x => T.routes[x].b === T.routes[r].b && T.sys(x) === T.sys(r)));
const fromHere = (place, t, shun) => { if (place === ride.to) return null; Timetable.shun = shun || null; try { return T.plan(ride.day, place, ride.to, t); } finally { Timetable.shun = null; } };
const due = () => Math.max(...trainsOf().map(l => l.arr)) + ride.legs.slice(ride.legs.findLastIndex(l => l.r) + 1).reduce((n, l) => n + l.walk, 0);
// Does the plan still work? Gives the first thing that is wrong, with a new way from there
function trouble(now, p) {
  const L = ride.legs, say = (k, h, t, place, at, shun) => ride.no.includes(k) ? null : { k, h, t, j: fromHere(place, at, shun), place, at };
  for (let k = Math.max(p.k, 0); k < L.length; k++) { const l = L[k]; if (!l.r) continue; let need = 0, m = k + 1; while (m < L.length && !L[m].r) need += L[m++].walk; const n = L[m]; if (!n || n.dep < now) continue; if (m === k + 1) need = T.changeTime(l.to); if (l.arr + Math.min(need, 60) > n.dep) return say('c' + k + n.dep, 'You will miss your change', `Your train reaches ${T.stops[l.to].n} at ${tm(l.arr)}, and the ${nameR(n.r)} leaves at ${tm(n.dep)}.`, T.stops[l.to].c, l.arr); }
  const me = fresh(45); if (me && me.acc < 120) {
    if (p.at === 'ride' && now - p.l.dep > 150 && now - p.l.dep < 1500) { const a = T.stops[p.l.from], b = T.stops[p.l.s[1]] || a; if (metres(me, a) < 220 && metres(me, b) > metres(me, a) * 2) return say('m' + p.k, `Are you still at ${a.n}?`, 'It looks like you missed the train.', a.c, now + 30); }
    const last = p.at === 'ride' && p.l.arr - now < 60 ? p.l : [...trainsOf()].reverse().find(l => l.arr <= now && now - l.arr < 900); if (last) { const i = last.s.indexOf(last.to), past = last.s.slice(i + 1, i + 7).map(s => T.stops[s]), n = past.sort((a, b) => metres(me, a) - metres(me, b))[0], z = T.stops[last.to]; if (n && metres(me, n) < 450 && metres(me, z) > metres(me, n) + 350) return say('p' + last.to, `You went past ${z.n}`, `You are near ${n.n}. Get off there.`, n.c, now + 60); }
  }
  if (p.at === 'wait' && !shopLeg(p) && !L.slice(p.k).some(l => l.shop)) { const from = T.stops[p.l.from].c, j = fromHere(from, now + 30); if (j && due() - j.arr >= 240 && j.legs.find(l => l.trip)) return say('f' + p.k + Math.round(j.arr / 300), 'There is a faster way now', `Your train is late or slow. This one gets there ${Math.round((due() - j.arr) / 60)} min sooner.`, from, now + 30); }
  return null;
}
const short = j => j.legs.filter(l => l.trip).map(l => `${badge(l.r)} ${tm(l.dep)} from ${stop(l.from)}`).join(', then ');
function rideSheet() { Object.assign(G, { on: 'ride', key: '' }); awake(true); sheet('Your trip now', '<div id="ri"></div>'); rideNow(true); }
const tr_ = (k, l, now) => `<li><b>${badge(l.r)} ${stop(l.end)}</b><span>${stop(l.from)} ${tm(l.dep)} → ${stop(l.to)} ${tm(l.arr)}</span></li>`;
function rideNow(force) {
  if (!ride) return; const now = now_(ride.day); if (now > due() + 5400) { endRide(); if (G.on === 'ride') $('sheet').close(); return; } follow(); const p = phase(now), at_ = p.at === 'done' && fresh(60); if (ride.share) { if (at_ && metres(at_, ride.at || middle(ride.to)) < 250) ride.share.here = true; sendShare(); }
  const l = p.l, bad = trouble(now, p), m = s => Math.max(0, Math.round(s / 60)); let h, t;
  if (p.at === 'wait') { const first = !ride.legs.slice(0, p.k).some(x => x.r); h = `${badge(l.r)} to ${stop(l.end)}`; t = `Leaves ${stop(l.from)} at ${tm(l.dep)}, in ${m(l.dep - now)} min.${l.track ? ` Track ${esc(l.track)}.` : ''}`; const sh = shopLeg(p)?.shop; if (sh) once('sh' + p.k, `Now walk to ${sh.n}.${sh.by ? ` | Be back by ${tm(sh.by)}.` : ''}`); else if (first) once('w' + p.k, `Take the ${nameR(l.r)} from ${T.stops[l.from].n} at ${tm(l.dep)}. | It is marked ${T.stops[l.end].n}.`); else once('w' + p.k, `Change here. | Take the ${nameR(l.r)} from ${T.stops[l.from].n} at ${tm(l.dep)}. | It is marked ${T.stops[l.end].n}.`); }
  else if (p.at === 'ride') { const z = l.s.indexOf(l.to), n = l.at.findIndex(x => x > now), left = z - n + 1; h = left <= 1 ? `Get off at the next stop: ${stop(l.to)}` : `Get off at ${stop(l.to)}`; t = `At ${tm(l.arr)}, in ${m(l.arr - now)} min.${left > 1 ? ` ${left} more stops. Next: ${stop(l.s[n])}.` : ''}`; once('r' + p.k, `Get off at ${T.stops[l.to].n} at ${tm(l.arr)}.`); if (l.arr - now < 100 || left <= 1) { if (!G.said.has('o' + p.k)) try { navigator.vibrate?.([300, 150, 300]); } catch {} once('o' + p.k, `Get ready. | Get off at the next stop: ${T.stops[l.to].n}.`); } }
  else { const g = gate(l.to, ride.at || placeAt('to'), false, l.z); h = p.at === 'done' ? `You are at ${esc(ride.name)}` : `Walk to ${esc(ride.name)}`; t = g ? `Leave the station by ${esc(g.n)}.` : 'Follow the exit signs.'; if (p.at === 'walk' && shopLeg(p)) once('sh', `Now walk to ${shopLeg(p).shop.n}.`); else once('d', p.at === 'done' && !ride.at ? `You have arrived at ${ride.name}.` : `Now walk to ${ride.name}.${g ? ` | Leave the station by ${g.n}.` : ''}`); }
  const sl = shopLeg(p); if (sl && p.at !== 'done') { const x = sl.shop, now_t = t; h = `Walk to ${esc(x.n)}`; t = `${x.by ? `Be back by ${tm(x.by)}. ` : ''}${p.at === 'wait' ? now_t : ''}`; }
  onway(h, t, bad); if (bad) once('x' + bad.k, `${bad.h}${bad.h.endsWith('?') ? '' : '.'} | ${bad.t}`); if (G.on !== 'ride' || !$('ri')) return; const k = JSON.stringify([h, t, navigator.onLine, l?.at?.[0], bad?.k, bad?.j?.dep, voice, rideNow.ask, ride.share?.id, ride.share?.bad, ride.share?.here, startShare.note, TRIPS_ON]); if (!force && G.key === k) return; G.key = k; rideNow.bad = bad;
  const seen = trainsOf().filter(x => x.arr > now), upto = trainsOf().some(x => x.dep <= now);
  $('ri').innerHTML = `<div class="gv ${p.at === 'done' ? 'good' : 'next'}"><b>${h}</b><span>${t}</span></div>` + (bad ? `<div class="gv warn"><b>${esc(bad.h)}</b><span>${esc(bad.t)}</span></div>${bad.j ? `<div class="new"><p><b>New way:</b> ${short(bad.j)}. Arrives ${tm(bad.j.arr)}.</p><div class="two"><button data-g="use">Use the new way</button><button data-g="keep">Keep my trip</button></div></div>` : '<p class="msg">There is no other way right now.</p>'}` : '') + (ask() || '') +
    (seen.length ? `<h3 class="grp">Still to come</h3><ol class="in">${seen.map((x, i) => tr_(i, x, now)).join('')}</ol><p class="msg">Arrives ${tm(due() + (ride.tail || 0))}, ${esc(ride.name)}.</p>` : '') + under_(p, now) + `<div class="two gb">${sl && p.at !== 'done' ? '<button data-shi="aim">Show me the shop</button>' : ''}${p.at === 'wait' && !upto ? '<button data-g="walkto">Show me the entrance</button>' : ''}${voiceBtn()}</div>` + (p.at === 'done' ? '' : `<h3 class="grp">Plans changed?</h3><div class="ch"><button data-g="wrong">I am on the wrong train</button><button data-g="missed">I missed the train</button>${upto ? '<button data-g="past">I missed my stop</button>' : ''}<button data-g="line">Problem on this line</button></div>`) + shareBox() + `<div class="more"><button data-g="end">End this trip</button></div>`;
}
// A new way after a tap on one of the "Plans changed?" buttons
function ask() {
  const q = rideNow.ask; if (!q) return ''; if (q.stops) return q.stops.length ? `<div class="new"><p><b>Which stop are you at, or coming to?</b></p>${q.stops.map(([s, t]) => `<button class="near" data-past="${s}"><b>${stop(s)}</b><span>${tm(t)}</span></button>`).join('')}</div>` : `<p class="msg">${stop(q.l.to)} is the last stop of this train.</p>`;
  return q.j ? `<div class="new"><p><b>${q.h}</b></p><p>${short(q.j)}. Arrives ${tm(q.j.arr)}.</p><div class="two"><button data-g="useit">Use the new way</button><button data-g="drop">Cancel</button></div></div>` : `<p class="msg">${q.none || 'There is no other way right now.'}</p>`;
}
function changed(what) {
  const now = now_(ride.day), p = phase(now), was = [...trainsOf()].reverse().find(l => l.dep <= now);
  if (what === 'missed') { const l = p.at === 'ride' && now - p.l.dep < 1800 ? p.l : p.at === 'wait' ? p.l : was, t = p.at === 'wait' ? p.l.dep + 1 : now + 30, j = fromHere(T.stops[l.from].c, Math.max(t, now + 30)); rideNow.ask = { j, h: `From ${stop(l.from)}` }; }
  else if (what === 'past') { const l = was; if (!l) return; const z = l.s.indexOf(l.to); rideNow.ask = { l, stops: l.s.slice(z + 1, z + 9).map((s, i) => [s, Math.max(now, l.at[z + 1 + i])]) }; }
  else { const l = p.at === 'ride' || p.at === 'wait' ? p.l : was, n = p.at === 'ride' ? l.at.findIndex((t, i) => i && t > now + 15) : 0, s = l.s[n], t = p.at === 'ride' ? l.at[n] : now + 30, j = fromHere(T.stops[s].c, t, same_(l.r)); rideNow.ask = { j, h: `${p.at === 'ride' ? 'Get off at' : 'From'} ${stop(s)}, without the ${esc(nameR(l.r))}`, none: `There is no other way from ${stop(s)} without the ${esc(nameR(l.r))}. Staying on is best.` }; }
  rideNow(true); $('ri').querySelector('.new,.msg')?.scrollIntoView({ block: 'center' }); if (rideNow.ask?.j) speak(`${rideNow.ask.h.replace(/<[^>]*>/g, '')}. | Arrives ${tm(rideNow.ask.j.arr)}.`);
}
function newWay(j) { ride.legs = pack(j); ride.no = []; ride.day = ride.day; rideNow.ask = null; G.said = new Set(); storeRide(); rideNow(true); $('sb').scrollTop = 0; }
// The strip on the first screen while a trip runs
function onway(h, t, bad) { $('onway').innerHTML = ride ? `<button class="onway${bad ? ' warn' : ''}"><span><b>${bad ? esc(bad.h) : h || 'Your trip now'}</b><small>${bad ? esc(bad.t) : t || esc(ride.name)}</small></span><em>Open</em></button>` : ''; }
$('onway').onclick = () => { if (ride) { watchMe(true); rideSheet(); } };
function tick() { if (!T || document.hidden) return; again(); if (G.on === 'guide') guideNow(); else if (G.on === 'lost') lostNow(); else if (G.on === 'wc') wcNow(); else if (G.on === 'wrong') wrongNow(); else if (G.on === 'aim') aimNow(); if (ride) rideNow(); }
setInterval(tick, 5000); document.addEventListener('visibilitychange', () => { if (!document.hidden) { if (G.on) awake(true); tick(); } });
// Every button of these screens
function goTap(e) {
  const d = e.target.closest('[data-g],[data-door],[data-past],[data-lp]')?.dataset; if (!d) return false; const k = d.g;
  if (d.door) { const [y, x] = d.door.split(',').map(Number); G.pin = G.more.find(q => q.y === y && q.x === x); G.best = Infinity; $('sb').scrollTop = 0; tick(); }
  else if (d.past) { const l = rideNow.ask.l, s = d.past, t = rideNow.ask.stops.find(q => q[0] === s)[1], j = fromHere(T.stops[s].c, t); rideNow.ask = { j, h: `From ${stop(s)}` }; rideNow(true); }
  else if (d.lp) { const c = clock(); S.stn = d.lp; S.stnAt = null; S.seg = 'rail'; remember(); $('sheet').close(); location.hash = 'stations'; }
  else if (k === 'other') { const o = openDoor(); if (o) { G.pin = o; G.best = Infinity; $('sb').scrollTop = 0; tick(); } }
  else if (k === 'voice') { const on = !voice; setVoice(on); if (on) { if (G.on === 'ride') { G.said = new Set(); speak('Voice is on.'); setTimeout(() => rideNow(true), 1600); } else { G.said = new Set(); speak('Voice is on.'); setTimeout(tick, 1600); } } }
  else if (k === 'ride') startRide(aboard());
  else if (k === 'walkto') { const l = trainsOf()[0], j = T.plan(ride.day, T.stops[l.from].c, ride.to, now_(ride.day)); if (j) guideTo(j); }
  else if (k === 'under') { pick('lost'); } else if (k === 'home') pick('home'); else if (k === 'gohome') goHome(); else if (k === 'tell') tell();
  else if (k === 'wrong') wrong(); else if (k === 'use') newWay(rideNow.bad.j); else if (k === 'keep') { ride.no.push(rideNow.bad.k); storeRide(); rideNow(true); } else if (k === 'useit') newWay(rideNow.ask.j); else if (k === 'drop') { rideNow.ask = null; rideNow(true); }
  else if (['missed', 'past', 'line'].includes(k)) changed(k); else if (k === 'end') { endRide(); $('sheet').close(); }
  return true;
}
// Rider reports, and PATH's live times for the website, through the small server in /server. server.json holds its address.
// While that is empty nothing of this shows. A report is a station and one fixed choice: no text, no name, no location.
const SITE = 'https://crunckcode.github.io/n-indicator/', doorKey = e => e.y.toFixed(5) + ',' + e.x.toFixed(5);
const okServer = u => typeof u === 'string' && (/^https:\/\/[a-z0-9-]+(\.[a-z0-9-]+)*\.workers\.dev$/.test(u) || location.hostname === 'localhost' && /^http:\/\/localhost:\d+$/.test(u)) ? u : '';
let SERVER = canLive ? okServer(load('server', '')) : '', BUS_ON = !!SERVER && load('buslive', false), NJT_ON = !!SERVER && load('njtlive', false), REPS = [], mine_ = load('reported', []); REPS.t = 0;
const SAYS = { crowd: 'Riders say it is crowded', closed: 'Riders say an entrance is closed', lift: 'Riders say an elevator is not working' }, OVER = { crowd: 'Not crowded now', closed: 'It is open', lift: 'It works again' };
const redrawReps = () => { if (G.on === 'guide') { if (T && $('gv')) doorSay(); } else if (T && !$('v-stations').hidden && !$('sheet').open) board(); };
async function findServer() {
  if (!canLive || navigator.onLine === false) return;
  try { const r = await fetch((APP ? SITE : '') + 'server.json', { cache: 'no-store' }); if (r.ok) { const j = await r.json(), u = okServer(j.url), a = !!u && j.accounts === true, fb = !!u && j.feedback === true, tr = !!u && j.trips === true, em = a && j.email === true; { const bu = !!u && j.buses === true, nt = !!u && j.njt === true; if (bu !== BUS_ON) { BUS_ON = bu; keep('buslive', bu); askBus.at.clear(); if (!$('sheet').open) redraw(); more(); } if (nt !== NJT_ON) { NJT_ON = nt; keep('njtlive', nt); if (live) { live.njt = nt; if (!nt) delete live.rail.njt; setTimeout(poll, 300); } more(); } } { const w = !!u && j.toilets === true; if (w !== WC_ON) { WC_ON = w; keep('wcrep', w); } } if (em !== EMAIL) { EMAIL = em; keep('email', em); if ($('login').open && LG.step === 'start' && !LG.busy) logIn(); } if (tr !== TRIPS_ON) { TRIPS_ON = tr; keep('trips', tr); more(); } if (fb !== FEEDBACK) { FEEDBACK = fb; keep('feedback', fb); more(); } if (a !== ACCOUNTS) { ACCOUNTS = a; keep('accounts', a); more(); } if (u !== SERVER) { SERVER = u; keep('server', u); if (live && !APP) { live.at.path = live.at.news = 0; setTimeout(poll, 300); } more(); redrawReps(); } } } catch { /* no internet: keep the last address */ }
  loadReps(); sync(true);
}
async function loadReps() {
  if (!SERVER || document.hidden || navigator.onLine === false) return;
  try {
    const r = await fetch(SERVER + '/reports', { signal: AbortSignal.timeout(10000) }); if (!r.ok) return; const l = (await r.json()).list, t = Date.now(); if (!Array.isArray(l)) return; if (l.length && !EXITS) await loadExits();
    // Only what this app knows: its own stations, its own entrances, the three choices
    REPS = l.filter(x => (WCSAY[x.kind] ? /^[nwcs][\w.-]+$/.test(x.place) : T?.places[x.place] && Object.hasOwn(SAYS, x.kind)) && +x.people > 1 && +x.ago >= 0).map(x => ({ place: x.place, kind: x.kind, people: Math.round(+x.people), at: t - x.ago * 6e4, spot: x.kind === 'closed' ? String(x.spot) : '', n: x.kind === 'closed' ? T.places[x.place].stops.flatMap(s => EXITS?.[s] || []).find(e => doorKey({ y: e[0], x: e[1] }) === x.spot)?.[3] : '' })).filter(x => x.kind !== 'closed' || x.n);
    REPS.t = t; redrawReps(); if (G.on === 'wc') tick();
  } catch { /* the reports are extra: without them the app works as before */ }
}
// What riders say about these stations
function said_(places, name) {
  if (!SERVER) return ''; const l = REPS.filter(r => places.includes(r.place) && Date.now() - r.at < (r.kind === 'crowd' ? 30 : 720) * 6e4); if (!l.length) return '';
  const ago = r => { const m = Math.floor((Date.now() - r.at) / 6e4); return m < 1 ? 'just now' : m < 60 ? `${m} min ago` : `${Math.floor(m / 60)} h ago`; };
  return `<div class="lifts bad rider">${l.map(r => `<div><p><b>${SAYS[r.kind]}</b>${name ? ` <span data-raw>${esc(T.places[r.place].name)}${r.n ? ',' : ''}</span>` : ''}${r.n ? ` <span data-raw>${esc(r.n)}</span>` : ''}<small><span>${r.people} people</span>, <span>${ago(r)}</span></small></p>${name ? '' : `<button data-rep="${r.kind}|${r.place}|${r.spot}|1">${OVER[r.kind]}</button>`}</div>`).join('')}</div>`;
}
// The buttons to report something. e: the entrance the arrow points to
function tellBox(c, e) {
  if (!SERVER) return ''; const b = (k, t, s = '') => `<button data-rep="${k}|${c}|${s}|">${t}</button>`, note = tellBox.note?.c === c && Date.now() - tellBox.note.at < 9e4 ? `<p class="msg" role="status">${tellBox.note.t}</p>` : '', seen = new Set(), all = !e && EXITS ? T.places[c].stops.flatMap(s => EXITS[s] || []).filter(x => !seen.has(x[3]) && seen.add(x[3])) : [];
  return `<details class="acc rep" data-tell="${c}"${tellBox.open === c ? ' open' : ''}><summary><span>Report a problem</span></summary>${note}<div class="ch">${b('crowd', 'It is too crowded')}${e ? b('closed', 'This entrance is closed', doorKey(e)) : ''}${b('lift', 'An elevator is not working')}</div>${all.length ? `<details><summary>An entrance is closed</summary><div class="ch">${all.map(x => `<button data-raw data-rep="closed|${c}|${doorKey({ y: x[0], x: x[1] })}|">${esc(x[3])}</button>`).join('')}</div></details>` : ''}<p class="fine"><span>Others see it when two people say the same. No name and no location are sent.</span></p></details>`;
}
// The closest entrance that nobody calls closed
const openDoor = () => G.list.find(x => !(G.e && doorKey(x) === doorKey(G.e)) && !REPS.some(r => r.kind === 'closed' && r.spot === doorKey(x)));
async function report(kind, c, spot, over) {
  const tell_ = t => { tellBox.note = { c, t, at: Date.now() }; tellBox.t = Date.now(); tellBox.open = c; redrawReps(); }, key = [kind, c, spot, over].join('|'); mine_ = mine_.filter(x => Date.now() - x[1] < 9e5); if (report.on) return; if (mine_.some(x => x[0] === key)) return tell_('You already said this. Thank you.');
  report.on = true;
  try {
    // Reports count only from people who are there. This is checked on the phone; the location is not sent
    let me = fresh(300); if (!me) try { if ((await navigator.permissions.query({ name: 'geolocation' })).state === 'granted') me = await new Promise(ok => navigator.geolocation.getCurrentPosition(p => ok({ y: p.coords.latitude, x: p.coords.longitude }), () => ok(null), { maximumAge: 120000, timeout: 5000 })); } catch { /* not known: let it through */ }
    if (me && Math.min(...T.places[c].stops.map(s => metres(me, T.stops[s]))) > 1200) return tell_('You can report only a station you are at.');
    tell_('Sending…'); const r = await fetch(SERVER + '/report', { method: 'POST', body: JSON.stringify({ place: c, kind, over: !!over, ...(kind === 'closed' ? { spot } : {}) }), signal: AbortSignal.timeout(10000) });
    if (r.status === 429) return tell_('That is many reports in a short time. Try again in an hour.'); if (!r.ok) throw Error(r.status);
    mine_ = mine_.filter(x => !x[0].startsWith([kind, c, spot].join('|') + '|')); mine_.push([key, Date.now()]); keep('reported', mine_); tell_(over ? 'Thank you. Your answer counts against the report.' : 'Thank you. Others see it when a second person says the same.'); loadReps();
  } catch { tell_('This could not be sent. Check your internet and try again.'); } finally { report.on = false; }
}
document.addEventListener('click', e => { const d = e.target.closest?.('[data-rep]')?.dataset.rep; if (d) report(...d.split('|')); });
document.addEventListener('toggle', e => { const c = e.target.dataset?.tell; if (c) tellBox.open = e.target.open ? c : tellBox.open === c ? '' : tellBox.open; }, true);
// Accounts: optional, off until server.json says "accounts": true. The server is in /server/accounts.js, joining is in account.js.
// me_: the account on this phone. met_: what the phone and the account both had when they last met, and whose account it was.
let ACCOUNTS = !!SERVER && load('accounts', false), EMAIL = ACCOUNTS && load('email', false), me_ = load('acct', null), met_ = load('acct-met', null);
const back_ = /^#signin=([\w-]{2,64})$/.exec(location.hash)?.[1] || ''; if (back_) history.replaceState(null, '', '#trains'); let toAcc = location.hash === '#account', toLog = toAcc || location.hash === '#login'; if (toLog) history.replaceState(null, '', toAcc ? '#more' : '#trains');
const G_LOGO = '<svg class="gl" viewBox="0 0 48 48" aria-hidden="true"><path fill="#EA4335" d="M24 9.500c3.540 0 6.710 1.220 9.210 3.600l6.850-6.850C35.900 2.380 30.470 0 24 0 14.620 0 6.510 5.380 2.560 13.220l7.980 6.190C12.430 13.720 17.740 9.500 24 9.500z"/><path fill="#4285F4" d="M46.980 24.550c0-1.570-.15-3.090-.38-4.550H24v9.020h12.940c-.58 2.960-2.260 5.480-4.780 7.180l7.730 6c4.510-4.180 7.090-10.360 7.090-17.650z"/><path fill="#FBBC05" d="M10.530 28.590c-.48-1.450-.76-2.990-.76-4.590s.27-3.140.76-4.590l-7.980-6.190C.920 16.460 0 20.120 0 24c0 3.880.920 7.540 2.560 10.780l7.970-6.190z"/><path fill="#34A853" d="M24 48c6.480 0 11.930-2.130 15.890-5.810l-7.730-6c-2.150 1.450-4.920 2.300-8.160 2.300-6.260 0-11.570-4.220-13.470-9.910l-7.980 6.190C6.510 42.620 14.620 48 24 48z"/></svg>';
const url64 = b => btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const tellMe = t => { account.note = t; account(); };
// The small round button at the top
function hello() {
  const m = $('me'), name = me_ && (me_.name || me_.email || 'G'); m.hidden = !ACCOUNTS;
  m.innerHTML = me_ ? `<span data-raw>${esc([...name][0].toUpperCase())}</span>` : '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="8" r="4"/><path d="M4 21c.6-4.500 3.800-7 8-7s7.400 2.500 8 7"/></svg>'; m.setAttribute('aria-label', Lang.tr(me_ ? 'Account' : 'Log in'));
}
function account() {
  $('acc').hidden = $('accr').hidden = !ACCOUNTS; hello(); $('accs').textContent = me_ ? 'Your trips are saved' : 'Your trips on a new phone'; if (!ACCOUNTS) return;
  const note = account.note ? `<p class="msg" role="status">${account.note}</p>` : '', legal = `<p class="lk"><a class="ext" href="${SITE}privacy.html" target="_blank" rel="noopener">Privacy</a></p>`;
  const html = me_ ? `${note}<div class="card who"><p><small>Logged in as</small><b data-raw>${esc(me_.name || me_.email || 'Google')}</b>${me_.name && me_.email ? `<small data-raw>${esc(me_.email)}</small>` : ''}</p><p class="${sync.bad ? 'dim' : 'ok'}">${sync.bad ? 'Not saved yet. It will try again when you have internet.' : 'Your trips, home, work and settings are saved in your account.'}</p><div class="two"><button data-ac="out">Log out</button><button data-ac="del">Delete account</button></div></div>${legal}`
    : `${note}<p>Optional. The app works without an account. Log in to keep your saved trips, home, work and settings when you change phones.</p><button class="lg-go" data-ac="open">Log in or create an account</button>${legal}`;
  if (account.html !== html) $('acc-b').innerHTML = account.html = html; if (toAcc && T) { toAcc = false; location.hash = 'more-acc'; }
}
hello();
const call = (method, path, body, wait = 12000) => fetch(SERVER + path, { method, cache: 'no-store', headers: { ...(me_ ? { Authorization: 'Bearer ' + me_.token } : {}), ...(body ? { 'Content-Type': 'application/json' } : {}) }, ...(body ? { body: JSON.stringify(body) } : {}), signal: AbortSignal.timeout(wait) });
const seeAcc = () => { if ($('sheet').open) $('sheet').close(); location.hash = 'more-acc'; };
$('me').onclick = () => me_ ? seeAcc() : logIn();
// The log in page. step: start (Google or an email address), code (the six digits), done. The rest of the app waits behind it.
// A code that is on its way is kept (ni-mail), so the page comes back at the same place when the phone closes the app meanwhile.
let ready_; const loaded = new Promise(r => { ready_ = r; });
const LG = { step: 'start', note: '', busy: '', typed: '' }, CODE_LIFE = 10 * 6e4, WAIT = 30;
const waiting = () => { const m = load('mail', null); return EMAIL && m && Date.now() - m.t < CODE_LIFE && m.t <= Date.now() ? m : null; };
function logIn(step, note = '', info = false) {
  if (!ACCOUNTS && step !== 'boot') return; if ($('sheet').open) $('sheet').close(); const m = waiting(); step ||= m ? 'code' : 'start'; if (step === 'code' && !m) step = 'start';
  if (m?.shut) keep('mail', { ...m, shut: false }); LG.step = step; LG.note = note; LG.info = info; LG.busy = '';
  const h = t => `<h2 id="lg-t" tabindex="-1">${t}</h2>`, msg = '<p class="lg-msg" id="lg-m" role="alert"></p>';
  const html = {
    start: () => `${h('Log in or create an account')}<p>New here? Your account is made the first time you log in.</p>${msg}<button class="google" type="button" id="lg-g" data-ac="in">${G_LOGO}<span>Continue with Google</span></button>${EMAIL ? `<p class="lg-or"><span>or</span></p><form id="lg-f" novalidate><label for="lg-e">Email address</label><input id="lg-e" type="email" name="email" autocomplete="email" inputmode="email" autocapitalize="none" spellcheck="false" maxlength="190" aria-describedby="lg-m"><button class="lg-go" id="lg-b1">Continue with email</button></form><p class="lg-fine">We send you a code. There is no password to remember.</p>` : ''}<p class="lg-fine lg-foot"><span>We keep your name, email, saved trips and settings. Never where you have been.</span> <a href="${SITE}privacy.html" target="_blank" rel="noopener">Privacy</a></p><button class="lnk lg-not" type="button" data-ac="shut">Continue without an account</button>`,
    code: () => `${h('Check your email')}<p><span>We sent a code of 6 digits to</span> <b data-raw>${esc(m.to)}</b></p>${msg}<form id="lg-f" novalidate><label for="lg-c">Your code</label><input id="lg-c" type="text" name="code" autocomplete="one-time-code" inputmode="numeric" pattern="[0-9]*" placeholder="000000" aria-describedby="lg-m"><button class="lg-go" id="lg-b1">Log in</button></form><p class="lg-fine">The code works for 10 minutes. If you cannot find the email, look in spam.</p><div class="lg-two"><button class="lnk" type="button" id="lg-a" data-ac="again">Send a new code</button><button class="lnk" type="button" data-ac="other">Use another email</button></div>`,
    done: () => `<div class="lg-ok"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m5 12.500 4.500 4.500L19 7.500"/></svg></div>${h('You are logged in')}<p><b data-raw>${esc(me_?.name || me_?.email || '')}</b>${me_?.name && me_.email ? `<small data-raw>${esc(me_.email)}</small>` : ''}</p><p>${sync.bad ? 'Not saved yet. It will try again when you have internet.' : 'Your trips, home, work and settings are saved in your account.'}</p>${msg}<button class="lg-go" type="button" data-ac="shut">Continue</button><button class="lnk lg-not" type="button" data-ac="mine">See my account</button>`,
    boot: () => `<div class="lg-spin" aria-hidden="true"></div>${h('Opening N-Indicator…')}${msg}`,
    wait: () => `<div class="lg-spin" aria-hidden="true"></div>${h('Logging in…')}<p>One moment.</p>${msg}`,
  }[step]();
  $('lg-b').innerHTML = html; $('lg-b').className = 'lg-b lg-' + step; if (!$('login').open) $('login').showModal(); $('login').scrollTop = 0; tag_();
  const e = $('lg-e'), c = $('lg-c'), f = $('lg-f'); if (e) { e.value = LG.typed; e.oninput = () => { LG.typed = e.value; if (LG.note) lgSay(''); }; } if (f) f.onsubmit = x => { x.preventDefault(); if (e) mailCode(e.value); else tryCode(c.value); };
  if (c) c.oninput = () => { const v = c.value.replace(/\D/g, '').slice(0, 6); if (v !== c.value) c.value = v; if (LG.note) lgSay(''); if (v.length === 6) tryCode(v); };
  (c || $('lg-t')).focus({ preventScroll: true });
}
const lgSay = (note, busy = '') => { LG.info = false; LG.note = note; LG.busy = busy; tag_(); };
// Puts the message, the busy words and the seconds until a new code in place, without touching what the rider types
function tag_() {
  const set = (e, t) => { if (e && e.dataset.t !== t) { e.dataset.t = t; e.textContent = t; } }, b = !!LG.busy, m = $('lg-m'), a = $('lg-a'), left = Math.ceil(WAIT - (Date.now() - (load('mail', null)?.t || 0)) / 1000); clearTimeout(tag_.t);
  set(m, LG.note); if (m) { m.hidden = !LG.note; m.classList.toggle('lg-info', LG.info); } for (const i of ['lg-e', 'lg-c']) $(i)?.setAttribute('aria-invalid', String(!!LG.note && !LG.info)); for (const e of $('lg-b').querySelectorAll('button,input')) if (e !== a) { if (e.tagName === 'INPUT') e.readOnly = b; else e.disabled = b && e.dataset.ac !== 'shut'; }
  set($('lg-b1'), LG.busy === 'mail' ? 'Sending the code…' : LG.busy === 'code' ? 'Logging in…' : LG.step === 'code' ? 'Log in' : 'Continue with email');
  if (a) { a.disabled = b || left > 0; set(a, LG.busy === 'mail' ? 'Sending the code…' : left > 0 ? `New code in ${left} s` : 'Send a new code'); if (left > 0 && $('login').open) tag_.t = setTimeout(tag_, 500); }
}
async function lock_() { const key = url64(crypto.getRandomValues(new Uint8Array(32))); return { key, lock: url64(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(key))) }; }
async function mailCode(to) {
  if (LG.busy) return; to = to.trim(); if (!/^[^\s@,;<>"'()\\]{1,64}@[a-z0-9-]+(\.[a-z0-9-]+)+$/i.test(to)) { lgSay(to ? 'This email address does not look right.' : 'Type your email address.'); $('lg-e')?.focus(); return; }
  if (navigator.onLine === false) return lgSay('Logging in needs internet.'); lgSay('', 'mail'); let why = '';
  try { const { key, lock } = await lock_(), r = await call('POST', '/mail', { email: to, lock, lang: Lang.now }, 25000); if (r.ok) keep('mail', { to, key, t: Date.now() }); else why = (await r.json().catch(() => ({}))).error || 'mail'; } catch { why = 'net'; }
  if (!why) { LG.typed = to; LG.busy = ''; if ($('login').open) logIn('code'); return; }
  lgSay({ email: 'This email address does not look right.', many: 'That is many codes in a short time. Try again later, or continue with Google.', full: 'No more emails can be sent today. Continue with Google, or try again tomorrow.', net: 'This did not work. Check your internet and try again.' }[why] || 'The email could not be sent. Try again later, or continue with Google.');
}
async function tryCode(v) {
  if (LG.busy) return; const m = waiting(), code = v.replace(/\D/g, ''); if (!m) return logIn('start', 'This code has ended. Ask for a new one.'); if (code.length !== 6) return lgSay('Type the 6 digits from the email.');
  if (navigator.onLine === false) return lgSay('Logging in needs internet.'); lgSay('', 'code'); const no = t => { lgSay(t); const c = $('lg-c'); if (c) { c.value = ''; c.focus(); } };
  try {
    const r = await call('POST', '/mail/check', { email: m.to, code, key: m.key }); if (r.ok) return await welcome(await r.json()); const why = (await r.json().catch(() => ({}))).error;
    if (why === 'code') no('That code is not right. Check it and try again.'); else if (why === 'old') { no('This code has ended. Ask for a new one.'); keep('mail', { ...m, t: Math.min(m.t, Date.now() - WAIT * 1000) }); tag_(); } else throw Error(why);
  } catch { if (!me_) lgSay('This did not work. Check your internet and try again.'); }
}
// Logged in, by Google or by email
async function welcome(j) {
  await loaded; keep('guest', null); keep('signin', null); keep('mail', null); LG.typed = ''; me_ = { token: j.token, id: j.id, name: j.name, email: j.email, rev: j.rev }; keep('acct', me_); account.note = ''; joinIn(j); await sync(); account();
  if (Lang.now !== load('lang', 'en')) { keep('hi', Date.now()); return location.reload(); } logIn('done');
}
// Opens the page again after a new start: a code on its way, or logged in just before a change of language
function lgStart() { const hi = load('hi', 0); if (hi) keep('hi', null); if (me_) { if (Date.now() - hi < 60000) logIn('done'); } else if (ACCOUNTS && (toLog || waiting() && !waiting().shut)) logIn(); toLog = false; }
// Closing the page without logging in means: go on without an account. The page then stays away at the next start
const lgPark = () => { clearTimeout(tag_.t); if (!me_ && LG.step !== 'boot') keep('guest', true); const m = load('mail', null); if (m && !me_) keep('mail', { ...m, shut: true }); }, lgShut = () => { if ($('login').open) { lgPark(); $('login').close(); } };
$('login').addEventListener('close', () => { if (!$('login').open) lgPark(); }); $('lg-x').onclick = lgShut;
// The first screen. Someone who is not logged in and has not chosen to go on without an account starts here, before the trains load.
// Not on the way back from Google (that shows its own step), during a trip, or when a link opens another screen.
// The class lg-first comes from the head of index.html and hides the app until this has decided.
async function firstScreen() {
  const show_ = () => document.documentElement.classList.remove('lg-first');
  if (back_) { if (back_ === 'no') signedIn('no'); else logIn('wait'); return show_(); }
  if (!canLive || me_ || !toLog && (load('guest', false) || load('ride', null) || !/^(#trains)?$/.test(location.hash))) return show_();
  if (ACCOUNTS || navigator.onLine === false) { logIn(); toLog = !$('login').open && toLog; return show_(); }
  // The very first start: whether there are accounts is known only when the server file is here. At most 5 seconds, then the app opens
  logIn('boot'); show_(); const on = () => $('login').open && LG.step === 'boot';
  await Promise.race([findServer(), new Promise(r => setTimeout(r, 5000))]); if (!on()) return; if (ACCOUNTS) logIn(); else $('login').close();
}
async function signIn() {
  if (navigator.onLine === false) return lgSay('Logging in needs internet.');
  // The key stays on this phone. Only its fingerprint goes along, so the answer is of use to this phone alone.
  const { key, lock } = await lock_(); keep('signin', { key, t: Date.now() }); account.note = ''; lgSay(''); location.href = `${SERVER}/in?app=${APP ? 'android' : 'web'}&lock=${lock}`;
}
async function signedIn(code) {
  if (!ACCOUNTS || !code) return; const k = load('signin', null); if (code === 'no') return logIn('start', 'You are not logged in. Nothing was changed.');
  if (!k || Date.now() - k.t > 18e5) return logIn('start', 'Log in did not finish. Open N-Indicator where you started and try again there.');
  logIn('wait');
  try { const r = await call('POST', '/session', { code, key: k.key }); if (!r.ok) throw Error(r.status); await welcome(await r.json()); } catch { if (!me_) logIn('start', 'Log in did not finish. Try again.'); }
}
// A trip from "My location" holds where the person was, so it stays on the phone
const placed = t => !t[4]?.me && !t[5]?.me;
const packed = () => ({ saved: saved.filter(placed).slice(0, 100), home: HOME, work: WORK, lang: load('lang', 'en'), theme: load('theme', ''), voice: !!voice, step: !!stepOn, walk0 });
function joinIn(j) {
  const mine = packed(), other = !!met_ && met_.id !== me_.id, d = Account.join(met_?.data || null, mine, j.data, tripKey, other); met_ = { id: me_.id, data: j.data || {} }; keep('acct-met', met_); me_.rev = j.rev; keep('acct', me_);
  if (Account.same(d, mine)) return;
  keep.told = null; const good = t => Array.isArray(t) && T.places[t[0]] && T.places[t[1]];
  saved = [...saved.filter(t => !placed(t)), ...d.saved.filter(good)]; [HOME, WORK] = [d.home, d.work].map(h => h && T.places[h[0]] ? h : null); voice = !!d.voice; stepOn = !!d.step; walk0 = +d.walk0 || 10;
  if (ACC) Timetable.step = stepOn ? ACC.ok : null; (T.root || T).near_ = null; way_.k = '';
  if (d.theme) document.documentElement.dataset.theme = d.theme; else delete document.documentElement.dataset.theme; window.Phone?.look?.(d.theme || ''); 
  for (const [k, v] of Object.entries({ saved, home: HOME, work: WORK, voice, step: stepOn, walk0, theme: d.theme || '', lang: d.lang || 'en' })) keep(k, v);
  keep.told = edited; tint(); if (!$('sheet').open && !G.on) { form(); show(); }
}
// Reads the account when asked to (pull), and saves what is new on this phone. One at a time.
async function sync(pull) {
  if (!me_ || !T || !ACCOUNTS || navigator.onLine === false) return; if (pull && Date.now() - sync.t < 60000) pull = false;
  if (sync.on) { sync.more = true; return sync.on; }
  return sync.on = (async () => {
    try {
      for (let i = 0; i < 5 && me_; i++) {
        const mine = packed(); if (!pull && Account.same(mine, met_?.data)) break;
        const r = await (pull ? call('GET', '/data') : call('PUT', '/data', { rev: me_.rev, data: mine })); if (!me_) break;
        if (r.status === 401) { me_ = null; keep('acct', null); sync.bad = false; tellMe('You were logged out. Your trips are still on this phone.'); break; }
        if (!r.ok && r.status !== 409) throw Error(r.status); const j = await r.json();
        if (pull || r.status === 409) { joinIn(j); sync.t = Date.now(); pull = false; } else { me_.rev = j.rev; keep('acct', me_); met_ = { id: me_.id, data: mine }; keep('acct-met', met_); }
      }
      sync.bad = false;
    } catch { sync.bad = true; } finally { sync.on = null; account(); if (sync.more) { sync.more = false; edited(); } }
  })();
}
sync.t = 0;
const edited = () => { if (!me_) return; clearTimeout(edited.t); edited.t = setTimeout(sync, 1500); };
keep.told = edited;
async function signOut() { await sync(); try { await call('POST', '/out'); } catch { /* no internet: the phone forgets its key anyway */ } me_ = null; keep('acct', null); sync.bad = false; tellMe(''); logIn('start', 'You are logged out. Your trips are still on this phone.', true); }
function askDelete(t = '') { sheet('Delete your account?', `${t ? `<p class="msg" role="status">${t}</p>` : ''}<p>This deletes your account and everything saved in it, for good. What is on this phone stays here.</p><div class="more"><button data-ac="keep">Keep my account</button><button class="bad" data-ac="gone">Delete for good</button></div>`); }
async function deleteMe() {
  if (deleteMe.on || !me_) return; deleteMe.on = true; clearTimeout(edited.t);
  try { await sync.on; const r = await call('DELETE', '/account'); if (!r.ok && r.status !== 401) throw Error(r.status); me_ = met_ = null; keep('acct', null); keep('acct-met', null); sync.bad = false; $('sheet').close(); tellMe(''); logIn('start', r.ok ? 'Your account is deleted.' : 'Please log in again.', r.ok); }
  catch { askDelete('This did not work. Check your internet and try again.'); } finally { deleteMe.on = false; }
}
document.addEventListener('click', e => { const k = e.target.closest?.('[data-ac]')?.dataset.ac; if (k) ({ in: signIn, open: () => logIn(), shut: lgShut, mine: () => { lgShut(); seeAcc(); }, again: () => mailCode(waiting()?.to || LG.typed), other: () => { LG.typed = ''; keep('mail', null); logIn('start'); $('lg-e')?.focus(); }, out: signOut, del: () => askDelete(), keep: () => $('sheet').close(), gone: deleteMe })[k](); });
// The Android app gets the code from the browser and holds it until the page asks
const fromBrowser = () => signedIn(window.Phone?.signin?.() || '');
setInterval(loadReps, 120000); setInterval(findServer, 1800000);
// Plan ahead: the usual trip and its warning, planned work on any date, and feedback.
// USUAL: { t: the trip, days: [0-6], out: 'hh:mm', back: 'hh:mm' or '', lead: minutes, each: also say when all is well }. It stays on this phone.
let USUAL = load('usual', null), FEEDBACK = !!SERVER && load('feedback', false);
const hhmm = t => t.split(':').reduce((h, m) => +h * 60 + +m), dow = day => new Date(day + 'T12:00').getDay(), tripName = t => `${t[2] || plain(t[0])} → ${t[3] || plain(t[1])}`;
const DAYS = [1, 2, 3, 4, 5, 6, 0], dayName = (d, long) => new Date(2027, 0, 3 + d, 12).toLocaleDateString(Lang.loc, { weekday: long ? 'long' : 'short' });
// Both ways of the usual trip: which day, when, and the trains the timetable gives for it
function usualRuns() {
  const u = USUAL, out = [], memo = new Map(); if (!u) return out; const today = clock().day;
  for (const d of u.days) for (const back of [0, 1]) {
    const at = back ? u.back : u.out; if (!at) continue; let day = today, n = 0; while (n++ < 21 && (dow(day) !== d || T.meta.hol[day])) day = Timetable.shift(day, 1);
    const [a, b] = back ? [u.t[1], u.t[0]] : u.t, m = hhmm(at), k = [day > T.meta.to, T.service(day).join(), back].join('|');
    if (!memo.has(k)) { const j = base.journeys(day, a, b, m * 60, 1)[0]; memo.set(k, j ? j.legs.filter(l => l.trip).map(Watch.leg) : []); }
    out.push({ d, m, back, n: tripName(back ? [u.t[1], u.t[0], u.t[3], u.t[2]] : u.t), g: memo.get(k) });
  }
  return out.filter(r => r.g.length);
}
// The Android app does the check itself, so it works while the app is closed. The words go along in the rider's language.
function tellUsual() {
  if (!window.Phone?.usual) return; if (!USUAL) return Phone.usual(''); const L = Lang.tr;
  Phone.usual(JSON.stringify({ lead: USUAL.lead, each: !!USUAL.each, ev: usualRuns().map(({ d, m, n, g }) => ({ d, m, n, g })), say: { bad: L('Problem on your usual trip'), ok: L('Your usual trip looks fine'), good: L('No problems are reported right now.'), lost: L('Your usual trip was not checked'), why: L('There was no internet. Open the app before you leave.'), late: L('PATH shows delays right now.') } }));
}
// The trip whose time is near: from an hour before leaving to 30 minutes after
function usualNow() {
  if (!USUAL) return null; const c = clock(), k = c.day + JSON.stringify(USUAL); if (usualNow.k !== k) { usualNow.k = k; usualNow.l = usualRuns(); }
  const m = c.s / 60; return usualNow.l.find(r => r.d === dow(c.day) && m >= r.m - Math.max(60, USUAL.lead) && m < r.m + 30) || null;
}
const pathLate = g => (live?.path || []).some(m => m.late && g.some(x => T.sys(x.r) === 'path' && m.s === x.e[0]));
function usualCard() {
  const el = $('usual'), r = usualNow(); if (!r) { el.innerHTML = ''; return; }
  const all = [...live?.alerts || [], ...live?.lirrNews || [], ...live?.mnrNews || []], now = Date.now() / 1000, known = canLive && navigator.onLine !== false && live?.alerts.length, l = known ? Watch.find(all, r.g, now, 1800) : [], p = known ? Watch.path(live.news.map(x => x.head), r.g) : [], late = known && pathLate(r.g), bad = l.length + p.length + late;
  el.innerHTML = `<button class="onway us${bad ? ' warn' : ''}" data-us="${r.back}"><span><b>${bad ? 'Problem on your usual trip' : known ? 'Your usual trip looks fine' : 'Your usual trip'}</b><small>${bad ? `<span data-raw>${signs(l[0]?.head || p[0] || '')}</span>${!l.length && !p.length ? 'PATH shows delays right now.' : ''}` : `<span data-raw>${esc(r.n)}</span>`}</small></span><em>Open</em></button>`;
}
function openUsual(back) { const t = USUAL.t, [a, b] = back ? [1, 0] : [0, 1]; put('from', t[a], t[2 + a], t[4 + a]); put('to', t[b], t[2 + b], t[4 + b]); S.now = true; count = 8; early = false; remember(); trains(); }
function usual(note = '') {
  const cur = trip().map((x, i) => i > 3 && x?.me ? null : x), u = usual.d ||= USUAL ? structuredClone(USUAL) : { t: cur, days: [1, 2, 3, 4, 5], out: '08:15', back: '17:45', lead: 30, each: false }, other_ = tripKey(u.t) !== tripKey(cur), rings = !!window.Phone?.usual;
  // "My location" is only where the rider was: the station stands in for it
  for (const i of [2, 3]) if (u.t[i] === 'My location') u.t[i] = '';
  sheet('My usual trip', `${note ? `<p class="msg" role="status">${note}</p>` : ''}<p>${rings ? 'Your phone checks your lines before you leave and warns you when there is a problem. This works with the app closed.' : 'The app checks your lines before you leave and shows it at the top of the first screen. It can warn you only while it is open on this phone. The Android app also warns you when it is closed.'}</p>${alerts.off && rings ? '<p class="msg">Notifications are off for N-Indicator, so alerts cannot ring. <button class="lnk" data-al="settings">Open settings</button></p>' : ''}
<div class="msg"><b>${esc(tripName(u.t))}</b>${other_ ? `<br><button class="lnk" data-u="use">Use ${esc(tripName(cur))} instead</button>` : ''}</div>
<h3 class="grp" id="udl">Days</h3><div class="ch dys" role="group" aria-labelledby="udl">${DAYS.map(d => `<button data-u="d${d}" aria-pressed="${u.days.includes(d)}">${dayName(d)}</button>`).join('')}</div>
<label class="wk">I leave at<input id="uout" type="time" value="${u.out}"></label><label class="wk">I go back at (leave empty for no way back)<input id="uback" type="time" value="${u.back}"></label>
<label class="wk">Check this long before<select id="ulead">${[15, 30, 45, 60].map(n => `<option value="${n}"${n === u.lead ? ' selected' : ''}>${n} min</option>`).join('')}</select></label>
${rings ? `<button class="res al_" data-u="each" role="switch" aria-checked="${u.each}"><span><b>Tell me also when all is well</b><small>One message for each trip, so you know the check was made.</small></span><i></i></button>` : ''}
<div class="more">${USUAL ? '<button data-u="off">Turn off</button>' : ''}<button class="go" data-u="save">Save</button></div>
<p class="fine"><span>It follows the notices of the MTA and PATH. NJ Transit and buses are not checked. A delay that nobody has reported yet cannot be shown.</span></p>${window.Phone?.samsung?.() ? '<p class="fine"><span>Samsung phones can put an app to sleep when you rarely open it, and then alerts stay silent. To prevent that, open settings, tap Battery and choose Unrestricted.</span> <button class="lnk" data-al="settings">Open settings</button></p>' : ''}`);
  $('uout').onchange = e => { u.out = e.target.value || u.out; }; $('uback').onchange = e => { u.back = e.target.value; }; $('ulead').onchange = e => { u.lead = +e.target.value; };
}
function saveUsual() {
  const u = usual.d; if (!u.days.length) return usual('Pick at least one day.'); USUAL = u; const none = !usualRuns().length; if (none) { USUAL = load('usual', null); return usual('No trains found for this trip. Try another date.'); }
  keep('usual', u); usual.d = null; tellUsual(); $('sheet').close(); show();
}
function usualTap(k) {
  const u = usual.d; if (k === 'use') { u.t = trip().map((x, i) => i > 3 && x?.me ? null : x); usual(); }
  else if (k[0] === 'd') { const d = +k[1]; u.days = u.days.includes(d) ? u.days.filter(x => x !== d) : [...u.days, d]; $('sb').querySelector(`[data-u=${k}]`).setAttribute('aria-pressed', u.days.includes(d)); }
  else if (k === 'each') { u.each = !u.each; $('sb').querySelector('[data-u=each]').setAttribute('aria-checked', u.each); }
  else if (k === 'off') { USUAL = null; usual.d = null; keep('usual', null); tellUsual(); $('sheet').close(); show(); }
  else if (k === 'save') { if (window.Phone?.usual && !Phone.canNotify()) { alerts.want = 'usual'; return Phone.askNotify(); } alerts.off = false; saveUsual(); }
}

// Planned work: what the MTA has announced for a date, for this trip or for every line
const secsOf = day => { const c = clock(); return Date.now() / 1000 - c.s + (Date.parse(day) - Date.parse(c.day)) / 1000; };
const onDay = (a, day) => { const x = secsOf(day), from = x + 5 * 3600, to = x + 27 * 3600; return a.plan && a.kind !== 'Station Notice' && (!a.on.length || a.on.some(([p, q]) => p < to && q > from)); };
const niceDay = d => new Date(d + 'T12:00').toLocaleDateString(Lang.loc, { weekday: 'long', month: 'long', day: 'numeric' });
const allNews = () => [...live?.alerts || [], ...live?.lirrNews || [], ...live?.mnrNews || []];
// Planned work on the way that is on the screen, at the same hour of that day
function worksFor(day, s = when().s) {
  const k = [day, S.from, S.to, Math.floor(s / 1800), live?.at.alerts, live?.alerts.length].join('|'); if (worksFor.k === k) return worksFor.v;
  const j = day > T.meta.to || S.from === S.to ? null : base.journeys(day, S.from, S.to, s, 1)[0], g = j ? j.legs.filter(l => l.trip) : [], x = secsOf(day);
  const v = { j, l: allNews().filter(a => onDay(a, day) && !Watch.QUIET.test(a.kind) && (!a.on.length || a.on.some(([p, q]) => p < x + s + 10800 && q > x + s - 10800)) && g.some(l => Watch.hits(a, Watch.leg(l)))) }; worksFor.k = k; return worksFor.v = v;
}
const weekend = () => { const c = clock(), d = dow(c.day); return d === 0 ? [c.day] : [Timetable.shift(c.day, 6 - d), Timetable.shift(c.day, 7 - d)]; };
async function works(day) {
  const w = weekend(), c = clock(); works.day = day ||= works.day && works.day >= c.day ? works.day : w[0];
  const paint = () => {
    const off = !canLive ? 'This page cannot read the notices. They show in the Android app and on the website.' : navigator.onLine === false ? 'Planned work needs internet.' : !live.alerts.length ? 'Loading the notices…' : '', next = Timetable.shift(w[0], dow(w[0]) ? 7 : 6), days = [...new Set([c.day, Timetable.shift(c.day, 1), ...w, next, Timetable.shift(next, 1)])].sort();
    let h = `<div class="chips wd">${days.map(d => `<button data-wd="${d}"${d === day ? ' aria-current="true"' : ''}>${d === c.day ? 'Today' : new Date(d + 'T12:00').toLocaleDateString(Lang.loc, { weekday: 'short', month: 'short', day: 'numeric' })}</button>`).join('')}</div><label class="wk">Another date<input type="date" id="wday" value="${day}" min="${c.day}" max="${T.meta.to}"></label>`;
    if (off) h += `<p class="msg">${off}</p>`;
    else {
      const t = worksFor(day), rest = allNews().filter(a => onDay(a, day) && !t.l.includes(a) && !Watch.QUIET.test(a.kind)), quiet = allNews().filter(a => onDay(a, day) && Watch.QUIET.test(a.kind)), by = l => [...l].sort((a, b) => (a.routes[0] || '').localeCompare(b.routes[0] || ''));
      const lines = [...new Set(t.l.flatMap(a => t.j.legs.filter(l => l.trip && Watch.hits(a, Watch.leg(l))).map(l => l.r)))];
      h += `<h3 class="grp">Your trip on ${niceDay(day)}</h3><p class="msg"><b data-raw>${esc(tripName(trip()))}</b><br>${!t.j ? 'No trains found for this trip.' : t.l.length ? t.l.length === 1 ? '1 planned change on this trip.' : `${t.l.length} planned changes on this trip.` : 'No planned changes found for this trip.'}</p>` + each_(t.l) + (lines.length ? `<div class="more">${lines.map(r => `<button data-shun="${r}">Find a way without the ${esc(nameR(r))}</button>`).join('')}</div><div id="wnew"></div>` : '') +
        `<h3 class="grp">All other lines</h3>${rest.length ? each_(by(rest)) : '<p class="msg">No other planned changes found for this day.</p>'}${quiet.length ? `<details><summary>${quiet.length === 1 ? '1 smaller notice' : `${quiet.length} smaller notices`}</summary>${each_(by(quiet))}</details>` : ''}`;
    }
    h += `<p class="fine"><span>These are the MTA's notices for the subway, LIRR and Metro-North. It can add more until the day itself, and the times in this app do not include them.</span> <a class="ext" href="https://www.panynj.gov/path/en/planned-service-changes.html" target="_blank" rel="noopener">PATH planned changes</a></p>`;
    const y = $('sb').scrollTop; sheet('Planned changes', h); $('sb').scrollTop = works.keep ? y : 0; const on = $('sb').querySelector('.wd [aria-current]'); if (on) on.parentElement.scrollLeft = on.offsetLeft - on.parentElement.offsetLeft - 16; $('wday').onchange = e => e.target.value && works(e.target.value);
  };
  paint(); if (canLive && navigator.onLine !== false) { await live.refresh(new Set([...T.places[S.from].routes, ...T.places[S.to].routes, 'lrR1', 'mnR1'])); if ($('sheet').open && $('wday')) { works.keep = true; paint(); works.keep = false; } }
}
const each_ = l => l.map(a => `<details class="al plan"><summary data-raw><span>${signs(a.head)}</span></summary><p data-raw>${a.when ? `<b>${esc(a.when)}</b><br>` : ''}${signs(a.text) || ''}</p></details>`).join('');
// The same trip on that day, kept away from a line with work on it
function without(r) {
  const s = when().s, day = works.day; let j = null; Timetable.shun = same_(r); try { j = base.plan(day, S.from, S.to, s, null, 4, 240, true); } finally { Timetable.shun = null; }
  const el = $('wnew'); el.innerHTML = j ? `<div class="new"><p><b>Without the ${esc(nameR(r))}</b></p><p>${short(j)}. Arrives ${tm(j.arr)}.</p><button class="act wide" data-shunok="1">Show the steps</button></div>` : `<p class="msg">There is no other way without the ${esc(nameR(r))}.</p>`; without.j = j; el.scrollIntoView({ block: 'center' });
}
function shunSteps() { const j = without.j; S.now = false; S.day = works.day; S.time = [Math.floor(j.dep / 3600) % 24, Math.floor(j.dep / 60) % 60].map(x => String(x).padStart(2, '0')).join(':'); early = false; $('sheet').close(); location.hash = 'trains'; trains(); open_([j], 0); }
// A line under the next train, from Wednesday on: this trip has work on it at the weekend
function worksNote() {
  if (!S.now || !live?.alerts.length || early || S.fromAt?.me || S.toAt?.me) return ''; const d = dow(clock().day); if (d && d < 3) return '';
  const n = weekend().map(x => [x, worksFor.memo?.[x + S.from + S.to + live.at.alerts] ?? ((worksFor.memo ||= {})[x + S.from + S.to + live.at.alerts] = worksFor(x, 13 * 3600).l.length)]).find(x => x[1]); return n ? `<button class="al plan wn" data-act="works" data-d="${n[0]}"><b>Planned work this weekend</b> <span>${n[1] === 1 ? '1 change on this trip' : `${n[1]} changes on this trip`}</span></button>` : '';
}

// Feedback: words the rider types, sent only when they tap Send. Off until server.json says "feedback": true.
function feedback(note = '') {
  const t = feedback.t || '', k = feedback.k || 'bug';
  sheet('Send feedback', `${note ? `<p class="msg" role="status">${note}</p>` : ''}<p>Tell Deepak what went wrong, or what you wish the app did.</p><div class="ch" role="group">${[['bug', 'Something is wrong'], ['idea', 'An idea'], ['other', 'Something else']].map(([v, n]) => `<button data-fk="${v}" aria-pressed="${v === k}">${n}</button>`).join('')}</div>
<label class="fb"><span>Your message</span><textarea id="ftext" rows="6" maxlength="1500" placeholder="Which trip or screen was it?">${esc(t)}</textarea></label><div class="more"><button class="go" data-fk="send"${feedback.on ? ' disabled' : ''}>${feedback.on ? 'Sending…' : 'Send'}</button></div>
<p class="fine"><span>Your message goes to the developer with the app version, the kind of phone and the language. Your name, account and location are not sent, so please do not write private things. It is deleted after 180 days.</span></p>`);
  $('ftext').oninput = e => { feedback.t = e.target.value; };
}
async function sendFeedback() {
  const text = (feedback.t || '').trim(); if (text.length < 4) return feedback('Write a few words first.'); if (feedback.on) return; if (navigator.onLine === false) return feedback('This needs internet. Your message stays here until you send it.');
  feedback.on = true; feedback();
  try {
    const r = await fetch(SERVER + '/feedback', { method: 'POST', body: JSON.stringify({ kind: feedback.k || 'bug', text, app: VERSION + (APP ? ' Android' : IOS ? ' iPhone' : ' web'), lang: Lang.now }), signal: AbortSignal.timeout(12000) });
    feedback.on = false; if (r.status === 429) return feedback('That is many messages in a short time. Try again in an hour.'); if (!r.ok) throw Error(r.status);
    feedback.t = ''; sheet('Send feedback', '<p class="msg" role="status"><b>Thank you.</b> Your message was sent.</p><div class="more"><button data-fk="done">Close</button></div>');
  } catch { feedback.on = false; feedback('This could not be sent. Check your internet and try again.'); }
}
function planTap(k) { if (k === 'wrong') return wrong(); if (/^(under|onway|stop)$/.test(k) && !ride && !trains.opts?.[0]) return at__('trains', () => { if (trains.opts?.[0]) planTap(k); }); if (k === 'stop') return shopStop(); if (k === 'meet') return void meet(); if (k === 'night') return nightWay(); if (k === 'new') return newbie(); if (k === 'under') { planTap('onway'); $('ug')?.scrollIntoView({ block: 'start' }); return; } if (k === 'usual') { usual.d = null; usual(); } else if (k === 'works') works(); else if (k === 'feedback') feedback(); else if (k === 'air') airport(); else if (k === 'wc') toilets(); else if (k === 'week') fares_(); else if (k === 'onway') { if (ride) rideSheet(); else startRide(trains.opts[0]); $('sb').querySelector('[data-sh]')?.scrollIntoView({ block: 'center' }); } }
document.addEventListener('click', e => {
  const d = e.target.closest?.('[data-pa],[data-u],[data-wd],[data-shun],[data-shunok],[data-fk],[data-us]')?.dataset; if (!d || !T) return;
  if (d.pa) planTap(d.pa); else if (d.u) usualTap(d.u); else if (d.wd) works(d.wd); else if (d.shun) without(d.shun); else if (d.shunok) shunSteps(); else if (d.us) openUsual(+d.us);
  else if (d.fk === 'send') sendFeedback(); else if (d.fk === 'done') $('sheet').close(); else if (d.fk) { feedback.k = d.fk; feedback(); }
});
// Version 13: toilets, airports, what a week costs, and a shared trip
let TOILETS = null; const loadToilets = () => loadToilets.on ||= fetch('toilets.json').then(r => r.json()).then(d => { TOILETS = d; if (!$('v-stations').hidden && !$('sheet').open) board(); }).catch(() => { loadToilets.on = null; });
const hourName = m => tm((m % 1440) * 60);
// Is it open at a moment (minutes after midnight)? null: nobody publishes the hours
const wcOpen = (h, m) => h === 'sub' ? m >= 420 && m < 1140 && !(m >= 720 && m < 780) : h ? m >= h[0] && m < h[1] || m + 1440 < h[1] : null;
const wcHours = h => h === 'sub' ? 'Open 7 am to 7 pm. Closed noon to 1 pm for cleaning.' : h ? `Open ${hourName(h[0])} to ${hourName(h[1])}.` : 'The hours are not published.';
const wcAt = id => TOILETS ? T.places[id].stops.filter(s => TOILETS[s]).map(s => [s, ...TOILETS[s]]) : [];
const wcState = h => { const o = wcOpen(h, clock().s / 60); return o === null ? '' : o ? '<b class="ok_">Open now</b>' : '<b class="no_">Closed now</b>'; };
function wcLine(id) {
  if (!TOILETS) { loadToilets(); return ''; } const l = wcAt(id); if (!l.length) return '';
  return `<details class="acc y wc"><summary><span>Toilet in this station</span>${wcState(l[0][2])}</summary><ul>${l.map(([, at, h]) => `<li>${h === 'sub' ? '<b>Enter at</b> ' : ''}<span${h === 'sub' ? ' data-raw' : ''}>${esc(at)}</span><small>${wcHours(h)}</small></li>`).join('')}</ul></details>`;
}
// Toilets near you: station toilets and public ones in one list, the closest that should be open first. Where you are is only compared here on the phone.
// "It is closed" and "I cannot find it" count on this phone at once, and for others when a second person says the same (if the server knows toilets).
let WCS = null, wcMine = load('wc-mine', {}), WC_ON = !!SERVER && load('wcrep', false); const WC = { step: false, free: false, baby: false, id: null, say: '' };
const loadWcs = () => loadWcs.on ||= Promise.all([fetch('restrooms.json').then(r => r.json()), loadToilets()]).then(([l]) => {
  if (!TOILETS) throw 0; const seen = new Set();
  WCS = [...l.map(Toilet.read), ...Object.entries(TOILETS).filter(([s]) => T.stops[s]).map(([s, [w, h]]) => ({ id: 's' + s, st: s, y: T.stops[s].y, x: T.stops[s].x, n: T.stops[s].n, w, h: Toilet.hours(h), k: '', lv: 0, sub: h === 'sub' }))].filter((t, _, l) => !(t.sub && l.some(o => o.k.includes('o') && metres(o, t) < 150)) && !seen.has(t.id) && seen.add(t.id));
}).catch(() => { loadWcs.on = null; loadToilets.on = TOILETS ? loadToilets.on : null; });
const WCSAY = { wcshut: 'shut', wcgone: 'gone' }, wcSays = id => WCSAY[REPS.find(r => r.place === id && WCSAY[r.kind] && Date.now() - r.at < 720 * 6e4)?.kind] || null;
const wcDay = () => (new Date(clock().day + 'T12:00:00Z').getUTCDay() + 6) % 7, DAY7 = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const wcTell = (s, t) => t?.own ? `<b class="no_">${t.own === 'shut' ? 'You found it closed' : 'You could not find it'}</b>` : t?.said ? `<b class="no_">${t.said === 'shut' ? 'Riders say it is closed' : 'Riders say it is not there'}</b>` : s.open === null ? `<b class="un_">${s.why === 'holiday' ? 'It may be closed: today is a holiday' : s.why === 'late' ? 'It may still be open: it closes later in warm months' : 'Hours not known'}</b>` : s.why ? `<b class="no_">${s.why === 'out' ? 'Closed for now, says the city' : 'Probably closed for the winter'}</b>` : s.open ? s.till == null ? '<b class="ok_">Should be open, day and night</b>' : `<b class="ok_">Should be open until ${hourName(s.till)}</b>` : `<b class="no_">${s.day === 0 ? `Closed now. Opens at ${hourName(s.from)}` : s.day === 1 ? `Closed now. Opens tomorrow at ${hourName(s.from)}` : 'Closed now'}</b>`;
const wcTags = t => [t.k.includes('c') && 'For customers', t.k.includes('f') && 'Costs money', t.k.includes('s') && 'Step-free', t.k.includes('b') && 'Changing table', t.k.includes('p') && 'Portable toilet', t.k.includes('y') && 'Not all year', t.k.includes('k') && 'Ask for the key', t.k.includes('o') && 'No fare needed', t.k.includes('q') && 'Inside a building, open to all', t.k.includes('a') && 'Maybe behind security'].filter(Boolean).map(x => `<i>${x}</i>`).join('');
const wcRaw = t => t.n === 'Public toilet' ? '' : ' data-raw';
const wcFloor = t => t.lv > 0 ? `<small>Floor ${t.lv + 1}</small>` : t.lv < 0 ? '<small>Below the street</small>' : '';
const wcAt_ = t => t.sub ? `<small>In the station. Enter at <span data-raw>${esc(t.w)}</span></small>` : t.w ? `<small><span${t.st ? '' : ' data-raw'}>${esc(t.w)}</span></small>` : '';
const wcWeek = h => { if (h === 24) return '<p>Open day and night.</p>'; if (!h) return '<p>Nobody publishes the hours of this one.</p>'; const day = d => h.filter(l => l[0] >> d & 1).map(l => `${hourName(l[1])} – ${hourName(l[2])}`).join(', '), all = DAY7.map((_, d) => day(d)); return all.every(x => x === all[0]) ? `<p><span>Every day</span>: <span data-raw>${all[0]}</span></p>` : `<ul class="wh">${all.map((x, d) => `<li${d === wcDay() ? ' aria-current="date"' : ''}><span>${DAY7[d]}</span> <span${x ? ' data-raw' : ''}>${x || 'Closed'}</span></li>`).join('')}</ul>`; };
const wcSort = me => Toilet.sort(WCS, me, { ...WC, day: wcDay(), m: clock().s / 60, date: clock().day, mine: wcMine, says: wcSays, secs: Guide.secs });
const wcRow = t => `<button class="near wcn" data-wcg="${t.id}"><b${wcRaw(t)}>${esc(t.n)}</b><span>${t.min} min walk</span>${wcAt_(t)}${wcFloor(t)}<small>${wcTell(t.s, t)}</small>${wcTags(t) ? `<small class="wt">${wcTags(t)}</small>` : ''}</button>`;
function toilets(at) {
  compass(true); prime(); awake(true); watchMe(true); Object.assign(G, { on: 'wc', said: new Set(), key: '', rot: null, back: null, list: [], e: null, drawn: '', near: false }); Object.assign(WC, { id: null, say: '', at: null, all: false }); if (at?.y) fix ||= { y: at.y, x: at.x, acc: 0, course: null, t: Date.now() };
  sheet('Toilets near you', '<div id="wl"><p class="load">Finding you…</p></div>'); loadStreets().then(tick); loadReps(); loadWcs().then(() => { if (!WCS && $('wl')) $('wl').innerHTML = '<p class="msg">This could not be loaded. Try again with internet.</p>'; tick(); }); tick();
}
function wcNow() {
  const el = $('wl'); if (!el || !WCS) return; let me = fresh(120), from = '';
  // Without a position the list starts at the station on the first screen, and says so
  if (!me) { if (!watchMe.err) return; me = S.fromAt && !S.fromAt.me ? S.fromAt : middle(S.from); from = S.fromAs || plain(S.from); }
  if (WC.id) return wcGo(WCS.find(t => t.id === WC.id), from ? null : me);
  const k = ['l', Math.round(me.y * 3000), Math.round(me.x * 2300), Math.floor(clock().s / 60), WC.step, WC.free, WC.baby, WC.all, REPS.t, from, watchMe.err].join(); if (G.key === k) return; const same = G.key.startsWith('l'), old = same && el.querySelector('details.wd')?.open, foc = same && el.contains(document.activeElement) ? document.activeElement.dataset : null; G.key = k;
  const { go, shut } = wcSort(me), b = Toilet.best(go), rest = go.filter(t => t !== b), chip = (x, t) => `<button data-wcf="${x}" aria-pressed="${WC[x]}">${t}</button>`;
  el.innerHTML = `${from ? `<p class="msg"><b>I cannot see where you are.</b> ${watchMe.err === 1 ? noPlace() : 'Go outside or near a window. Underground there is no signal for this.'}</p><p>The nearest first, from ${esc(from)}.</p>` : ''}<div class="wf" role="group" aria-label="Show only">${chip('step', 'Step-free')}${chip('free', 'No purchase')}${chip('baby', 'Changing table')}</div>`
    + (b ? `<div class="gv ${b.s.open ? 'good' : 'next'} wb"><small>${b.s.open ? 'The nearest that should be open' : 'The nearest one'}</small><b${wcRaw(b)}>${esc(b.n)}</b><span>${b.min} min walk</span>${wcAt_(b)}${wcFloor(b)}<small>${wcTell(b.s, b)}</small>${wcTags(b) ? `<small class="wt">${wcTags(b)}</small>` : ''}<button class="go_" data-wcg="${b.id}">Take me there</button></div>` : `<p class="msg">${WC.step || WC.free || WC.baby ? 'None within 3 miles with these choices.' : shut.length ? 'All the toilets near you are closed now.' : 'The app knows no toilet within 3 miles.'}</p>`)
    + (rest.length ? `<h3 class="grp">Others near you</h3>${rest.slice(0, WC.all ? 40 : 8).map(wcRow).join('')}${rest.length > 8 && !WC.all ? '<button class="act wide" data-wcf="all">Show more</button>' : ''}` : '')
    + (shut.length ? `<details class="wd"${old || !b ? ' open' : ''}><summary>Closed now or not found</summary>${shut.slice(0, 12).map(wcRow).join('')}</details>` : '')
    + '<p class="fine"><span>Hours come from the city, the MTA and OpenStreetMap. A toilet can still be closed. Where you are stays on this phone.</span></p>';
  if (foc) { const f = [...el.querySelectorAll('button')].find(x => foc.wcg ? x.dataset.wcg === foc.wcg : foc.wcf && x.dataset.wcf === foc.wcf); f?.focus({ preventScroll: true }); }
}
// One toilet: the arrow, the corner it is at, its hours, and what to say when it is not as promised
function wcGo(t, me) {
  const el = $('wl'); if (!t) { WC.id = null; return; } const day = wcDay(), now = clock().s / 60, s = Toilet.at(t, day, now, clock().day), own = Toilet.own(wcMine, t.id, Date.now()), said = own ? null : wcSays(t.id), at = me || middle(S.from), bad = own || said || s.open === false;
  const next = bad ? Toilet.best(wcSort(t).go.filter(x => x.id !== t.id)) : null, k = ['g', t.id, Math.floor(now), own, said, WC.say, !!STREETS, !!me, next?.id].join();
  if (G.key !== k) {
    const same = G.key.startsWith('g,' + t.id), foc = same && el.contains(document.activeElement) ? [...el.querySelectorAll('button,a')].indexOf(document.activeElement) : -1; G.key = k; G.drawn = ''; if (!same) G.rot = null; const c = STREETS ? crossing(t.y, t.x) : [];
    el.innerHTML = `<button class="act wide wbk" data-wcg="">All toilets</button><div class="wh_"><h3${wcRaw(t)}>${esc(t.n)}</h3>${wcAt_(t)}${wcFloor(t)}${c.length ? `<small>${c.length > 1 ? `Near ${esc(c[0])} and ${esc(c[1])}` : `Near ${esc(c[0])}`}</small>` : ''}<p>${wcTell(s, { own, said })}</p>${wcTags(t) ? `<p class="wt">${wcTags(t)}</p>` : ''}</div>`
      + (next ? `<div class="gv next"><small>Try this one instead</small><b${wcRaw(next)}>${esc(next.n)}</b><span>${next.min} min walk</span><small>${wcTell(next.s, next)}</small><button class="go_" data-wcg="${next.id}">Take me there</button></div>` : '')
      + `<div class="aim"${me ? '' : ' hidden'}><div class="dial" id="dial"><svg viewBox="-50 -50 100 100" aria-hidden="true"><path id="arrow" d="M0-34 22 26 0 14-22 26Z"/></svg></div><div><b id="gd"></b><span id="gw"></span></div></div><div id="gm"></div>`
      + (t.st ? '<p class="msg">The arrow goes to the middle of the station. The toilet may be behind the gates, and then you pay a fare to reach it.</p>' : t.k.includes('d') ? '' : '<p class="msg">The arrow goes to the address, not to the door. Ask inside if you do not see a sign.</p>')
      + `<p class="lk"><a class="ext" href="${photo(t)}" target="_blank" rel="noopener">Street photo</a><a class="ext" href="https://www.google.com/maps/dir/?api=1&amp;destination=${t.y.toFixed(5)},${t.x.toFixed(5)}&amp;travelmode=walking" target="_blank" rel="noopener">Google Maps</a></p>`
      + `<h3 class="grp">What did you find?</h3><div class="ch wq"><button data-wcr="shut" aria-pressed="${own === 'shut'}">It is closed</button><button data-wcr="gone" aria-pressed="${own === 'gone'}">I cannot find it</button><button data-wcr="ok">It is open now</button></div>${WC.say ? `<p class="msg" role="status">${WC.say}</p>` : ''}<p class="fine"><span>${WC_ON ? 'Others see it when two people say the same. Only the toilet and your answer are sent, not your name or location.' : 'Your answer stays on this phone, and the app will not send you there again for now.'}</span></p>`
      + `<h3 class="grp">Opening hours</h3>${wcWeek(t.h)}${t.k.includes('l') ? '<p class="fine"><span>These are the winter hours. In warm months it closes later.</span></p>' : ''}`;
    if (foc >= 0) el.querySelectorAll('button,a')[foc]?.focus({ preventScroll: true });
  }
  if (!me) return; const m = metres(me, t); G.e = t; G.near = m < Math.min(40, Math.max(18, me.acc * .7)); G.back = Guide.bearing(me, t); G.list = WCS.filter(x => x !== t && metres(x, t) < 1200 && !Toilet.own(wcMine, x.id, Date.now())); $('gd').textContent = G.near ? 'You are here' : Guide.far(m); point(); chart(me, t);
}
async function wcReport(what) {
  const t = WCS.find(x => x.id === WC.id); if (!t || wcReport.on) return; const old = wcMine[t.id]?.[0]; if (what === 'ok') delete wcMine[t.id]; else wcMine[t.id] = [what, Date.now()];
  for (const id in wcMine) if (!Toilet.own(wcMine, id, Date.now())) delete wcMine[id]; keep('wc-mine', wcMine); const thanks = what === 'ok' ? 'Thank you.' : 'Thank you. The app will not send you there again for now.', done = x => { WC.say = x; if (WC.id === t.id) tick(); }; done(thanks);
  const me = fresh(300), key = 'wc' + what + '|' + t.id; mine_ = mine_.filter(x => Date.now() - x[1] < 9e5); if (!WC_ON || !me || metres(me, t) > 400 || mine_.some(x => x[0] === key)) return;
  wcReport.on = true; try {
    // "It is open" speaks against what this phone or others said before
    const say = what === 'ok' ? [...new Set([old, wcSays(t.id)].filter(Boolean))].map(k => [k, true]) : [[what, false]];
    for (const [k, over] of say) { const r = await fetch(SERVER + '/report', { method: 'POST', body: JSON.stringify({ place: t.id, kind: 'wc' + k, over }), signal: AbortSignal.timeout(10000) }); if (!r.ok) throw Error(r.status); }
    if (say.length) { mine_.push([key, Date.now()]); keep('reported', mine_); loadReps(); if (what !== 'ok') done('Thank you. Others see it when a second person says the same.'); }
  } catch { done(thanks + ' It could not be sent to others.'); } finally { wcReport.on = false; }
}
document.addEventListener('click', e => {
  const d = e.target.closest?.('[data-wcg],[data-wcf],[data-wcr]')?.dataset; if (!d || !T || !WCS) return;
  if (d.wcr) return void wcReport(d.wcr); if (d.wcf) { WC[d.wcf] = !WC[d.wcf]; return tick(); }
  WC.id = d.wcg || null; WC.say = ''; G.drawn = ''; G.key = ''; G.back = null; $('sb').scrollTop = 0; tick(); $('wl')?.querySelector('button')?.focus({ preventScroll: true });
});

// The list is drawn again every few seconds. When nothing changed it is left alone, and otherwise the focus goes back to the same button, so a screen reader does not lose its place.
function paint(html) {
  const l = $('list'); if (paint.h === html && paint.e && paint.e === l.firstElementChild) return;
  const f = l.contains(document.activeElement) ? [...l.querySelectorAll('button,a,summary')].indexOf(document.activeElement) : -1; l.innerHTML = paint.h = html; paint.e = l.firstElementChild; if (f >= 0) l.querySelectorAll('button,a,summary')[f]?.focus({ preventScroll: true });
}
// Said by a screen reader once for each new trip, not at every redraw
function announce(k, t) { if (announce.k !== k) { announce.k = k; $('said').textContent = t; } }

// Airports. add: minutes from the last train or bus to the terminal, with a normal wait for the AirTrain. Fares and times read in December 2026.
const AIR = {
  JFK: { n: 'JFK', to: ['G06', 'H03', 'lr102'], add: 25, fee: 8.75, last: 'Take the AirTrain to your terminal', how: 'Follow the AirTrain signs. It stops at every terminal and takes 10 to 20 minutes with the wait. Pay $8.75 with the same card or phone at the gates.' },
  EWR: { n: 'Newark', to: ['nj37953'], add: 20, fee: 0, last: 'Take the AirTrain to your terminal', how: 'Follow the AirTrain signs. Use your train ticket at the gates: the AirTrain is already paid.' },
  LGA: { n: 'LaGuardia', t: { A: { y: 40.7726, x: -73.8855 }, B: { y: 40.7741, x: -73.8722 }, C: { y: 40.7698, x: -73.8627 } }, add: 5 },
};
let AIRP = load('air', { a: 'JFK', t: 'B', before: 120 }); const NJ_AIR = { nj107: 12.3, nj105: 17.25 };
const airOut = (day, t) => day >= '2027-01-15' && dow(day) % 6 && t > 5 * 3600 && t < 15 * 3600;
// The last trip that is there in time. by: seconds after midnight
function lastBy(day, a, b, by) { for (const back of [2, 4, 7]) { const l = T.journeys(day, a, b, Math.max(0, by - back * 3600), 80, by).filter(j => j.arr <= by); if (l.length) return l.reduce((x, y) => y.dep > x.dep || y.dep === x.dep && y.arr < x.arr ? y : x); } return null; }
function airWays(day, by) {
  const A0 = AIR[AIRP.a], walk = S.fromAt ? Math.max(1, Math.round(metres(S.fromAt, middle(S.from)) * 1.3 / 80)) * 60 : 0, out = [];
  if (A0.to) {
    for (const z of A0.to) { const c = T.stops[z].c, j = c === S.from ? null : lastBy(day, S.from, c, by - A0.add * 60 - (AIRP.a === 'EWR' && airOut(day, by) ? 900 : 0)); if (!j) continue; const f = T.fare(j, day), nj = j.legs.filter(l => l.trip && T.sys(l.r) === 'njt'), p = nj.length ? NJ_AIR[nj[0].from] : 0; if (nj.length) f.more = f.more.filter(x => x !== 'NJ Transit'); out.push({ j, z, leave: j.dep - walk, walk, f, sum: f.total + A0.fee + (p || 0), open: f.more.length || nj.length && !p, nj: p, rail: j.legs.some(l => l.trip && isRail(l.r)) }); }
    if (AIRP.a === 'JFK') { const sub = out.filter(x => !x.rail).sort((a, b) => b.leave - a.leave)[0], fast = out.filter(x => x.rail).sort((a, b) => b.leave - a.leave)[0]; return [sub, fast && (!sub || fast.leave > sub.leave + 480) ? fast : null].filter(Boolean); }
  }
  if (BUS && AIRP.a !== 'JFK') { MIX ||= new Mix(base, BUS); const z = A0.t ? A0.t[AIRP.t] : { y: 40.6905, x: -74.177 }, a = S.fromAt || { ...middle(S.from), stops: T.places[S.from].stops }, only = new Set(['sub', 'path']); let best = null;
    for (let k = 40; k <= 300 && !best; k += 10) for (const o of MIX.find(T, day, a, z, Math.max(0, by - k * 60), HOL(), only)) if (o.last.bus && o.end <= by - A0.add * 60 * !!A0.t && (!best || o.start > best.start)) best = { ...o, a, b: z }; if (best) out.push({ mix: best, leave: best.start }); }
  return out;
}
function airport() {
  if (!BUS) loadBus().then(() => $('airr') && airport()); const c = clock(), p = AIRP; p.at ||= '17:00'; if (!(p.day >= c.day)) p.day = hhmm(p.at) * 60 - p.before * 60 - 7200 > c.s ? c.day : Timetable.shift(c.day, 1); keep('air', p); const L = AIR[p.a], fly = hhmm(p.at) * 60, name = `${L.n}${L.t ? ` Terminal ${p.t}` : ''}`; let day = p.day, by = fly - p.before * 60; if (by < 5400) { day = Timetable.shift(day, -1); by += 86400; }
  const ways = day < c.day || day > T.meta.to ? [] : airWays(day, by), late_ = day === c.day, y = $('sb').scrollTop, open_ = $('airr') && $('sheet').open;
  const way1 = (o, i) => {
    let h, bill, st; if (o.mix) { h = [mixBadges(o.mix)]; bill = mixBill(o.mix) + '.'; st = airSteps(o); } else { h = o.j.legs.filter(l => l.trip).map(l => badge(l.r)); const ride = [[o.f.path, 'PATH'], [o.f.subway, 'subway'], [o.f.lirr, 'LIRR'], [o.f.mnr, 'Metro-North'], [o.nj, 'NJ Transit with AirTrain'], [L.fee, 'AirTrain']].filter(x => x[0]); bill = ride.map(([v, n]) => `${n} ${money(v)}`).join(' + ') + (o.open ? ' + your NJ Transit ticket (price not in this app)' : '') + (ride.length > 1 && !o.open ? `. ${money(o.sum)} in all.` : '.'); st = airSteps(o); }
    const gone = late_ && o.leave < c.s; return `<div class="card air"><p class="${gone ? 'no_' : ''}"><small>${gone ? 'You should have left at' : 'Leave by'}</small><b class="big_">${tm(o.leave)}</b></p><p>${h.join('')}</p><p>Fare: ${bill}</p><details><summary>Show the steps</summary>${st}</details></div>`;
  };
  const note = p.a === 'LGA' ? p.t === 'A' ? 'The free Q70 bus does not stop at Terminal A.' : 'The Q70 bus is free. Get on at any door.' : p.a === 'EWR' ? `The Newark AirTrain is being replaced. On some weekdays buses run instead, so check before you go${ways.length && airOut(day, by) ? '. This plan has 15 more minutes for that' : ''}.` : 'Look at your ticket for the terminal. The AirTrain stops at all of them.';
  sheet('Go to the airport', `<div class="ch a3" role="group" aria-label="Airport">${Object.entries(AIR).map(([k, v]) => `<button data-air="${k}" aria-pressed="${k === p.a}">${v.n}</button>`).join('')}</div>${L.t ? `<div class="ch a3" role="group" aria-label="Terminal">${Object.keys(L.t).map(k => `<button data-airt="${k}" aria-pressed="${k === p.t}">Terminal ${k}</button>`).join('')}</div>` : ''}
<label class="wk">Flight date<input type="date" id="aday" value="${p.day}" min="${c.day}" max="${T.meta.to}"></label><label class="wk">Flight time<input type="time" id="atime" value="${p.at}"></label><label class="wk">Be at the airport before the flight<select id="abef">${[[90, '1 h 30 min'], [120, '2 hours'], [150, '2 h 30 min'], [180, '3 hours'], [240, '4 hours']].map(([v, n]) => `<option value="${v}"${v === p.before ? ' selected' : ''}>${n}</option>`).join('')}</select></label>
<div id="airr"><p class="msg"><b>${esc(S.fromAt?.me ? Lang.tr('My location') : S.fromAs || plain(S.from))} → ${name}</b><br>There by ${tm(by % 86400)}.</p>${ways.length ? ways.map(way1).join('') : `<p class="msg">${!BUS && p.a !== 'JFK' ? 'Loading the buses…' : 'No way found that arrives in time.'}</p>`}</div><p class="msg">${note}</p>
<p class="fine"><span>To start somewhere else, change From on the first screen. Airlines often ask for 2 hours, and 3 for a flight to another country. Take an earlier train if you have bags.</span> <a class="ext" href="${{ JFK: 'https://www.jfkairport.com', EWR: 'https://www.newarkairport.com', LGA: 'https://www.laguardiaairport.com' }[p.a]}" target="_blank" rel="noopener">Airport website</a></p>`); $('sb').scrollTop = open_ ? y : 0;
  $('aday').onchange = e => { if (e.target.value) { p.day = e.target.value; airport(); } }; $('atime').onchange = e => { if (e.target.value) { p.at = e.target.value; airport(); } }; $('abef').onchange = e => { p.before = +e.target.value; airport(); };
}
function airSteps(o) {
  const st = l => l.map((s, i) => `<div class="step"><i>${i + 1}</i><div><h3>${s.t}</h3><p>${s.d}</p>${s.leg ? `<details><summary>All stops</summary>${legHTML(s.leg)}</details>` : ''}</div></div>`).join('');
  if (o.mix) return mixSteps(o.mix, AIRP.a === 'LGA' ? `Terminal ${AIRP.t}` : 'the terminal'); const l = o.walk ? [{ t: `Walk to ${stop(o.j.legs[0].from)}`, d: `About ${Math.round(o.walk / 60)} min.<br>${guide(S.fromAt, T.stops[o.j.legs[0].from])}` }] : []; l.push(...steps(o.j, true), { t: AIR[AIRP.a].last, d: AIR[AIRP.a].how }); return st(l);
}

// What a week costs. Prices from 3 January 2027 (panynj.gov/path fares) and the MTA's 7-day cap.
const PRICE = { path: { one: 3.5, many: 3.35, half: 1.75, week: 46.25, month: 142 }, mta: { one: 3, half: 1.5, cap: 35, half_cap: 17.5 } };
function fares_(o = fares_.o) {
  if (!o) { o = { p: 10, m: 10, half: false }; if (USUAL) { const r = usualRuns(); o.p = r.filter(x => x.g.some(g => T.sys(g.r) === 'path')).length; o.m = r.filter(x => x.g.some(g => T.sys(g.r) === 'sub' && g.r !== 'SI')).length; if (!o.p && !o.m) o.p = o.m = 10; } } fares_.o = o;
  const P = PRICE.path, M = PRICE.mta, w = [];
  if (o.p) { w.push(o.half ? { n: 'Reduced fare', c: o.p * P.half, s: 'For 65 and over, or a disability, with the PATH reduced fare card.' } : { n: 'Pay each ride', c: o.p * P.one, s: 'Tap a bank card or phone, $3.50 a ride.' }); w.push({ n: '10, 20 or 40 trips', c: o.p * P.many, s: 'On a TAPP card, $3.35 a ride.' }, { n: '7-day pass', c: P.week, s: '$46.25, any number of rides.' }, { n: '30-day pass', c: P.month * 7 / 30, s: '$142 for 30 days, any number of rides.' }); w.sort((a, b) => a.c - b.c); }
  const one = o.half ? M.half : M.one, cap = o.half ? M.half_cap : M.cap, sub = Math.min(o.m * one, cap), all = (w[0]?.c || 0) + sub, row = (n, k, v) => `<div class="wk cnt"><span id="c_${k}">${n}</span><span role="group" aria-labelledby="c_${k}"><button data-fh="${k}-" aria-label="Fewer"${v ? '' : ' disabled'}>−</button><b aria-live="polite">${v}</b><button data-fh="${k}+" aria-label="More">+</button></span></div>`;
  const y = $('sheet').open && $('fh') ? $('sb').scrollTop : 0; sheet('What a week costs', `<div id="fh"></div><p>Count each way as one ride. A change inside the subway, or from subway to bus, is not a new ride.</p>${row('PATH rides in a week', 'p', o.p)}${row('Subway and bus rides in a week', 'm', o.m)}<button class="res al_" data-fh="half" role="switch" aria-checked="${o.half}"><span><b>I have a reduced fare</b><small>65 and over, or a disability.</small></span><i></i></button>
<p class="msg"><b>The cheapest way: about ${money(all)} a week</b><br>About ${money(all * 30 / 7)} in 30 days.</p>${o.p ? `<h3 class="grp">PATH</h3><div class="rows fr">${w.map((x, i) => `<div${i ? '' : ' class="best"'}><b>${x.n}${i ? '' : ' <em>Cheapest</em>'}<small>${x.s}</small></b><span>${money(x.c)} a week</span></div>`).join('')}</div>` : ''}${o.m ? `<h3 class="grp">Subway and bus</h3><div class="rows fr"><div class="best"><b>Tap the same card or phone each time<small>${o.m * one >= cap ? `After ${money(cap)} in 7 days the rest is free. You save ${money(o.m * one - cap)}.` : `After ${money(cap)} in 7 days the rest is free. You reach that with ${Math.ceil(cap / one)} rides.`}</small></b><span>${money(sub)} a week</span></div></div>` : ''}
<p class="fine"><span>PATH prices from 3 January 2027. PATH and the subway are paid apart. Express buses, LIRR, Metro-North and NJ Transit are not counted here.</span> <a class="ext" href="https://www.panynj.gov/path/en/fares.html" target="_blank" rel="noopener">PATH fares</a> <a class="ext" href="https://www.mta.info/fares-tolls" target="_blank" rel="noopener">MTA fares</a></p>`); $('sb').scrollTop = y;
}
function fareTap(k) { const o = fares_.o; if (k === 'half') o.half = !o.half; else o[k[0]] = Math.max(0, Math.min(60, o[k[0]] + (k[1] === '+' ? 1 : -1))); fares_(o); $('sb').querySelector(`[data-fh="${k}"]`)?.focus({ preventScroll: true }); }

// I'm on my way. A link that family can open while this trip runs. The trip is locked on this phone (AES-GCM) and the key is only in the link,
// after the #, which browsers never send. So the server holds something it cannot read. No position is sent: stations and times only.
let TRIPS_ON = !!SERVER && load('trips', false); const b64 = b => url64(b), un64 = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
const rand = n => b64(crypto.getRandomValues(new Uint8Array(n)));
const shareURL = () => `${SITE}follow.html#${ride.share.id}.${ride.share.key}`;
function shareBody(here) {
  const zero = Date.now() / 1000 - now_(ride.day), leg = l => ({ b: T.routes[l.r].b, y: T.sys(l.r), c: T.routes[l.r].c, f: T.stops[l.from].n, t: T.stops[l.to].n, d: Math.round(zero + l.dep), a: Math.round(zero + l.arr) });
  return { v: 1, to: ride.at?.me ? '' : ride.name, legs: trainsOf().map(leg), end: Math.round(zero + due() + (ride.tail || 0)), here: !!here };
}
// Sends only when a time or a train changed, or every four minutes. One at a time: a second call waits for the first
function sendShare() {
  const s = ride?.share; if (!s || !SERVER) return null; if (sendShare.on) return sendShare.on; const here = !!s.here, body = shareBody(here), now = Date.now(), k = JSON.stringify([body.to, body.here, body.legs.map(l => [l.b, l.f, l.t, Math.round(l.d / 60), Math.round(l.a / 60)])]); if (s.k === k && now - s.t < 240000 || s.bad && now - s.tried < 20000) return null; s.tried = now;
  return sendShare.on = pushShare(s, body, k, here).finally(() => { sendShare.on = null; if (G.on === 'ride') rideNow(true); });
}
async function pushShare(s, body, k, here) {
  const now = Date.now(); try {
    const iv = crypto.getRandomValues(new Uint8Array(12)), key = await crypto.subtle.importKey('raw', un64(s.key), 'AES-GCM', false, ['encrypt']), box = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, new TextEncoder().encode(JSON.stringify(body)))), all = new Uint8Array(12 + box.length); all.set(iv); all.set(box, 12);
    const minutes = here ? 60 : Math.max(60, Math.min(480, Math.ceil((body.end - now / 1000) / 60) + 90)), r = await fetch(`${SERVER}/trip/${s.id}`, { method: 'PUT', headers: { Authorization: 'Bearer ' + s.pen, 'Content-Type': 'application/json' }, body: JSON.stringify({ body: b64(all), minutes }), signal: AbortSignal.timeout(12000) });
    if (!r.ok) throw Error(r.status); if (ride?.share !== s) return; Object.assign(s, { k, t: now, bad: false }); keep('ride', ride);
  } catch { s.bad = true; }
}
async function startShare() {
  if (navigator.onLine === false) { startShare.note = 'This needs internet.'; return rideNow(true); } startShare.note = 'Making the link…'; ride.share = { id: rand(16), key: rand(16), pen: rand(32), t: 0 }; rideNow(true); await sendShare(); if (!ride?.share) return;
  if (ride.share.bad) { ride.share = null; startShare.note = 'The link could not be made. Check your internet and try again.'; keep('ride', ride); return rideNow(true); } startShare.note = ''; rideNow(true); sendLink();
}
async function sendLink() {
  const t = `${Lang.tr("I'm on my way")}. ${Lang.tr('Follow my trip here:')} ${shareURL()}`; if (window.Phone) return Phone.share(t); if (navigator.share) try { return await navigator.share({ text: t }); } catch (e) { if (e.name === 'AbortError') return; }
  try { await navigator.clipboard.writeText(t); startShare.note = 'Copied. Paste it into a message.'; } catch { startShare.note = shareURL(); } rideNow(true);
}
async function stopShare(quiet) {
  const s = ride?.share || stopShare.late; if (!s || !SERVER) return; if (ride) { ride.share = null; keep('ride', ride); } if (!quiet) { startShare.note = 'Sharing has stopped. The link no longer shows your trip.'; rideNow(true); }
  try { await fetch(`${SERVER}/trip/${s.id}`, { method: 'DELETE', headers: { Authorization: 'Bearer ' + s.pen }, signal: AbortSignal.timeout(12000), keepalive: true }); } catch { if (!quiet && ride) { startShare.note = 'There is no internet, so the link shows the old times until it ends by itself.'; rideNow(true); } }
}
function shareBox() {
  if (!TRIPS_ON || !ride) return ''; const s = ride.share, note = startShare.note ? `<p class="msg" role="status">${esc(startShare.note)}</p>` : '';
  return `<h3 class="grp">I'm on my way</h3>${note}` + (!s ? '<p>Family can follow this trip and see when you arrive. They see your stations and times, not where you are.</p><button class="act wide" data-sh="start">Share a link to this trip</button>' : `<p class="${s.bad ? 'dim' : 'ok'}">${s.bad ? 'The last change was not sent. It will try again.' : s.here ? 'They can see that you arrived.' : 'Your trip is being shared. Changes are sent while this app is open.'}</p><div class="two"><button data-sh="send">Send the link</button><button data-sh="stop">Stop sharing</button></div>${s.here ? '' : '<button class="act wide" data-sh="here">I have arrived</button>'}`);
}
document.addEventListener('click', e => {
  const d = e.target.closest?.('[data-mt],[data-nt],[data-ny],[data-ug],[data-wc],[data-air],[data-airt],[data-fh],[data-sh]')?.dataset; if (!d || !T) return;
  if (d.mt) meetTap(d.mt); else if (d.nt) nightTap(d.nt); else if (d.ny) newTap(d.ny, e.target); else if (d.ug) ugTap(+d.ug); else if (d.wc) toilets();
  else if (d.air) { AIRP.a = d.air; airport(); } else if (d.airt) { AIRP.t = d.airt; airport(); } else if (d.fh) fareTap(d.fh); else if (d.sh === 'start') startShare(); else if (d.sh === 'send') sendLink(); else if (d.sh === 'stop') stopShare(); else if (d.sh === 'here') { ride.share.here = true; ride.share.k = ''; ride.share.bad = false; rideNow(true); }
});
// Meet in the middle: two people say where they are, and the app finds stations that both reach at about the same time
let MEET = null; const LAND2 = new Set(['sub', 'path']);
const whoAt = p => p.at ? { ...p.at } : middle(p.id), whoSays = p => p.at?.me ? 'My location' : p.at ? p.at.label : p.as || plain(p.id);
const seedsOf = (p, t) => { const m = new Map(), add = (id, w) => { for (const s of T.places[id].stops) if (!(m.get(s) <= t + w)) m.set(s, t + w); }; if (p.at && A) for (const o of A.near(p.at, p.at.area, 4)) add(o.id, o.walk); else add(p.id, 0); return m; };
function meetAt(a, b, day, t) {
  const city = [a, b].every(p => ['sub', 'path'].includes(T.places[p.id].sys)), only = city ? LAND2 : Timetable.LAND, sides = [a, b].map(p => { const m = seedsOf(p, t), r = base.reach(day, m, only); return s => m.has(s) ? { t: m.get(s) } : r(s); });
  const all = []; for (const P of Object.values(T.places)) { if (P.sys === 'fry') continue; const best = sides.map(f => P.stops.map(s => [s, f(s)]).filter(x => x[1]).sort((x, y) => x[1].t - y[1].t)[0]); if (!best[0] || !best[1]) continue; const [x, y] = best.map(q => (q[1].t - t) / 60); all.push({ id: P.id, x, y, score: Math.max(x, y) + .3 * Math.min(x, y) + .5 * Math.abs(x - y) }); }
  all.sort((p, q) => p.score - q.score); const out = []; for (const o of all) { if (out.every(z => metres(middle(z.id), middle(o.id)) > 900)) out.push(o); if (out.length > 4) break; } return out;
}
async function meet() {
  if (!A) await addresses(); MEET ||= { a: { id: S.from, as: S.fromAs, at: S.fromAt }, b: null, at: '' }; const m = MEET, c = clock(), t = m.at ? hhmm(m.at) * 60 : c.s, late = m.at && t < c.s, day = late ? Timetable.shift(c.day, 1) : c.day, l = m.b ? meetAt(m.a, m.b, day, t) : [];
  const who = (k, p, t_) => `<button class="res mt" data-mt="${k}"><span><small>${t_}</small><b>${p ? esc(whoSays(p)) : 'Choose a station or an address'}</b></span></button>`, near = id => { const p = places.filter(x => T.stops[x.s].c === id).map(x => x.n); return p.length ? `<p>Near ${esc(p.slice(0, 2).join(', '))}</p>` : ''; };
  sheet('Meet in the middle', `<p>Two people, two places. The app finds stations that both reach at about the same time.</p>${who('a', m.a, 'You start from')}${who('b', m.b, 'The other person starts from')}<label class="wk">You both leave at<input type="time" id="mtime" value="${m.at || `${String(Math.floor(c.s / 3600)).padStart(2, '0')}:${String(Math.floor(c.s / 60) % 60).padStart(2, '0')}`}"></label>${late ? '<p class="msg">That is tomorrow.</p>' : ''}` + (m.b ? l.length ? l.map((o, i) => `<div class="card air me2"><h3>${pn(o.id)}</h3><p>${badges(T.places[o.id].routes)}</p>${near(o.id)}<p><b>You: ${Math.round(o.x)} min</b><br><b>The other person: ${Math.round(o.y)} min</b></p><div class="two"><button data-mt="go${i}">Show my way</button><button data-mt="their${i}">Show their way</button></div><button class="lnk" data-mt="send${i}">Send this place</button></div>`).join('') + '<p class="fine"><span>The minutes include waiting for the train and use the printed timetable.</span></p>' : '<p class="msg">No station found that both can reach.</p>' : ''));
  m.l = l; m.day = day; m.t = t; $('mtime').onchange = e => { if (e.target.value) { m.at = e.target.value; meet(); } };
}
function meetTap(k) {
  if (k === 'a' || k === 'b') return pick('meet' + k); const m = MEET, o = m.l[+k.at(-1)], p = k.startsWith('their') ? m.b : m.a; if (!o) return;
  if (k.startsWith('send')) return send_(`${Lang.tr('Let us meet at')} ${T.places[o.id].name}.\n${Lang.tr(whoSays(m.a))}: ${Math.round(o.x)} min\n${Lang.tr(whoSays(m.b))}: ${Math.round(o.y)} min\n${SITE}`, 'Send this place');
  put('from', p.id, p.as, p.at); put('to', o.id); S.now = !m.at; if (m.at) { S.day = m.day; S.time = m.at; } count = 8; early = false; sel = null; remember(); $('sheet').close(); location.hash = 'trains'; trains();
}
async function send_(t, title) { if (window.Phone) return Phone.share(t); if (navigator.share) try { return await navigator.share({ text: t }); } catch (e) { if (e.name === 'AbortError') return; } let ok = false; try { await navigator.clipboard.writeText(t); ok = true; } catch {} sheet(title, `<p class="msg">${ok ? 'Copied. Paste it into a message.' : 'Select the text and copy it into a message.'}</p><p class="words" data-raw>${esc(t)}</p>`); }

// Night route: the trip with the least changing, walking outside and waiting on platforms, even when it is not the quickest
const atNight = s => s >= 21.5 * 3600 || s < 5 * 3600;
const waits = j => { let n = 0; const L = j.legs; L.forEach((l, i) => { if (!l.trip) return; let w = 0, k = i + 1; while (k < L.length && !L[k].trip) w += L[k++].walk; if (L[k]) n += Math.max(0, L[k].dep - l.arr - w); }); return n; };
const outside = j => j.legs.reduce((n, l) => n + (!l.trip && l.outside && l.outside !== 2 ? l.walk : 0), 0);
const calmCost = (j, t) => (j.arr - j.dep) / 60 + 8 * (j.trains - 1) + 2 * outside(j) / 60 + 1.5 * waits(j) / 60 + .35 * (j.dep - t) / 60;
function calm(day, t) {
  const list = T.journeys(day, S.from, S.to, t, 10).filter(j => j.dep < t + 4500); for (let k = 0; k < 4; k++) { const j = T.plan(day, S.from, S.to, t + k * 900, null, 4, 1500); if (j) list.push(j); } if (!list.length) return null;
  for (const j of T.options(day, S.from, S.to, t, list[0])) list.push(j); return list.reduce((a, b) => calmCost(b, t) < calmCost(a, t) - .5 ? b : a);
}
const calmSays = j => { const w = Math.round(waits(j) / 60), o = Math.round(outside(j) / 60), n = j.trains - 1; return [n ? n === 1 ? '1 change' : `${n} changes` : 'No change', ...(n ? [`${w} min waiting on platforms`] : []), o ? `${o} min walk outside` : 'No walk outside between trains']; };
function nightWay() {
  const w = when(), c = clock(), now = S.now, go = !now || atNight(c.s), t = go ? w.s : 23 * 3600, day = w.day, j = S.from === S.to ? null : calm(day, t), q = j && T.plan(day, S.from, S.to, t, null, 4, 0), z = j && lastGood(day, S.from, S.to, now && go ? c.s : 72000), home = HOME && !HOME[2] && HOME[0] !== S.to && HOME[0] !== S.from; nightWay.j = j;
  sheet('Night route', `<p>The trip with the fewest changes, the least walking outside and the shortest waits. It is not always the quickest.</p><p class="msg"><b>${esc(S.fromAs || plain(S.from))} → ${esc(S.toAs || plain(S.to))}</b>${go ? '' : '<br>For 11 pm tonight.'}</p>${home ? '<div class="more"><button data-nt="home">Go to my home instead</button></div>' : ''}` +
    (j ? `<div class="card air"><p><small>Leave at</small><b class="big_">${tm(j.dep)}</b></p><p>${j.legs.filter(l => l.trip).map(l => badge(l.r)).join('')} Arrives ${tm(j.arr)}</p><ul class="fx">${calmSays(j).map(x => `<li>${x}</li>`).join('')}</ul>${q && q.arr < j.arr - 120 && !sameWay(q, j) ? `<p>The quickest way arrives ${Math.round((j.arr - q.arr) / 60)} min sooner, but it has ${calmSays(q)[0].toLowerCase()}.</p>` : ''}<div class="more"><button data-nt="steps">Show the steps</button></div></div>` : '<p class="msg">No trains found for this trip.</p>') +
    `<h3 class="grp">Last good train tonight</h3>${z ? `<p class="msg"><b>The ${tm(z.dep)}.</b> ${esc(z.why)}</p>` : '<p class="msg">This trip has trains all night with no long gap.</p>'}${z ? '<div class="more"><button data-nt="warn">Warn me before the last train</button></div>' : ''}<h3 class="grp">At night</h3><ul class="fx"><li>Wait near the middle of the platform. The conductor rides in the middle of most subway trains.</li><li>Check the letter or number on the train. Many lines change after 10 pm.</li><li>If you feel unsafe, call 911 or use the Help Point on the platform.</li></ul><p class="fine"><span>The app compares changes, walks and waits. It does not know how safe a street or a station is.</span></p>`);
}
const nightNote = (w, j) => !atNight(w.s) || !j ? '' : '<button class="act wide nt" data-nt="open"><b>Night route</b><small>Fewer changes, less waiting, and the last good train</small></button>';
function nightTap(k) { if (k === 'open') nightWay(); else if (k === 'home') { put('to', HOME[0], HOME[1]); remember(); trains(); nightWay(); } else if (k === 'steps' && nightWay.j) { if (S.now && !atNight(clock().s)) { S.now = false; S.day = clock().day; S.time = '23:00'; trains(); } open_([nightWay.j], 0); } else if (k === 'warn' && trains.opts[0]) { sel = { key: S.from + S.to, list: trains.opts, i: 0, auto: true }; alerts(inTime(trains.opts[0])); } }

// New to New York: short lessons, and extra help inside the steps of every trip while it is on
let NEW = load('new', false);
const LESSONS = [
  ['How to pay', ['Tap a bank card, a phone or a watch at the gate. You do not need to buy a ticket for the subway or the bus.', 'Use the same card or phone every time. After $35 in 7 days the rest of the week is free.', 'PATH is a separate railroad. You tap and pay again when you change between PATH and the subway.', 'For NJ Transit, LIRR and Metro-North, buy the ticket in their app or at a machine before you board.']],
  ['Uptown and downtown', ['Uptown means north, where the street numbers get bigger. Downtown means south, where they get smaller.', 'In other parts of the city the sign names a place, such as Manhattan or Brooklyn.', 'Read the sign before you go in. Some entrances serve only one direction, and you would pay again to cross over.']],
  ['Local and express', ['A local train stops at every station. An express skips some.', 'Check that your train stops where you get off. This app only shows trains that do.', 'On the subway map, a black dot is a local stop and a white dot is an express stop too.']],
  ['Which train to take', ['Follow the letter or the number, not only the color. Lines with the same color go to different places.', 'Look at the front or side of the train. It shows the letter or number and the last station.', 'Two different trains can use the same platform, so read the sign on each one.']],
  ['Changing trains', ['Follow the signs with the letter or number of your next train. If you stay inside the gates, you do not pay again.', 'On weekends and late at night many lines run differently. Look at Planned changes before you go.']],
  ['On the platform and the train', ['Stand behind the yellow line, and let people get off first.', 'If the doors are closing, wait for the next train.', 'If you drop something on the tracks, never climb down. Ask a worker for help.']],
  ['If you need help', ['Tap I\'m lost at the top. It shows where you are and the way home.', 'The Help Point on the platform calls a worker. In an emergency, call 911.', 'For questions about the subway, call 511.']],
];
function newbie() { sheet('New to New York', `<label class="sw"><span><b>Help me in every trip</b><small>Adds simple explanations to the steps of each trip.</small></span><input type="checkbox" role="switch" id="newon"${NEW ? ' checked' : ''}></label>${LESSONS.map(([h, l], i) => `<details class="acc ls"${newbie.o === i ? ' open' : ''}><summary><span>${h}</span></summary><ul class="fx">${l.map(x => `<li>${x}</li>`).join('')}</ul>${canSpeak() ? `<div class="more gb"><button data-ny="${i}">Read aloud</button></div>` : ''}</details>`).join('')}`); $('newon').onchange = e => { NEW = e.target.checked; keep('new', NEW); }; }
// Reads what is on the screen, already in the rider's language
const aloud = l => speak(l.map(x => x.replace(/\s+/g, ' ').trim().replace(/[^.!?।。:]$/, '$&.')).join(' ').replace(/\|/g, ' '), true);
const word_ = (b, t) => { (b.querySelector('span') || b).textContent = t; };
function newTap(k, el) { if (aloud.on === k) { aloud.on = ''; window.Phone?.hush?.(); window.speechSynthesis?.cancel(); word_(el, 'Read aloud'); return; } for (const b of $('sb').querySelectorAll('[data-ny]')) word_(b, 'Read aloud'); aloud.on = k; word_(el, 'Stop reading'); aloud(k === 'steps' ? [...$('sb').querySelectorAll('.step')].flatMap(s => [s.querySelector('h3').innerText, ...[...s.querySelectorAll('p,.nw li')].filter(p => !p.closest('.leg')).map(p => p.innerText)]) : [el.closest('details').querySelector('summary').innerText, ...[...el.closest('details').querySelectorAll('li')].map(x => x.innerText)]); }
// Does another line run on these tracks now? Then say which one not to take, and if this train is an express
function sideLines(l) {
  const net = T.net(when().day), near = i => net[i].some(t => Math.abs(t.b - l.trip.b) < 3600), mine = l.L.s.slice(l.i, l.j + 1), wrong = new Set(); let skip = 0;
  for (const [li, a] of T.at[l.from] || []) { const L = T.lines[li]; if (L.r === l.r || L.d !== l.L.d || T.sys(L.r) !== T.sys(l.r)) continue; const z = L.s.indexOf(l.to, a); if (z < 0 && L.s[a + 1] && !near(li)) continue; if (z > 0) { if (near(li)) skip = Math.max(skip, z - a - (mine.length - 1)); } else if (a < L.s.length - 1) wrong.add(L.r); }
  for (const [li, a] of T.at[l.from] || []) wrong.delete(T.lines[li].s.indexOf(l.to, a) > 0 ? T.lines[li].r : ''); return { skip, wrong: [...wrong].slice(0, 4) };
}
function newTips(j, l) {
  if (!NEW) return ''; const i = j.legs.indexOf(l), sys = T.sys(l.r), before = j.legs.slice(0, i).filter(x => x.trip).at(-1), out = j.legs.slice(j.legs.indexOf(before) + 1, i).some(x => x.outside), t = [], day = when().day;
  if (sys === 'sub') { if (before && T.sys(before.r) === 'sub' && !out) t.push('Stay inside the gates. You do not pay again.'); else if (before && T.sys(before.r) === 'sub') t.push('Tap the same card or phone again. The change is free within 2 hours.'); else t.push('Tap your bank card or phone at the gate. One ride costs $3.00.'); }
  if (sys === 'path') t.push(before && T.sys(before.r) === 'path' ? 'Stay inside the gates. You do not pay again.' : `Tap your bank card or phone at the gate. One ride costs ${money(day >= '2027-01-03' ? 3.5 : 3.25)}.${j.legs.some(x => x.trip && T.sys(x.r) === 'sub') ? ' The subway is paid apart.' : ''}`);
  const s = sys === 'sub' ? signOf(l.from, l.L.d) : ''; if (s) t.push(`Follow the sign ${s}.${s === 'Uptown' ? ' Uptown means north.' : s === 'Downtown' ? ' Downtown means south.' : ''}`); if (sys === 'path') t.push(`Look for the PATH sign for ${l.L.d ? 'New Jersey' : 'New York'}.`);
  if (sys === 'sub') { const { skip, wrong } = sideLines(l); if (skip > 0) t.push(skip === 1 ? 'This train is faster: it skips 1 stop on the way.' : `This train is faster: it skips ${skip} stops on the way.`); if (wrong.length) t.push(`<span>Do not take</span> ${wrong.map(r => badge(r)).join('')} <span>here. It does not stop where you get off.</span>`); }
  return t.length ? `<ul class="nw">${t.map(x => `<li>${x}</li>`).join('')}</ul>` : '';
}

// Underground: the stops of this train, by the clock. When the train is late the rider taps the stop they are at, and the times move. No signal needed.
function under_(p, now) {
  if (p.at !== 'ride' && p.at !== 'wait') return ''; const l = p.l, z = l.s.indexOf(l.to), n = p.at === 'ride' ? Math.max(0, l.at.findIndex(x => x > now) - 1) : 0; under_.l = l;
  return `<h3 class="grp" id="ug">Underground</h3>${navigator.onLine === false ? '<p class="msg">There is no signal. These are the last known times.</p>' : ''}<p class="tip">${p.at === 'ride' ? 'This works with no signal. If the train is late, tap the stop you are at, and the times move.' : 'These are the stops of your train. On the train this works with no signal.'}</p><div class="card ug">${l.s.slice(n, z + 1).map((s, i) => { const k = n + i; return `<button data-ug="${k}"${p.at === 'ride' ? '' : ' disabled'} class="${k === z ? 'z' : p.at === 'ride' && !i ? 'now' : ''}"><span>${tm(l.at[k])}</span><b>${stop(s)}</b>${k === z ? '<small>Get off here</small>' : p.at === 'ride' && !i ? '<small>Last stop passed</small>' : ''}</button>`; }).join('')}</div>`;
}
function ugTap(k) { const l = under_.l; if (!ride || !(l?.at[k] >= 0)) return; const d = now_(ride.day) - l.at[k]; l.at = l.at.map(x => x + d); l.arr = l.at[l.s.indexOf(l.to)]; l.fix = true; for (const x of [...G.said]) if (/^o/.test(x)) G.said.delete(x); storeRide(); rideNow(true); }

// How late is it usually? GitHub checks the live trains every quarter of an hour and counts, for each line, kind of day and hour. Nothing about riders is in it.
let LATE = null; const LATE_URL = 'https://raw.githubusercontent.com/CrunckCode/n-indicator/late-data/late.json';
const loadLate = () => loadLate.on ||= fetch(LATE_URL).then(r => { if (!r.ok) throw 0; return r.json(); }).then(d => { if (d?.v === 1 && d.c) { LATE = d; keep('late', d); } }).catch(() => { LATE ||= load('late', null); setTimeout(() => { loadLate.on = null; }, 6e5); });
const lateKind = d => { const w = dow(d); return base.meta.hol[d] ? 'U' : w === 0 ? 'U' : w === 6 ? 'S' : 'W'; };
function lateSays(r, day, s) { if (s >= 86400) { day = Timetable.shift(day, 1); s -= 86400; } const h = Math.floor(s / 3600), x = LATE?.c[`${r}|${lateKind(day)}|${h}`]; if (!x) return null; const n = x.n.reduce((a, b) => a + b, 0); return n < 30 || x.d < 3 ? null : { n, d: x.d, h, ok: Math.round((x.n[0] + x.n[1]) / n * 10), bad: Math.round((x.n[3] + x.n[4]) / n * 10) }; }
function lateBox(j, day) {
  loadLate(); if (!LATE) return ''; const seen = new Set(), l = j.legs.filter(x => x.trip && !seen.has(x.r) && seen.add(x.r)).map(x => [x, lateSays(x.r, day, x.dep)]); if (!l.some(x => x[1])) return '';
  return `<details class="acc lt"><summary><span>How late is it usually?</span></summary>${l.map(([x, o]) => `<p>${badge(x.r)} ${o ? `<b>${o.ok} of 10 trains are less than 5 min late.</b> <span>${o.bad ? `${o.bad} of 10 are more than 10 min late.` : 'Almost none are more than 10 min late.'}</span><small>Between ${hourName(o.h * 60)} and ${hourName((o.h + 1) * 60)}, from ${o.n} checks on ${o.d} days.</small>` : '<small>Not enough checks yet for this hour.</small>'}</p>`).join('')}</details>`;
}

// Version 22: "Wrong train" and "Stop on the way". The thinking is in detour.js; here are the screens.
// Wrong train: which train is this, where to get off, and the way back. It uses only what is on the phone, so it works in a tunnel.
const WT = {}, wrongName = () => WT.name || plain(WT.to);
function wrong(set) {
  if (set) Object.assign(WT, { run: null }, set);
  else {
    const now = ride ? now_(ride.day) : clock().s, on = ride && now < due() + 1800 ? phase(now) : null, l = on ? on.l : trains.opts?.[0]?.legs.find(x => x.trip);
    Object.assign(WT, { run: null, day: on ? ride.day : clock().day, at: l ? T.stops[l.from].c : S.from, stop: l?.from || '', r: l?.r || '', end: on ? l.end : l ? l.L.s.at(-1) : '', ref: on?.at === 'ride' ? l.dep : null, to: on ? ride.to : S.to, name: on ? ride.name : S.toAs || plain(S.to), spot: on ? ride.at : S.toAt, tail: on ? ride.tail || 0 : tail(), due: on ? due() + (ride.tail || 0) : null });
  }
  loadSigns(); if (!EXITS) loadExits(); prime(); awake(true); Object.assign(G, { on: 'wrong', key: '', said: new Set() }); sheet('Wrong train', '<div id="wr"></div>'); wrongNow();
}
function wrongNow() {
  const el = $('wr'); if (!el) return; const now = now_(WT.day); if (WT.run) return wrongWay(el, now);
  const k = ['list', Math.floor(now / 60), WT.at, WT.to, !!SIGNS].join(); if (G.key === k) return; G.key = k;
  const all = Detour.runs(T, WT.day, WT.at, now, WT.ref ?? now), same = x => WT.stop ? x.from === WT.stop : T.sys(x.r) === T.places[WT.at].sys, rank = x => x.r === WT.r ? x.end === WT.end ? 3 : 0 : WT.r && T.routes[x.r].c === T.routes[WT.r].c ? 1 : 2;
  const l = all.map((x, i) => [x, i]).sort((a, b) => rank(a[0]) - rank(b[0]) || b[0].dep - a[0].dep), one = ([x, i]) => { const s = signOf(x.from, x.d); return `<button class="near wcn" data-wt="${i}"><b>${badge(x.r)} ${stop(x.end)}</b><span>${tm(x.dep)}</span>${s ? `<small data-raw>${esc(s)}</small>` : ''}${rank(x) === 3 ? '<small>The train you planned</small>' : ''}</button>`; };
  const mine = l.filter(x => same(x[0])), rest = l.filter(x => !same(x[0])); WT.all = all;
  el.innerHTML = `<p><b>Which train are you on?</b></p><p class="tip"><span>You got on at ${stop(WT.stop || T.places[WT.at].stops[0])}.</span> <span>You want to go to ${esc(wrongName())}.</span></p>${mine.map(one).join('') || '<p class="msg">The app knows no train that left there in the last 45 minutes.</p>'}${rest.length ? `<details class="wd"${mine.length ? '' : ' open'}><summary>Other trains at this station</summary>${rest.map(one).join('')}</details>` : ''}<div class="two gb"><button data-wt="from">I got on somewhere else</button><button data-wt="to">I want to go somewhere else</button></div>`;
}
function wrongWay(el, now) {
  const x = WT.run, n = x.at.findIndex((t, i) => i && t > now + 20);
  if (WT.k !== [n, WT.shift, WT.to].join()) { WT.k = [n, WT.shift, WT.to].join(); WT.ways = n < 0 ? [] : Detour.ways(T, WT.day, now, x, WT.to, EXITS); }
  const b = WT.ways[0], m = s => Math.max(0, Math.round(s / 60)), k = ['way', WT.k, Math.floor(now / 30), voice].join(); if (G.key === k) return; const first = !/^way/.test(G.key); G.key = k;
  const again = '<div class="two gb"><button data-wt="back">Another train</button>' + voiceBtn() + '</div>';
  if (!b) { el.innerHTML = `<div class="gv warn"><b>${n < 0 ? 'This train has reached its last stop' : 'There is no way from here right now'}</b><span>${n < 0 ? `Get off at ${stop(x.end)}.` : 'Get off at the next stop and ask the station staff.'}</span></div><div class="more"><button data-wt="here">Find a way from a station</button></div>${again}`; return; }
  const left = b.i - n + 1, t = b.t, miss = WT.ways.filter(w => w.i > b.i).sort((p, q) => p.score - q.score)[0], legs = b.j ? pack(b.j).filter(l => l.r) : [], L = legs[0], arr = b.arr + WT.tail, late = WT.due && Math.round((arr - WT.due) / 60), sign = L && !b.stay && T.sys(L.r) === 'sub' ? signOf(L.from, L.d) : '';
  // Turning around: is there a way across inside the gates?
  const turn = !b.turn ? '' : b.cross === 'in' ? 'Cross to the other side inside the station. You do not pay again.' : b.cross === 'out' ? `Here you must go out and across the street, and pay again (${T.sys(x.r) === 'path' ? money(WT.day >= '2027-01-03' ? 3.5 : 3.25) : '$3.00'}).` : 'Cross to the other side. The app does not know if there is a way inside, so look for a sign before you go out through the gates.';
  el.innerHTML = `<div class="gv ${b.stay ? 'good' : 'next'}">${b.stay ? '<small>Stay on. This train goes there.</small>' : ''}<b>Get off at ${stop(b.s)}</b><span>${left < 2 ? `The next stop, at ${tm(t)}, in ${m(t - now)} min.` : `At ${tm(t)}, in ${m(t - now)} min. It is ${left} stops from here.`}</span></div>`
    + (legs.length ? `<h3 class="grp">Then</h3>${turn ? `<p>${turn}</p>` : ''}${sign ? `<p>Follow the sign <b data-raw>${esc(sign)}</b></p>` : ''}<ol class="in">${legs.map((l, i) => tr_(i, l, now)).join('')}</ol>` : '')
    + `<p class="msg"><b>Arrives ${tm(arr)}, ${esc(wrongName())}.</b>${late > 1 ? ` <span>That is ${late} min later than planned.</span>` : ''}${miss && !b.stay ? ` <span>If you miss that stop, get off at ${stop(miss.s)} at ${tm(miss.t)}.</span>` : ''}</p><button class="go_" data-wt="go">Follow this way</button>`
    + `<h3 class="grp">Stops of this train</h3><p class="tip">Is the time wrong? Tap the stop you are at.</p><div class="card ug">${x.s.slice(Math.max(0, n - 1), Math.max(n - 1, 0) + Math.max(9, left + 2)).map((s, i) => { const q = Math.max(0, n - 1) + i; return `<button data-wts="${q}" class="${q === b.i ? 'z' : q < n ? 'now' : ''}"><span>${tm(x.at[q])}</span><b>${stop(s)}</b>${q === b.i ? '<small>Get off here</small>' : q < n ? '<small>Last stop passed</small>' : ''}</button>`; }).join('')}</div>${again}`;
  if (first) $('sb').scrollTop = 0; once('wt' + b.s, b.stay ? `Stay on. | Get off at ${T.stops[b.s].n} at ${tm(t)}.` : `Get off at ${T.stops[b.s].n} at ${tm(t)}.${L ? ` | Then take the ${nameR(L.r)} from ${T.stops[L.from].n} at ${tm(L.dep)}. | It is marked ${T.stops[L.end].n}.` : ''}`);
}
// The new way becomes "Your trip now", which then follows it like any other
function wrongGo() {
  const x = WT.run, b = WT.ways[0]; if (!b) return; const leg = { r: x.r, d: dirAt(x.r, x.d, x.from), z: dirAt(x.r, x.d, b.s), from: x.from, to: b.s, end: x.end, dep: x.dep, arr: b.t, s: x.s, at: x.at, live: x.id, plan: null, track: '', fix: !!WT.shift || !x.id }, legs = [leg, ...(b.j ? pack(b.j) : [])];
  if (ride && ride.to === WT.to) { ride.legs = legs; ride.no = []; ride.day = WT.day; } else { if (ride) endRide(); ride = { day: WT.day, to: WT.to, name: wrongName(), at: WT.spot, tail: WT.tail, legs, no: [], t: Date.now() }; } rideNow.ask = null; storeRide(); watchMe(true); rideSheet();
}
function wrongTap(k) {
  if (k === 'from') return pick('wrongat'); if (k === 'to') return pick('wrongto'); if (k === 'here') return pick('lost'); if (k === 'go') return wrongGo(); if (k === 'back') { WT.run = null; G.key = ''; $('sb').scrollTop = 0; return wrongNow(); }
  WT.run = WT.all[+k]; WT.shift = 0; WT.k = ''; G.said = new Set(); wrongNow();
}
function wrongAt(q) { const x = WT.run, d = now_(WT.day) - x.at[q]; x.at = x.at.map(t => t + d); x.dep += d; WT.shift = (WT.shift || 0) + d || 1; WT.k = ''; G.said = new Set(); wrongNow(); }
function wrongPick(id, as, at) { wrong(picking === 'wrongat' ? { at: id, stop: '', r: '', end: '', ref: null } : { to: id, name: at?.label || as || plain(id), spot: at || null, tail: at && A ? A.near(at, at.area).find(x => x.id === id)?.walk || 0 : 0, due: null }); }

// Stop on the way: a pharmacy or food shop near a station of the trip, and what it costs in time. The list is on the phone; nothing is sent.
let SHOPS = null; const loadShops = () => loadShops.on ||= fetch('shops.json').then(r => r.json()).then(l => { SHOPS = l.map(Detour.shop); }).catch(() => { loadShops.on = null; });
const SH = { k: load('shop', 'p') === 'g' ? 'g' : 'p', need: 10, id: null, all: false }, addMin = v => v.add < 60 ? 'No extra time' : `Adds ${Math.round(v.add / 60)} min`;
const shopOpen = day => (x, late, m) => Toilet.state(x.h, (new Date(day + 'T12:00:00Z').getUTCDay() + 6 + late) % 7, m), shopFare = v => !v.fare ? '' : v.fare === 'sub' ? 'You pay one more subway fare, $3.00' : v.fare === 'path' ? `You pay one more PATH fare, ${money(SH.b.day >= '2027-01-03' ? 3.5 : 3.25)}` : 'You may need another ticket';
// The trip the stop goes into: the one under way, or the one on the screen
function shopTrip(j) {
  if (ride && now_(ride.day) < due()) { const now = now_(ride.day), legs = ride.legs, on = trainsOf().some(l => l.dep <= now); return { legs, day: ride.day, now, t0: now, start: on ? null : T.stops[trainsOf()[0].from], dest: ride.to, end: ride.at, tail: ride.tail || 0, arr: due(), name: ride.name, go: true, on: true }; }
  j ||= trains.opts?.[0]; if (!j || S.from === S.to) return null; const w = when();
  return { legs: pack(j), day: w.day, now: S.now ? w.s : 0, t0: w.s, start: S.fromAt || T.stops[j.legs[0].from], dest: S.to, end: S.toAt, tail: tail(), arr: j.arr, name: S.toAs || plain(S.to), go: S.now, on: false };
}
function shopStop(j) { SH.b = shopTrip(j); SH.id = null; SH.all = false; G.on = 'shop'; sheet('Stop on the way', '<div id="sh"></div>'); shopDraw(); }
function shopDraw(top) {
  const el = $('sh'), b = SH.b; if (!el) return; if (!b) { el.innerHTML = '<p class="msg">Choose a trip first, with two different stations.</p>'; return; }
  const chip = (d, v, on, t) => `<button data-sh${d}="${v}" aria-pressed="${on}">${t}</button>`, head = `<p>A shop near a station of your trip to <b>${esc(b.name)}</b>.</p><div class="wf" role="group" aria-label="What do you need?">${chip('k', 'p', SH.k === 'p', 'Pharmacy')}${chip('k', 'g', SH.k === 'g', 'Groceries')}</div><div class="wf tw" role="group" aria-label="Time in the shop"><span>Time in the shop</span>${[5, 10, 20].map(n => chip('n', n, SH.need === n, `${n} min`)).join('')}</div>`;
  const say = h => { el.innerHTML = head + h; if (top) $('sb').scrollTop = 0; };
  if (!SHOPS) { say('<p class="load">Looking for shops…</p>'); return loadShops().then(() => { if (G.on !== 'shop' || SH.id != null) return; if (SHOPS) shopDraw(); else say('<p class="msg">This could not be loaded. Try again with internet.</p>'); }); }
  const { list, shut } = Detour.stops(T, b.legs, SHOPS, SH.k === 'p' ? 'p' : 'gc', { ...b, need: SH.need * 60, far: 450, secs: Guide.secs, inside: c => Guide.inside(T.places[c].stops.length, T.places[c].sys), open: shopOpen(b.day) }), v = list[0], rest = list.slice(1, SH.all ? 20 : 5); SH.list = list;
  const where = v => `Get off at ${stop(v.p.s)}, ${Math.max(1, Math.round(v.go / 60))} min walk`, at = v => `<small>${v.p.how === 'start' ? `Before your train, ${Math.max(1, Math.round(v.go / 60))} min walk` : where(v)}</small><small>${wcTell(v.s)}</small>${v.fare ? `<small>${shopFare(v)}</small>` : ''}${v.x.k === 'c' ? '<small>A small shop</small>' : ''}`;
  say((v ? `<div class="gv next wb"><small>${addMin(v)}</small><b data-raw>${esc(v.x.n)}</b>${v.x.w ? `<small data-raw>${esc(v.x.w)}</small>` : ''}${at(v)}<button class="go_" data-shi="${v.x.i}">Show me how</button></div>` : `<p class="msg">${shut.length ? 'The shops on this trip are closed at that time.' : 'The app knows no such shop near the stations of this trip.'}</p>`)
    + (rest.length ? `<h3 class="grp">Others on the way</h3>${rest.map(v => `<button class="near wcn" data-shi="${v.x.i}"><b data-raw>${esc(v.x.n)}</b><span>${addMin(v)}</span>${v.x.w ? `<small data-raw>${esc(v.x.w)}</small>` : ''}${at(v)}</button>`).join('')}${list.length > 5 && !SH.all ? '<button class="act wide" data-shk="all">Show more</button>' : ''}` : '')
    + (shut.length ? `<details class="wd"${v ? '' : ' open'}><summary>Closed at that time</summary>${shut.slice(0, 8).map(q => `<div class="near wcn"><b data-raw>${esc(q.x.n)}</b><span></span>${q.x.w ? `<small data-raw>${esc(q.x.w)}</small>` : ''}<small>${stop(q.p.s)}</small></div>`).join('')}</details>` : '')
    + '<p class="fine"><span>Shops and hours come from OpenStreetMap and Overture Maps. They can be out of date. If it matters, call before you go.</span></p>');
}
const shopLinks = x => `<p class="lk">${x.ph ? `<a class="ext" href="tel:+1${x.ph}">Call the shop</a>` : ''}<a class="ext" href="https://www.google.com/maps/dir/?api=1&amp;destination=${x.y.toFixed(5)},${x.x.toFixed(5)}&amp;travelmode=walking" target="_blank" rel="noopener">Google Maps</a></p>`;
// One shop: the whole trip with the stop in it
function shopOne(i) {
  const v = SH.list.find(q => q.x.i === i), el = $('sh'); if (!v || !el) return; SH.id = i; const b = SH.b, p = v.p, before = p.how === 'start' ? [] : [...b.legs.slice(0, p.k), { ...b.legs[p.k], to: p.s, arr: p.t }].filter(l => l.r && l.arr > b.now), after = v.j ? pack(v.j).filter(l => l.r) : [], li = l => tr_(0, l), w = Math.max(1, Math.round(v.go / 60));
  el.innerHTML = `<button class="act wide wbk" data-shi="">All shops</button><div class="wh_"><h3 data-raw>${esc(v.x.n)}</h3>${v.x.w ? `<small data-raw>${esc(v.x.w)}</small>` : ''}<p>${wcTell(v.s)}</p></div>${shopLinks(v.x)}<ol class="in">${before.map(li).join('')}<li><b>Walk to <span data-raw>${esc(v.x.n)}</span></b><span>${p.how === 'start' ? `${w} min walk` : `${w} min walk from ${stop(p.s)}`}</span></li>${v.be != null ? `<li><b>${p.how === 'start' ? `Be at ${stop(p.s)} by ${tm(v.be)}` : `Be back at ${stop(p.s)} by ${tm(v.be)}`}</b><span>${SH.need} min in the shop</span></li>` : ''}${after.map(li).join('')}</ol><p class="msg"><b>Arrives ${tm(v.arr)}, ${esc(b.name)}.</b> <span>${addMin(v)}.</span>${v.fare ? ` <span>${shopFare(v)}.</span>` : ''}</p>${b.go ? `<button class="go_" data-shi="go">${b.on ? 'Add this stop to my trip' : 'Start this trip'}</button>` : ''}`; $('sb').scrollTop = 0; SH.v = v;
}
function shopGo() {
  const v = SH.v, b = SH.b, legs = Detour.legs(T, b.legs, v, pack);
  if (b.on) { ride.legs = legs; ride.no = []; } else { if (ride) endRide(); ride = { day: b.day, to: S.to, name: b.name, at: S.toAt, tail: b.tail, legs, no: [], t: Date.now() }; } rideNow.ask = null; G.said = new Set(); storeRide(); watchMe(true); rideSheet();
}
// The arrow to the shop, during the trip
function shopAim() {
  const x = shopLeg()?.shop; if (!x) return; compass(true); awake(true); watchMe(true); loadStreets().then(tick); Object.assign(G, { on: 'aim', key: '', rot: null, back: null, list: [], drawn: '', near: false }); SH.aim = x;
  sheet(x.n, `${x.w ? `<p data-raw>${esc(x.w)}</p>` : ''}${x.by ? `<p class="msg"><b>Be back by ${tm(x.by)}</b></p>` : ''}<p class="msg" id="gn">Finding you…</p><div class="aim" hidden><div class="dial" id="dial"><svg viewBox="-50 -50 100 100" aria-hidden="true"><path id="arrow" d="M0-34 22 26 0 14-22 26Z"/></svg></div><div><b id="gd"></b><span id="gw"></span></div></div><div id="gm"></div>${shopLinks(x)}<div class="more"><button data-shi="ride">Back to your trip</button></div>`); aimNow();
}
function aimNow() {
  const x = SH.aim, me = fresh(120); if (!$('gn')) return; $('gn').hidden = !!me; if (!me) { if (watchMe.err) $('gn').textContent = watchMe.err === 1 ? noPlace() : 'Go outside or near a window. Underground there is no signal for this.'; return; }
  document.querySelector('#sb .aim').hidden = false; const m = metres(me, x); G.near = m < Math.min(40, Math.max(18, me.acc * .7)); G.back = Guide.bearing(me, x); $('gd').textContent = G.near ? 'You are here' : Guide.far(m); point(); chart(me, x);
}
// The shop the rider is walking to, or in, right now
function shopLeg(p = phase(now_(ride.day))) { if (p.at === 'ride') return null; for (let i = Math.min(p.k, ride.legs.length) - 1; i >= 0 && !ride.legs[i].r; i--) if (ride.legs[i].shop) return ride.legs[i]; return null; }
document.addEventListener('click', e => {
  const d = e.target.closest?.('[data-wt],[data-wts],[data-shk],[data-shn],[data-shi],[data-stop]')?.dataset; if (!d || !T) return;
  if (d.stop) shopStop(detail.j); else if (d.wt) wrongTap(d.wt); else if (d.wts) wrongAt(+d.wts); else if (d.shk === 'all') { SH.all = true; shopDraw(); } else if (d.shk) { SH.k = d.shk; keep('shop', SH.k); SH.all = false; shopDraw(); } else if (d.shn) { SH.need = +d.shn; shopDraw(); }
  else if (d.shi === 'go') shopGo(); else if (d.shi === 'aim') shopAim(); else if (d.shi === 'ride') rideSheet(); else if (d.shi) shopOne(+d.shi); else { SH.id = null; shopDraw(true); }
});

// Search the app: a feature by everyday words (find.js), or a station, a famous place or an address. Nothing typed here is sent.
const at__ = (page, f) => { if ((location.hash.slice(1) || 'trains') === page) { show(); f?.(); } else { location.hash = page; if (f) setTimeout(f, 90); } };
const showIt = e => { if (!e) return; e.scrollIntoView({ block: 'center' }); e.focus({ preventScroll: true }); e.classList.add('flash'); setTimeout(() => e.classList.remove('flash'), 2400); };
const press = sel => () => at__('trains', () => { if (early || !trains.opts?.length) { early = false; count = 8; trains(); } document.querySelector(sel)?.click(); }), setting = id => () => at__('more-set', () => showIt($(id))), seg = k => () => { S.seg = k; at__('stations'); };
// How to open each feature. The names are the keys in find.js
const FEATURES = {
  wc: () => planTap('wc'), air: () => planTap('air'), usual: () => planTap('usual'), works: () => planTap('works'), night: () => planTap('night'), meet: () => planTap('meet'), onway: () => planTap('onway'), under: () => planTap('under'), wrong: () => planTap('wrong'), stop: () => planTap('stop'), week: () => planTap('week'), new: () => planTap('new'), feedback: () => planTap('feedback'),
  lost: () => lost(), guide: press('#list [data-act=guide]'), alerts: press('#list [data-act=alerts]'), last: press('#list [data-act=alerts]'), share: press('#list [data-act=share]'), late: press('#list .hero'),
  step: () => at__('trains', () => showIt($('step'))), save: () => at__('trains', () => showIt($('save'))), time: () => at__('trains', () => { $('later').click(); showIt($('time')); }), addr: () => at__('trains', () => pick('to')),
  stn: seg('rail'), bus: seg('bus'), bike: seg('bike'), map: () => at__('map'), report: () => { S.seg = 'rail'; tellBox.open = S.stn; at__('stations', () => showIt(document.querySelector('#board .rep summary'))); },
  ferry: () => { pick('app'); $('sq').hidden = true; $('st').textContent = 'NYC Ferry'; $('sb').innerHTML = '<p class="tip">Tap a dock to see its boats or to plan a trip.</p>' + Object.values(T.places).filter(p => p.sys === 'fry').sort((a, b) => a.name.localeCompare(b.name)).map(p => placeLine(p.id)).join(''); },
  pl: () => at__('more-pl'), fare: () => at__('more-fare'), taxi: () => at__('more-taxi'), help: () => at__('more-help'), install: () => at__('more-install'), about: () => at__('more-about'), set: () => at__('more-set'), acct: () => me_ ? seeAcc() : logIn(), all: () => { location.href = 'features.html'; },
  homeset: () => pick('home'), workset: () => pick('work'), lang: setting('lang'), look: setting('theme'), size: setting('size'), voice: setting('voice'),
  widget: () => sheet('Home screen widget', '<p>Hold a finger on an empty part of the home screen, tap Widgets, and choose N-Indicator. It shows the next trains from Harrison.</p>'),
};
const canOpen = k => k === 'onway' ? TRIPS_ON : k === 'feedback' ? FEEDBACK : k === 'acct' ? ACCOUNTS : k === 'report' ? !!SERVER : k === 'widget' ? APP : k === 'install' ? !APP && top_ && (IOS || !inApp) : true;
const FEAT_ICON = { lost: 'M12 21s7-6.200 7-11.500a7 7 0 0 0-14 0C5 14.800 12 21 12 21ZM12 7.200a2.300 2.300 0 1 0 0 4.600a2.300 2.300 0 1 0 0-4.600', guide: 'M12 2 20 21l-8-4-8 4Z', alerts: 'M6 9a6 6 0 0 1 12 0c0 6 2.500 7 2.500 7h-17S6 15 6 9M10 20a2.200 2.200 0 0 0 4 0', last: 'M4 13a8 8 0 1 0 16 0a8 8 0 1 0-16 0M12 9v4l2.500 2', time: 'M4 5h16v16H4ZM4 10h16M8 3v4M16 3v4', late: 'M4 13a8 8 0 1 0 16 0a8 8 0 1 0-16 0M12 9v4l2.500 2M9 2h6', share: 'M12 15V3M8 7l4-4 4 4M5 12v8h14v-8', step: 'M11 2.500a1.500 1.500 0 1 0 0 3a1.500 1.500 0 1 0 0-3M11 8v6h5l2.500 5M11 10.500h4M8.500 11.300a5 5 0 1 0 6.200 6.500', save: 'm12 3 2.700 5.800 6.300.8-4.600 4.400 1.200 6.200L12 17.100l-5.600 3.100L7.600 14 3 9.600l6.300-.8Z', stn: 'M3 5h18v11H3ZM7 9h6M7 12h10M12 16v5', bus: 'M5 4h14v13H5ZM5 11h14M8 17v3M16 17v3M8 14h.01M16 14h.01', bike: 'M6 13a4 4 0 1 0 0 8a4 4 0 1 0 0-8M18 13a4 4 0 1 0 0 8a4 4 0 1 0 0-8M6 17l4-8h5l3 8M10 9l4 8M14 5h2l-1 4', ferry: 'M4 14h16l-2.500 5h-11ZM7 14V8h10v6M12 8V4M2 22c2 0 2-1 4-1s2 1 4 1 2-1 4-1 2 1 4 1 2-1 4-1', map: 'm3 6 6-3 6 3 6-3v15l-6 3-6-3-6 3ZM9 3v15M15 6v15', addr: 'M4 20V9l8-6 8 6v11ZM10 20v-6h4v6', report: 'M12 4 2.500 20h19ZM12 10v4M12 17h.01', homeset: 'M4 20V9l8-6 8 6v11ZM10 20v-6h4v6', workset: 'M3 8h18v12H3ZM9 8V4h6v4M3 13h18', lang: 'M12 3a9 9 0 1 0 0 18a9 9 0 1 0 0-18M3 12h18M12 3c-5 5-5 13 0 18M12 3c5 5 5 13 0 18', look: 'M20 14.500A8.500 8.500 0 1 1 9.500 4a7 7 0 0 0 10.500 10.500Z', size: 'M3 19 8.500 5 14 19M5 14h7M15 19l3-8 3 8M16 16.500h4', voice: 'M4 9v6h4l5 4V5L8 9ZM16.500 8.500a5 5 0 0 1 0 7M19 6a9 9 0 0 1 0 12', widget: 'M4 4h7v7H4ZM14 4h6v7h-6ZM4 14h16v6H4Z' };
const featIcon = k => FEAT_ICON[k] ? `<i class="ico">${ic(FEAT_ICON[k])}</i>` : document.querySelector(`#hub [data-pa="${k}"] .ico, #hub [data-to="h-${{ acct: 'acc' }[k] || k}"] .ico, #hub [href="${k === 'all' ? 'features.html' : '-'}"] .ico`)?.outerHTML || `<i class="ico">${ic(FEAT_ICON.save)}</i>`;
const featRow = f => `<button class="res ft" data-f="${f.k}">${featIcon(f.k)}<span><b>${esc(f.t)}</b><small>${esc(f.s)}</small></span></button>`;
function seek(q = '') { if (!T) return; pick('app'); $('q').placeholder = Lang.tr('Toilet, airport, a station…'); if (q) { $('q').value = q; find(q); } }
function lookUp(q) {
  const k = plainName(q), typed = q.trim(); addresses(); let html;
  if (!typed) {
    const used = load('feat', []).map(x => Finder.list.find(f => f.k === x && canOpen(x))).filter(Boolean);
    html = `<p class="tip">Type what you need in your own words, or the name of a station.</p><div class="ch try">${['Toilet', 'Airport', 'Wheelchair', 'Last train', 'Fares', 'Dark mode'].map(x => `<button data-try>${x}</button>`).join('')}</div>${used.length ? `<h3 class="grp">Used lately</h3>${used.map(featRow).join('')}` : ''}<div class="more"><button data-f="all">See every feature</button></div>`;
  } else {
    const feats = Finder.search(typed, Lang.tr, canOpen), famous = k.length > 1 ? places.filter(p => (' ' + plainName(p.n)).includes(' ' + k)) : [], st = k.length > 1 ? stationsFor(k) : [], found = [...famous.map(p => placeLine(T.stops[p.s].c, p.n)), ...st.map(x => placeLine(x[1].id))];
    let ad = []; if (A) ad = A.search(typed).slice(0, 3); else addresses().then(a => a && picking === 'app' && $('sheet').open && $('q').value === q && lookUp(q));
    // A guess at a misspelled word never pushes away a station that really has that name
    const sure = feats.filter(f => f.sure), list = sure.length ? sure : found.length || /\d/.test(typed) && ad.length ? [] : feats;
    if (!/\d/.test(typed) && (found.length || list.length)) ad = []; find.at = ad.map(h => ({ label: h.label.trim(), area: h.area, y: +h.at.y.toFixed(5), x: +h.at.x.toFixed(5) }));
    const F = list.length ? `<h3 class="grp">In this app</h3>${list.map(featRow).join('')}` : '', P = found.length ? `<h3 class="grp">Stations and places</h3>${found.slice(0, list.length ? 4 : 12).join('')}` : '', D = ad.length ? `<h3 class="grp">Trains to an address</h3>${find.at.map((x, i) => `<button class="res" data-at="${i}"><b>${esc(x.label)}</b><small>${esc(x.area)}</small></button>`).join('')}` : '';
    // A house number and a street: the address first, unless a station really starts that way
    html = F + (/^\d+\s+\S/.test(typed) && !(st[0]?.[0] < 2) ? D + P : P + D) || `<p class="msg">Nothing found. Try one short word, such as toilet or airport.</p><div class="more"><button data-f="all">See every feature</button>${FEEDBACK ? '<button data-ask="1">Ask for it</button>' : ''}</div>`;
  }
  $('sb').innerHTML = html; $('sb').scrollTop = 0;
}
function openFeature(k) { if (!FEATURES[k]) return; if (k !== 'all') keep('feat', [k, ...load('feat', []).filter(x => x !== k)].slice(0, 3)); $('sheet').close(); picking = ''; FEATURES[k](); }
function seekTap(e) {
  if (picking !== 'app') return false; const f = e.target.closest('[data-f]'), t = e.target.closest('[data-try]'), p = e.target.closest('[data-p]');
  if (f) openFeature(f.dataset.f); else if (t) { $('q').value = t.textContent; lookUp(t.textContent); } else if (p) { picking = ''; $('sheet').close(); here(p.dataset.p, p.dataset.as); }
  else if (e.target.closest('[data-ask]')) { feedback.k = 'idea'; feedback.t = $('q').value.trim(); $('sheet').close(); feedback(); }
  else if (e.target.closest('[data-at]')) { picking = 'to'; if (location.hash.slice(1) !== 'trains') location.hash = 'trains'; return false; } else return false;
  return true;
}
for (const id of ['seek', 'seek2']) $(id).onclick = () => seek();

const views = ['trains', 'stations', 'map', 'more'];
function show() {
  const [a, page = ''] = location.hash.slice(1).split('-'), v = views.includes(a) ? a : 'trains', pages = [...document.querySelectorAll('.page')], sub = pages.find(x => x.dataset.page === page);
  for (const x of pages) x.hidden = x !== sub; $('hub').hidden = !!sub; $('up').hidden = !sub;
  for (const x of views) $('v-' + x).hidden = x !== v;
  for (const a of $('nav').children) a.hash === '#' + v ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current');
  if (!T) return; ({ trains, stations: board, map, more })[v](); if (v !== 'map') document.querySelector('main').scrollTop = 0;
}
addEventListener('hashchange', show);
for (const id of ['from', 'to', 'stn']) $(id).onclick = () => T && pick(id);
$('swap').onclick = () => { const [a, b, c, d, e, f] = trip(); [S.from, S.to, S.fromAs, S.toAs, S.fromAt, S.toAt] = [b, a, d, c, f, e]; S.fromPin = S.toPin = ''; count = 8; early = false; remember(); trains(); };
$('now').onclick = () => { S.now = true; count = 8; early = false; trains(); };
$('later').onclick = () => { S.now = false; early = false; trains(); };
$('day').onchange = e => { if (e.target.value) { S.day = e.target.value; S.now = false; early = false; trains(); } };
$('time').onchange = e => { if (e.target.value) { S.time = e.target.value; S.now = false; early = false; trains(); } };
$('save').onclick = () => { const i = saved.findIndex(t => tripKey(t) === tripKey(trip())); i < 0 ? saved.unshift(trip()) : saved.splice(i, 1); keep('saved', saved); form(); };
$('close').onclick = () => $('sheet').close();
$('sheet').onclick = e => { if (e.target === $('sheet')) $('sheet').close(); };
$('q').oninput = e => find(e.target.value);
$('sb').onclick = e => {
  if (goTap(e)) return; if (e.target.closest('[data-me]')) return useMe(); if (seekTap(e)) return;
  const bx = e.target.closest('[data-br],[data-bs],[data-omap]'); if (bx) return bx.dataset.br ? busLine(+bx.dataset.br, +(bx.dataset.dir || 0)) : bx.dataset.bs ? busStop(+bx.dataset.bs) : ($('sheet').close(), other = otherSheet.o, location.hash === '#map' ? map() : location.hash = 'map');
  if (e.target.dataset.alerts) return alerts(detail.j);
  if (e.target.dataset.share) return share(detail.j); if (e.target.dataset.guide) return guideTo(detail.j); if (e.target.dataset.start) return startRide(detail.j);
  const al = e.target.closest('[data-al]')?.dataset.al; if (al) return tapAlert(al);
  const b = e.target.closest('[data-p]'), h = e.target.dataset.h, at = e.target.closest('[data-at]'), fill = e.target.closest('[data-fill]'); if (at) chooseAt(find.at[at.dataset.at]);
  else if (fill) { $('q').value = ' ' + fill.dataset.fill; $('q').focus(); $('q').setSelectionRange(0, 0); $('sb').innerHTML = '<p class="msg">Type the house number in front of the street name.</p>'; }
  else if (b) choose(b.dataset.p, b.dataset.as);
  else if (e.target.dataset.map) { other = null; $('sheet').close(); $('map').querySelector('#hl')?.remove(); location.hash === '#map' ? map() : location.hash = 'map'; }
  else if (h) { const [id, as] = here.at; if (h === 'stn') { S.stn = id; S.stnAt = null; S.seg = 'rail'; } else { put(h, id, as); const o = h === 'to' ? 'from' : 'to'; if (S.from === S.to) put(o, T.stops[id === T.stops.PHAR.c ? 'PWTC' : 'PHAR'].c); } S.now = h === 'stn' ? S.now : true; count = 8; early = false; remember(); $('sheet').close(); if (h === 'stn') location.hash === '#stations' ? board() : location.hash = 'stations'; else if (location.hash === '#map') { form(); map(); } else at__('trains'); }
};
$('rbar').onclick = e => { const r = e.target.closest('[data-r]')?.dataset.r; if (!r) return; if (other) { if (r === 'steps') otherSheet(other); else { other = null; plain_ = true; route(); } return; } if (r === 'clear') { plain_ = true; route(); } else if (r === 'steps') detail(sel.list[sel.i]); else { sel.i = +r; sel.auto = false; route(); } };
$('trips').onclick = e => { const b = e.target.closest('[data-trip]'); if (b) { const [a, c, x, y, p, q] = form.all[b.dataset.trip]; put('from', a, x, p); put('to', c, y, q); count = 8; early = false; remember(); trains(); freshMe(); } };
for (const x of ['live', 'live2']) $(x).addEventListener('toggle', e => { if (e.target.classList.contains('rest')) warn.open = e.target.open; }, true);
$('step').onclick = () => setStep(!stepOn);
$('board').addEventListener('toggle', e => { const k = e.target.dataset?.acc; if (k) access.open = e.target.open ? k : access.open === k ? '' : access.open; }, true);
$('list').addEventListener('toggle', e => { if (e.target.dataset?.d) door.open = e.target.open ? e.target.dataset.d : door.open === e.target.dataset.d ? '' : door.open; }, true);
$('list').onclick = e => {
  const pin = e.target.closest('[data-pin]'); if (pin) { const [end, id] = pin.dataset.pin.split(':'); S[end + 'Pin'] = id; sel = null; trains(); return; }
  const sf = e.target.closest('[data-sf]')?.dataset.sf; if (sf === 'off') return setStep(false); if (sf) { const [end, id] = sf.split(':'); put(end, id); remember(); return trains(); }
  const a = e.target.closest('[data-act]')?.dataset.act, j = e.target.closest('[data-j]');
  const o = e.target.closest('[data-o]'), al = e.target.closest('[data-alt]'); if (al) return otherSheet(alt.list[al.dataset.alt]);
  if (o) open_(trains.opts, +o.dataset.o);
  else if (j) { const x = shown[j.dataset.j]; open_(early ? [x] : ways(when().day, x.dep, x), 0); }
  else if (a === 'map') { other = null; sel = { key: S.from + S.to, list: trains.opts, i: 0, auto: true }; plain_ = false; $('map').querySelector('#hl')?.remove(); location.hash = 'map'; }
  else if (a === 'alerts') { if (trains.opts[0]) { sel = { key: S.from + S.to, list: trains.opts, i: 0, auto: true }; alerts(inTime(trains.opts[0])); } }
  else if (a === 'next') { const b = e.target.closest('[data-act]'); S.now = false; S.day = b.dataset.d; S.time = [Math.floor(b.dataset.s / 3600) % 24, Math.floor(b.dataset.s / 60) % 60].map(x => String(x).padStart(2, '0')).join(':'); trains(); }
  else if (a === 'works') works(e.target.closest('[data-act]').dataset.d); else if (a === 'share') share(trains.opts[0]); else if (a === 'guide') { if (trains.opts[0]) guideTo(trains.opts[0]); }
  else if (a) { if (a === 'later') count += 10; else if (a === 'day') { early = true; count = 999; } else { early = false; count = 8; } trains();
    if (a === 'day') { const n = when().s, i = shown.findIndex(x => x.dep >= n); document.querySelector(`[data-j="${i}"]`)?.scrollIntoView({ block: 'center' }); } }
};
$('seg').onclick = e => { const b = e.target.closest('[data-seg]'); if (b) { S.seg = b.dataset.seg; remember(); board(); } };
$('board').onclick = e => { const b = e.target.closest('[data-b]'), ns = e.target.closest('[data-ns]'), bb = e.target.closest('[data-bb]'), br = e.target.closest('[data-br]'); if (ns) { S.stn = ns.dataset.ns; return board(); } if (bb) return busRun(busBoard.list[bb.dataset.bb]); if (br) return busLine(+br.dataset.br, 0); if (e.target.dataset.act === 'wide') { busBoard.all = !busBoard.all; return board(); } if (b) { const l = board.list[b.dataset.b]; sheet(`${tm(l.dep)} from ${T.stops[l.from].n}`, legHTML(l, true)); } else if (e.target.dataset.act) { put('from', S.stn, '', S.stnAt); if (S.to === S.from && !S.toAt) put('to', T.stops[S.from === T.stops.PHAR.c ? 'PWTC' : 'PHAR'].c); remember(); location.hash = 'trains'; } };
$('places').onclick = e => { const b = e.target.closest('[data-pl]'); if (b) { const p = places[b.dataset.pl]; put('to', T.stops[p.s].c, p.n); if (S.to === S.from && !S.fromAt) put('from', T.stops[S.to === T.stops.PHAR.c ? 'PWTC' : 'PHAR'].c); remember(); location.hash = 'trains'; } };
document.querySelector('.tools').onclick = e => { const b = e.target.closest('button'); if (!b || !W) return; const m = $('map');
  if (b.dataset.go && b.dataset.go !== 'all') { const to = b.dataset.go === 'far' ? mode === 'far' ? 'city' : 'far' : 'city'; wantFar = to === 'far'; other = null; if (mode !== to) { plain_ = true; useMap(to).then(() => { m.querySelector('#hl')?.remove(); $('rbar').hidden = true; if (b.dataset.go === 'mid') size(W, 1330, 1380, 0, 0, true); }); return; } }
  if (b.dataset.z) size(W * b.dataset.z, ...at(m.clientWidth / 2, m.clientHeight / 2)); else if (b.dataset.go === 'all') size(0, VB[0] + VB[2] / 2, VB[1] + VB[3] / 2); else size(Math.max(m.clientWidth * 2.6, 1500), ...(b.dataset.go === 'har' ? [420, 1870] : [1330, 1380]), 0, 0, true); };
$('lost').onclick = () => T && lost(); $('homeb').onclick = () => T && pick('home'); $('workb').onclick = () => T && pick('work'); $('voice').onchange = e => { setVoice(!!e.target.value); if (voice) speak('Voice is on.'); };
$('lang').onchange = e => { keep('lang', e.target.value); location.reload(); };
$('size').onchange = e => { const z = e.target.value; keep('size', z); if (z) document.documentElement.dataset.size = z; else delete document.documentElement.dataset.size; };
$('theme').onchange = e => { const v = e.target.value; keep('theme', v); if (v) document.documentElement.dataset.theme = v; else delete document.documentElement.dataset.theme; window.Phone?.look?.(v); tint(); };
// The phone's top bar takes the color of the header
const night = matchMedia('(prefers-color-scheme: dark)'), tint = () => { const t = load('theme', ''); document.querySelector('meta[name=theme-color]').content = (t ? t === 'dark' : night.matches) ? '#0D1C36' : '#0F2C59'; };
tint(); night.addEventListener('change', tint);
$('up').onclick = () => location.replace('#more');
for (const id of ['mi', 'slow', 'tw', 'ta']) $(id).oninput = taxi;
setInterval(poll, 10000); setInterval(() => { if (BUS_ON && busStop.on != null && $('sheet').open && !document.hidden && $('sb').querySelector('[data-busat]')) busStop(busStop.on, true); }, 15000); addEventListener('online', poll); addEventListener('online', () => sync(true)); addEventListener('offline', () => { polled = 0; poll(); });
setInterval(() => { if (!T || $('sheet').open || document.hidden || early) return; if (!$('v-trains').hidden && S.now) trains(); if (!$('v-stations').hidden) board(); }, 20000);
document.addEventListener('visibilitychange', () => { poll(); if (Date.now() - REPS.t > 60000) loadReps(); if (!document.hidden) { freshMe(); sync(true); } if (!document.hidden && T && !$('sheet').open) { if (!$('v-trains').hidden && S.now && !early) trains(); if (!$('v-stations').hidden) board(); } });

window.claude?.hot?.snapshot(() => ({ S, count, early, t: [$('mi').value, $('slow').value, $('tw').value, $('ta').value] }));
async function start(d) {
  try {
    const [rows, pl] = await Promise.all([fetch('timetable.json').then(r => r.json()), fetch('places.json').then(r => r.json())]);
    T = base = new Timetable(rows); places = pl; if (canLive) { live = new Live(base, FEED); live.njt = NJT_ON; }
    for (const k of ['from', 'to', 'stn']) S[k] = T.stops[S[k]].c;
    for (const t of TRIPS) [0, 1].forEach(i => t[i] = T.stops[t[i]].c);
    const [a, b, c, x, y, p, q, sa, sg] = load('trip', []); S.stnAt = sa || null; S.seg = sg || 'rail'; if (T.places[a] && T.places[b]) { S.fromAs = x || ''; S.toAs = y || ''; S.fromAt = p || null; S.toAt = q || null; } if (T.places[a]) S.from = a; if (T.places[b]) S.to = b; if (T.places[c]) S.stn = c;
    saved = saved.filter(t => T.places[t[0]] && T.places[t[1]]);
    if (d?.S) { Object.assign(S, d.S); count = d.count; early = d.early; ['mi', 'slow', 'tw', 'ta'].forEach((k, i) => $(k).value = d.t[i]); }
    if (HOME && !T.places[HOME[0]]) HOME = null; if (WORK && !T.places[WORK[0]]) WORK = null; { const r = load('ride', null); if (T.places[r?.to] && r.legs?.every(l => T.stops[l.from] && T.stops[l.to]) && now_(r.day) < Math.max(...r.legs.map(l => l.arr || 0)) + 5400) { ride = r; watchMe(true); } } setTimeout(loadSigns, 600);
    if (USUAL && !(T.places[USUAL.t?.[0]] && T.places[USUAL.t?.[1]])) { USUAL = null; keep('usual', null); } setTimeout(tellUsual, 3000);
    show(); if (ride) loadExits().then(tick); poll(); freshMe(); ready_(); if (APP) fromBrowser(); else if (back_ !== 'no') signedIn(back_); if (!$('login').open) lgStart(); setTimeout(loadBus, 1500); setTimeout(findServer, 900); setTimeout(loadExits, 300);
  } catch (e) { ready_(); console.error(e); $('list').innerHTML = '<p class="msg">The timetable did not load. Check your connection and open the app again.</p>'; }
}
firstScreen();
window.claude?.hot?.ready ? window.claude.hot.ready(start) : start();
if ('serviceWorker' in navigator && top_ && location.protocol === 'https:' && !location.hostname.includes('claude') && !/NIndicatorApp/.test(navigator.userAgent)) {
  navigator.serviceWorker.register('sw.js').catch(() => {}); navigator.storage?.persist?.().catch(() => {});
  navigator.serviceWorker.ready.then(() => { kept = true; install(); });
}
}
