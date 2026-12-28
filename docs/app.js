{
const $ = id => document.getElementById(id), esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const load = (k, d) => { try { return JSON.parse(localStorage.getItem('ni-' + k)) ?? d; } catch { return d; } };
const keep = (k, v) => { try { localStorage.setItem('ni-' + k, JSON.stringify(v)); } catch {} if (k === 'saved' || Account.KEYS.includes(k)) keep.told?.(); };
{ const t = load('theme', ''); if (t) document.documentElement.dataset.theme = t; window.Phone?.look?.(t); }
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
  $('day').value = S.day; $('time').value = S.time; $('day').min = T.meta.from_; $('day').max = T.meta.to; $('now').setAttribute('aria-pressed', S.now); $('now').textContent = S.now ? 'Leave now' : 'Now'; $('day').hidden = $('time').hidden = S.now; $('later').hidden = !S.now;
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
  const d = j.trains === 1 ? `${L[0].j - L[0].i} stops · to ${esc(T.stops[L[0].L.s.at(-1)].n)}` : `Change at ${changes(j).join(', ')}`;
  return `<button class="tr" data-j="${i}"><span class="t">${tms(j.dep)}</span><span class="m">${L.map(l => badge(l.r)).join('')}${j.speed ? `<span class="sp ${j.speed}">${j.speed}</span>` : ''}${mark(L[0])}</span><span class="r">${tm(j.arr)}<small>${dur(j.arr - j.dep)}</small></span><span class="d">${d}</span>${S.now && left < 5400 && left >= 0 ? `<span class="r"><small><i>in ${mins(left)} min</i></small></span>` : ''}</button>`;
}
const walking = j => j.legs.filter(l => l.outside === 1 || l.outside === 3).reduce((n, l) => n + l.walk, 0);
const changes = j => j.legs.slice(1).filter(l => l.trip).map(l => { const n = j.legs.indexOf(l), b = j.legs[n - 1]; return stop(b.trip ? b.to : b.from); });
function way(o, i, day, on) {
  const w = walking(o), L = o.legs.filter(l => l.trip);
  return `<button class="tr way" data-o="${i}"${on ? ' aria-current="true"' : ''}><span class="t">${tms(o.dep)}</span><span class="m">${L.map(l => badge(l.r)).join('')}${tags(o)}</span><span class="r">${tm(o.arr)}<small>${dur(o.arr - o.dep)}</small></span><span class="d">Via ${stop(o.legs.find(l => l.outside)?.[S_path(o)] || L.at(-1).from)}${w ? `, ${Math.round(w / 60)} min walk` : ''}</span><span class="r"><small>${mi(o)} · ${cost(T.fare(o, day))}</small></span></button>`;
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
function ways(day, t, j) {
  const list = byDoor(day, t, j), fits = o => o && !((S.toAt && !o.legs.at(-1).trip) || (S.fromAt && !o.legs[0].trip)), add = o => { if (!list.some(x => sameWay(x, o))) list.push(o); };
  const q = T.plan(day, S.from, S.to, t, null, 4, 0), s = T.shortest(day, S.from, S.to, t, !!(S.fromAt || S.toAt)), least = () => Math.min(...list.map(ground));
  if (fits(q) && q.arr <= j.arr - 60) add(q); if (T.systems(S.from, S.to)) { const r = T.plan(day, S.from, S.to, t, null, 4, 240, true); if (fits(r) && r.arr <= Math.min(...list.map(o => o.arr)) - 300) add(r); } if (fits(s) && s.arr < j.arr + 3600 && ground(s) < least() - 80) add(s);
  const a = Math.min(...list.map(o => o.arr)), m = least(), fast = list.find(o => o.arr < a + 60), short = list.filter(o => ground(o) < m + 80).sort((x, y) => x.arr - y.arr)[0];
  for (const o of list) { o.fast = o === fast; o.short = o === short; } return [list[0], ...list.slice(1).sort((x, y) => (y.fast * 2 + y.short) - (x.fast * 2 + x.short))];
}
const tags = o => (o.fast ? '<span class="tg f">Fastest</span>' : '') + (o.short ? '<span class="tg">Shortest</span>' : '');
const ic = d => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`;
const ICON = { walk: ic('M12 2 20 21l-8-4-8 4Z'), steps: ic('M9 6h11M9 12h11M9 18h11M4 6h.01M4 12h.01M4 18h.01'), map: ic('m3 6 6-3 6 3 6-3v15l-6 3-6-3-6 3ZM9 3v15M15 6v15'), bell: ic('M6 9a6 6 0 0 1 12 0c0 6 2.500 7 2.500 7h-17S6 15 6 9M10 20a2.200 2.200 0 0 0 4 0'), share: ic('M12 15V3M8 7l4-4 4 4M5 12v8h14v-8') };
// The trip at a glance: one bar for each train, as long as the ride, with dots for the walks between them
function strip_(j) {
  const w = (s, c, x = '') => `<i class="${c}" style="flex-grow:${Math.max(2, Math.round(s / 60))}${x}">`, foot = s => s > 0 ? w(s, 'f') + '</i>' : '';
  return `<div class="jr">${foot(lead())}${j.legs.map(l => l.trip ? `${w(l.arr - l.dep, 'r', `;--c:${T.routes[l.r].c}`)}${badge(l.r)}</i>` : foot(l.walk)).join('')}${foot(tail())}</div>`;
}
function trains() {
  if (!T) return; form();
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
  const hero = early ? '' : `<button class="hero" data-j="0"><div class="top">${S.now && left < 5940 ? `<span class="big">${mins(left)}<small>min</small></span>` : `<span class="big">${tms(j.dep)}</span>`}<div><b>${tm(j.dep)} from ${stop(L[0].from)}</b>${mark(L[0])}</div></div>${strip_(j)}<span>${ends ? `${lead() ? `Leave by ${tm(j.dep - lead())} · ` : ''}At the door ${tm(j.arr + tail())} · ${cost(f)}`.replace('At the door', tail() ? 'At the door' : 'Arrives') : `Arrives ${tm(j.arr)} · ${dur(j.arr - j.dep)} · ${cost(f)}`}</span>${opts.length ? `<div class="tgs">${tags(j)}<span>${mi(j)}</span></div>` : ''}</button><div class="acts"><button data-j="0">${ICON.steps}<span>Steps</span></button><button data-act="map">${ICON.map}<span>Map</span></button><button data-act="alerts">${ICON.bell}<span>Alerts</span></button><button data-act="share">${ICON.share}<span>Share</span></button></div>${S.now ? `<div class="gos"><button data-act="guide">${ICON.walk}<span><b>Guide me to the train</b><small>The right entrance, and if you will make it</small></span></button></div>` : ''}`;
  const others = !early && opts.length > 1 ? `<h2>Other ways to go</h2><div class="card">${opts.slice(1).map((o, i) => way(o, i + 1, w.day)).join('')}</div>` : '', rows = shown.map((x, i) => i || early ? row(x, i, w.s) : '').join('');
  bar();
  $('list').innerHTML = door() + (stepOn ? liftNote(j) : '') + hero + others + (rows && !early ? '<h2>Later</h2>' : '') + (rows ? `<div class="card">${rows}</div>` : '') + `<div class="more">${early ? '<button data-act="now">Back to the next trains</button>' : '<button data-act="later">Later trains</button><button data-act="day">Whole day</button>'}</div>` + '<div id="alt"></div>'; alt(w, j);
}
function board() {
  if (!T) return; form(); for (const b of $('seg').children) b.setAttribute('aria-pressed', b.dataset.seg === S.seg); if (S.seg !== 'rail') return S.seg === 'bus' ? busBoard() : bikeBoard();
  const w = S.now ? clock() : when(), c = clock(), boat = T.places[S.stn].sys === 'fry', long = !['sub', 'path'].includes(T.places[S.stn].sys), span = long ? '3 hours' : '90 minutes', list = T.board(c.day, S.stn, c.s, long ? 10800 : 5400), g = {};
  for (const d of list) (g[d.r + '|' + d.to] ||= []).push(d);
  const rows = Object.values(g).sort((a, b) => a[0].r.localeCompare(b[0].r) || a[0].dep - b[0].dep);
  const by = S.stnAt && A ? `<h2>Stations near ${S.stnAt.me ? 'you' : esc(S.stnAt.label)}</h2>` + A.near(S.stnAt, S.stnAt.area).map(o => `<button class="near" data-ns="${o.id}"${o.id === S.stn ? ' aria-current="true"' : ''}><b>${sname(o)}</b><span>${min(o.walk)} walk</span><small>${badges(T.places[o.id].routes)}</small></button>`).join('') : ''; if (S.stnAt && !A) addresses().then(a => a && board());
  $('board').innerHTML = by + access(S.stn) + said_([S.stn]) + tellBox(S.stn) + `<h2>Next ${boat ? 'ferries' : 'trains'}${S.stnAt ? ` at ${esc(T.places[S.stn].name)}` : ''}, ${tm(c.s)}</h2>` + notes(c.day) + (rows.length ? '<div class="card">' + rows.map(x => `<button class="tr bd" data-b="${list.indexOf(x[0])}">${badge(x[0].r)}<span class="m"><b>${stop(x[0].to)}</b>${mark(x[0])}${x[0].trip.track?.[x[0].from] ? `<span class="tk">Track ${esc(x[0].trip.track[x[0].from])}</span>` : ''}</span><span class="t">${mins(x[0].dep - c.s)}<small>min</small></span><span class="d">${x.length > 1 ? 'Then ' + x.slice(1, 4).map((d, n, a) => n < a.length - 1 ? parts(d.dep)[0] : tm(d.dep)).join(', ') : `No other in the next ${span}`}</span><span class="r">${tm(x[0].dep)}</span></button>`).join('') + '</div>' : `<p class="msg">No ${boat ? 'ferries' : 'trains'} in the next ${span}.</p>`) + '<div class="more"><button data-act="fromhere">Plan a trip from here</button></div>';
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
  return rows.length ? `<div class="lifts bad"><p><b>Check the elevators before you go.</b></p>${rows.join('')}</div>` : `<div class="lifts"><p>${on ? mta.length ? 'Step-free all the way. The MTA reports no subway elevator out of service on this trip.' : 'Step-free all the way.' : 'Step-free all the way when the elevators are working. Live elevator status shows in the Android app.'}${tail_}</p></div>`;
}
// One line about a station, and its elevators
function access(id) {
  if (!ACC) { stepReady(); return ''; } const P = T.places[id], yes = P.stops.filter(s => ACC.ok[s] === 1), part = P.stops.filter(s => ACC.ok[s] && ACC.ok[s] !== 1), { on, l } = outs(P.stops), bad = l.filter(x => x.out);
  const lines = s => badges(T.stops[s].routes), say_ = !yes.length && !part.length ? 'Not step-free' : yes.length === P.stops.length ? 'Step-free station' : 'Step-free for some trains only';
  const which = yes.length === P.stops.length || !yes.length && !part.length ? '' : `<p>${[...yes.map(s => `${lines(s)} step-free`), ...part.map(s => `${lines(s)} ${half(s)} only`), ...P.stops.filter(s => !ACC.ok[s]).map(s => `${lines(s)} not step-free`)].join('<br>')}</p>`;
  if (!l.length && !which) return `<p class="acc${yes.length ? ' y' : ''}">${say_}</p>`;
  return `<details class="acc${yes.length || part.length ? ' y' : ''}"${access.open === id ? ' open' : ''} data-acc="${id}"><summary><span>${say_}</span>${bad.length ? `<b>${bad.length === 1 ? '1 elevator out of service' : `${bad.length} elevators out of service`}</b>` : ''}</summary>${which}${l.length ? `<ul>${[...bad, ...l.filter(x => !x.out)].map(x => `<li><b class="${x.out ? 'no' : ''}">${x.out ? 'Out of service' : on ? 'Working' : 'Elevator'}</b> <span data-raw>${esc(x.serves)}</span>${x.out ? `<small>${backAt(x.out)}</small>` : ''}</li>`).join('')}</ul>${on ? '' : '<p>Live elevator status shows in the Android app.</p>'}` : ''}</details>`;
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
function sheet(title, body, search) { $('st').textContent = title; $('sq').hidden = !search; $('sb').innerHTML = body; if (!$('sheet').open) $('sheet').showModal(); $('sb').scrollTop = 0; }
function legHTML(l, whole) {
  const L = l.L, r = T.routes[l.r], a = whole ? 0 : l.i, z = whole ? L.s.length - 1 : l.j;
  return `<div class="leg" style="--c:${r.c}"><h3>${badge(l.r)} ${esc(l.r[0] === 'P' || r.rail ? r.n : 'to ' + T.stops[L.s.at(-1)].n)}</h3>` + L.s.slice(a, z + 1).map((s, n) => { const k = a + n, e = k === l.i || k === l.j; return `<time class="${e ? 'e' : ''}">${tm(l.trip.b + l.trip.rel[k])}</time><i class="${n ? k === z ? 'z' : '' : 'a'}"></i><span class="${e ? 'e' : whole && k < l.i ? 'off' : ''}">${stop(s)}</span>`; }).join('') + '</div>';
}
// Pick a journey: remember it for the map and explain it step by step
function open_(list, i) { other = null; sel = { key: S.from + S.to, list, i }; plain_ = false; detail(list[i]); }
function steps(j) {
  let n = 0; const out = [], a = j.legs[0].from, z = j.legs.at(-1).to;
  if (S.fromAt && ends?.pick) out.push({ n: ++n, at: a, door: 'from', t: `Walk to ${stop(a)}`, d: `From ${said('from')}, about ${Math.round(lead() / 60)} minutes (${miles(ends.pick.from.m)}), heading ${heading(S.fromAt, stn(ends.pick.from))}.${gateSays(gate(a, S.fromAt, true, dirIn(j.legs[0])), true)}<br>Leave by ${tm(j.dep - lead())}.<br>${guide(S.fromAt, gate(a, S.fromAt, true, dirIn(j.legs[0])) || stn(ends.pick.from))}` });
  j.legs.forEach((l, k) => {
    if (l.trip) {
      const r = T.routes[l.r], end = T.stops[l.L.s.at(-1)].n, c = l.j - l.i;
      out.push({ n: ++n, at: l.from, end: l.to, t: `Take ${badge(l.r)} to ${esc(end)}`, d: `Get on at <b>${stop(l.from)}</b> at ${tm(l.dep)}. ${mark(l)}${l.trip.track?.[l.from] ? ` <b>Track ${esc(l.trip.track[l.from])}</b>` : ''}<br>Get off at <b>${stop(l.to)}</b> at ${tm(l.arr)}, ${c === 1 ? 'the next stop' : `${c} stops later`}.${r.rail ? `<br>${esc(r.n)}${l.r.startsWith('fyR') ? ' ferry' : l.trip.num ? `, train ${l.trip.num}` : ''}. ${l.r.startsWith('fyR') ? 'Buy the ticket in the NYC Ferry app or at the machine on the dock' : 'Buy your ticket before you board'}.` : ''}`, leg: l });
      const x = j.legs[k + 1]; if (x?.trip) out.push({ n: ++n, at: l.to, t: `Change trains at ${stop(l.to)}`, d: `Your next train leaves at ${tm(x.dep)}.` });
    } else if (l.outside === 2) out.push({ n: ++n, at: l.from, t: 'Take the Staten Island Ferry', d: `Free. Allow about ${l.walk / 60} minutes with the wait.` });
    else if (l.outside) out.push({ n: ++n, at: l.from, t: `Walk to ${stop(l.to)}${SYS[T.stops[l.to].s] ? ` (${SYS[T.stops[l.to].s]})` : ''}`, d: l.outside === 3 ? `About ${l.walk / 60} minutes, inside the same building. Go out through the gates and follow the signs.` : `About ${l.walk / 60} minutes, outside. It is a separate station.` });
    else out.push({ n: ++n, at: l.from, t: `Change trains at ${stop(l.from)}`, d: l.walk && T.stops[l.from].n !== T.stops[l.to].n ? `Follow the signs inside to ${stop(l.to)}, about ${Math.max(1, Math.round(l.walk / 60))} minutes.` : `Allow about ${Math.max(1, Math.round(l.walk / 60))} minutes.` });
  });
  if (S.toAt && ends?.pick) out.push({ n: ++n, at: z, door: 'to', t: `Walk to ${said('to')}`, d: `About ${Math.round(tail() / 60)} minutes (${miles(ends.pick.to.m)}), heading ${heading(stn(ends.pick.to), S.toAt)} from the station.${gateSays(gate(z, S.toAt, false, dirOut(j.legs.at(-1))))}<br>${guide(gate(z, S.toAt, false, dirOut(j.legs.at(-1))) || stn(ends.pick.to), S.toAt)}` });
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
  sheet(`${S.fromAs || plain(S.from)} → ${S.toAs || plain(S.to)}`, `<p class="msg"><b>${tm(t0)} to ${tm(t1)}</b>, ${dur(t1 - t0)}. Distance ${mi(j)}. Fare: ${bill(f, j)}.${w ? ` Includes ${Math.round(w / 60)} minutes of walking.` : ''}</p>${stepOn ? liftNote(j) : ''}${S.now ? said_([...new Set(j.legs.filter(l => l.trip).flatMap(l => [T.stops[l.from].c, T.stops[l.to].c]))], true) : ''}<button class="act map" data-map="1">Show this route on the map</button><div class="two"><button data-alerts="1">Alerts</button><button data-share="1">Share this trip</button></div>${S.now ? '<div class="two"><button data-guide="1">Guide me to the train</button><button data-start="1">Start this trip</button></div>' : ''}` +
    st.map(s => `<div class="step"><i>${s.n}</i><div><h3>${s.t}</h3><p>${s.d}</p>${s.leg ? `<details><summary>All stops</summary>${legHTML(s.leg)}</details>` : ''}</div></div>`).join('') +
    `<div class="step"><i class="end">✓</i><div><h3>Arrive ${tm(t1)}</h3><p>${S.toAt ? `${esc(S.toAs)}, ${esc(S.toAt.area)}` : S.toAs ? `${esc(S.toAs)} is by ${stop(j.legs.at(-1).to)}.${gateSays(gate(j.legs.at(-1).to, placeAt('to'), false, dirOut(j.legs.at(-1))))}` : stop(j.legs.at(-1).to)}</p></div></div>`);
}
let picking;
function pick(which) {
  picking = which; sheet({ from: 'Where from?', to: 'Where to?', stn: 'Station, address or bus', home: 'Where is home?', work: 'Where is work?', lost: 'Which station are you in?' }[which], '', true); $('q').value = ''; find(''); $('q').focus();
}
function find(q) {
  const n = s => s.toLowerCase().replace(/street/g, 'st').replace(/avenue|ave\b/g, 'av').replace(/(\d)(st|nd|rd|th)\b/g, '$1').replace(/[^a-z0-9]+/g, ' ').trim(), k = n(q);
  const line = (id, extra) => { const p = T.places[id]; return `<button class="res" data-p="${id}" data-as="${esc(extra || '')}"><b>${extra ? esc(extra) : esc(p.name) + (SYS[p.sys] ? ` (${SYS[p.sys]})` : '')}</b>${extra || p.names.length > 1 ? `<small>${extra ? 'Get off at ' + esc(p.name) : 'also ' + esc(p.names.slice(1).join(', '))}</small>` : ''}${badges(p.routes)}</button>`; };
  let html;
  if (!k) { addresses(); find.at = recentAt; } if (picking === 'stn') loadBus();
  const home = recentAt.length ? '<h3 class="grp">Addresses you used</h3>' + recentAt.map((x, i) => `<button class="res" data-at="${i}"><b>${esc(x.label)}</b><small>${esc(x.area)}</small></button>`).join('') + '<h3 class="grp">Stations</h3>' : '';
  const me = '<button class="res me" data-me="1"><svg viewBox="0 0 24 24"><path d="M12 2v4M12 18v4M2 12h4M18 12h4"/><circle cx="12" cy="12" r="5"/></svg><span><b>Use my location</b><small id="mesay">' + (picking === 'stn' ? 'Stations, buses and bikes near you' : 'Find the best station near you') + '</small></span></button>';
  if (!k) html = (picking === 'lost' ? '' : me) + `<p class="tip">${picking === 'stn' ? 'Type a station, an address, or a bus such as M15 or 40.' : picking === 'lost' ? 'Type the name on the station wall.' : 'Type a station, a famous place, or an address such as 11 Wall Street.'}</p>` + (picking === 'lost' ? '' : home) + [...new Set([...recent, 'PHAR', 'PWTC', 'P33S', 'PJSQ', '127', '631', 'A28'].map(x => T.stops[x]?.c).filter(Boolean))].slice(0, 12).map(id => line(id)).join('');
  else {
    const hit = Object.values(T.places).map(p => { const ns = p.names.map(n), s = Math.min(...ns.map((x, i) => x === k ? 0 : x.startsWith(k) ? 1 + i * .1 : (' ' + x).includes(' ' + k) ? 2 : k.split(' ').every(w => (' ' + x).includes(' ' + w)) ? 3 : 9)); return [s < 9 && p.sys === 'path' ? s - .5 : s < 9 && p.sys !== 'sub' ? s + .05 : s, p]; }).filter(x => x[0] < 9).sort((a, b) => a[0] - b[0] || a[1].name.localeCompare(b[1].name, 'en', { numeric: true })).slice(0, 40);
    const pl = (['stn', 'lost'].includes(picking) ? [] : places).filter(p => n(p.n).includes(k)).map(p => line(T.stops[p.s].c, p.n)), st = hit.map(x => line(x[1].id)), exact = hit.filter(x => x[0] <= .05).length;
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
  if (picking === 'home' || picking === 'work') { const c = at.me && A ? crossing(at.y, at.x) : []; return (picking === 'work' ? setWork : setHome)([A ? A.near(at, at.area)[0].id : S.from, '', { label: at.me ? c.join(' and ') || at.street || at.area : at.label, area: at.area, y: at.y, x: at.x }]); }
  if (picking === 'stn') { S.stnAt = at; if (A) S.stn = A.near(at, at.area)[0].id; } else put(picking, A ? A.near(at, at.area)[0].id : S[picking], '', at); if (!at.me) recentAt = [at, ...recentAt.filter(x => spotKey('', x) !== spotKey('', at))].slice(0, 5); keep('recent-at', recentAt);
  $('sheet').close(); count = 8; early = false; door.open = ''; remember(); picking === 'stn' ? board() : trains();
}
function choose(id, as) {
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
  $('about').textContent = `${canLive ? 'Live times come from the MTA and PATH live feeds and are marked Live. Other times are printed timetables.' : 'Times are printed timetables, not live positions.'} Subway: MTA timetable for 1 November 2026 to 15 May 2027. LIRR: to 28 February 2027. Metro-North: to 22 May 2027. NJ Transit: to 1 May 2027. NYC Ferry: its timetable of 26 December 2026. City buses: MTA timetable to 2 January 2027, used here for later dates too. NJ Transit buses: the ones that stop near Harrison or a PATH station in New Jersey. Citi Bike: its station list of December 2026. Railroad fares: MTA tables of January and July 2026. PATH: its timetable for 22 December 2026 to 26 March 2027, used here for later dates too. Step-free stations and elevators: MTA and NJ Transit lists. Subway entrances: MTA list on data.ny.gov. Other entrances, one-direction stairs and the small street map: © OpenStreetMap contributors, December 2026, under the Open Database License. Walking times are estimates. Addresses: Overture Maps Foundation, December 2026, from New York City open data and the US National Address Database. They are stored in the app, so what you type, and your location, stay on your phone unless you tap a Google Maps link.${SERVER ? ' A rider report sends only the station and your choice. It has no name and is deleted within a day.' : ''}${ACCOUNTS ? ' If you sign in, your name, email, saved trips, home, work and settings are also kept in your account, with any address in them, until you delete it.' : ''} N-Indicator is not connected to the MTA, PATH, NJ Transit or m-Indicator.`;
  if (ABOUT[Lang.now]) $('about').textContent = ABOUT[Lang.now] + (SERVER ? { es: ' Un aviso de pasajero envía solo la estación y su elección. No lleva nombre y se borra en un día.', hi: ' यात्री की सूचना में सिर्फ़ स्टेशन और आपकी पसंद भेजी जाती है। उसमें नाम नहीं होता और वह एक दिन में मिटा दी जाती है।' }[Lang.now] : '') + (ACCOUNTS ? { es: ' Si inicia sesión, su nombre, su correo, sus viajes guardados, su casa, su trabajo y sus ajustes también se guardan en su cuenta, con las direcciones que tengan, hasta que la elimine.', hi: ' साइन इन करने पर आपका नाम, ईमेल, सेव की गई यात्राएँ, घर, काम की जगह और सेटिंग, उनमें दिए पतों के साथ, आपके खाते में भी रहती हैं, जब तक आप खाता न मिटाएँ।' }[Lang.now] : ''); for (const [b, h, t] of [['homeb', HOME, 'Set my home'], ['workb', WORK, 'Set my work']]) $(b).textContent = h ? h[2]?.label || h[1] || plain(h[0]) : t; $('voice').value = voice ? '1' : ''; $('lang').value = Lang.now; $('theme').value = load('theme', ''); $('lnote').hidden = Lang.now === 'en';
  taxi(); install(); account();
}
const ABOUT = {
  es: 'Los horarios son oficiales: metro hasta el 15 de mayo de 2027, LIRR hasta el 28 de febrero, Metro-North hasta el 22 de mayo, NJ Transit hasta el 1 de mayo, PATH hasta el 26 de marzo y autobuses de la MTA hasta el 2 de enero de 2027. Para fechas posteriores se repite el último horario. Los tiempos a pie son aproximados. Direcciones: Overture Maps Foundation, diciembre de 2026. Entradas y calles: © colaboradores de OpenStreetMap, licencia ODbL. Todo se guarda en la app: lo que escribe y su ubicación no salen del teléfono, salvo si abre un enlace de Google Maps. N-Indicator no está vinculada a la MTA, PATH, NJ Transit ni m-Indicator.',
  hi: 'समय-सारणी आधिकारिक है: सबवे 15 मई 2027 तक, LIRR 28 फ़रवरी तक, Metro-North 22 मई तक, NJ Transit 1 मई तक, PATH 26 मार्च तक और MTA बसें 2 जनवरी 2027 तक। उसके बाद की तारीख़ों पर आख़िरी समय-सारणी दोहराई जाती है। पैदल का समय अनुमान है। पते: Overture Maps Foundation, दिसंबर 2026। प्रवेश द्वार और गलियाँ: © OpenStreetMap योगदानकर्ता, ODbL लाइसेंस। सब कुछ ऐप में ही रहता है: आप जो लिखते हैं और आपकी लोकेशन फ़ोन से बाहर नहीं जाती, जब तक आप Google Maps का लिंक न खोलें। N-Indicator का MTA, PATH, NJ Transit या m-Indicator से कोई संबंध नहीं है।',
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
  if (APP || !top_ || location.hostname.includes('claude')) return;
  const here = kept ? '<p class="ok">Saved on this phone. It opens without internet.</p>' : '';
  $('hs').innerHTML = IOS && !inApp && !load('hs', 0) ? '<div class="msg hs"><b>Put N-Indicator on your Home Screen</b><button class="lnk" data-hs="how">Show me how</button><button class="lnk" data-hs="no">Not now</button></div>' : '';
  if (inApp) { $('install').innerHTML = IOS || here ? `<h2>On this phone</h2>${here}${IOS ? DIFF() : ''}` : ''; return; }
  const ios = IOS;
  $('install').innerHTML = `<h2>Install on this phone</h2>${here}${prompt ? '<button class="act" id="inst" style="width:100%">Install N-Indicator</button>' : ios ? IPHONE + DIFF() : '<p>Open the browser menu and choose Install app or Add to Home screen.</p>'}`;
  const b = $('inst'); if (b) b.onclick = () => { prompt.prompt(); prompt = null; install(); };
}
$('hs').onclick = e => { const k = e.target.dataset.hs; if (k === 'how') sheet('Put it on your Home Screen', IPHONE + DIFF()); if (k === 'no') { keep('hs', 1); install(); } };
// Live times. The Android app fetches the feeds itself; a website reads them directly; inside claude.ai pages the outside world is closed off.
const APP = /NIndicatorApp/.test(navigator.userAgent), canLive = APP || (top_ && !location.hostname.includes('claude')), M = 'https://api-endpoint.mta.info/Dataservice/mtagtfsfeeds/';
const FEED = APP ? { mta: f => 'live/mta' + f, path: () => 'live/path', alerts: () => 'live/alerts', lirr: () => 'live/lirr', mnr: () => 'live/mnr', ferry: () => 'live/ferry', lirralerts: () => 'live/lirralerts', mnralerts: () => 'live/mnralerts', news: () => 'live/news', lifts: () => 'live/lifts' } : { mta: f => M + 'nyct%2Fgtfs' + f, path: () => SERVER ? SERVER + '/path' : 'https://www.panynj.gov/bin/portauthority/ridepath.json', alerts: () => M + 'camsys%2Fsubway-alerts.json', lirr: () => M + 'lirr%2Fgtfs-lirr', mnr: () => M + 'mnr%2Fgtfs-mnr', ferry: () => 'https://nycferry.connexionz.net/rtt/public/utility/gtfsrealtime.aspx/tripupdate', lirralerts: () => M + 'camsys%2Flirr-alerts.json', mnralerts: () => M + 'camsys%2Fmnr-alerts.json', news: () => SERVER ? SERVER + '/news' : 'https://www.panynj.gov/bin/portauthority/everbridge/incidents?status=All&department=Path', lifts: () => M + 'nyct%2Fnyct_ene.json' };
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
  const u = Date.now() / 1000, all = [...new Set([...routes].map(Live.feed))], need = all.filter(f => f !== 'njt'), ok = f => f === 'lirr' || f === 'mnr' || f === 'ferry' ? live.rail[f] && u - live.rail[f].t < 300 : f === 'path' ? live.path?.some(m => u - m.seen < 300) : live.feeds[f] && u - live.feeds[f].t < 300, good = need.filter(ok), bad = need.filter(f => !ok(f));
  const at = tm(clock().s); if (navigator.onLine === false) return ['off', 'No internet. These are printed timetable times.'];
  if (!need.length) return ['off', 'NJ Transit and light rail times are printed timetable times.'];
  // PATH and NYC Ferry do not let web pages read their live times
  if (!APP && !good.length && bad.every(f => f === 'path' && !SERVER || f === 'ferry')) return ['off', `${bad.length > 1 ? 'PATH and NYC Ferry live' : bad[0] === 'path' ? 'PATH live' : 'NYC Ferry live'} times show only in the Android app. These are official timetable times.`];
  if (!good.length) return ['off', 'Live times are not available right now. These are printed timetable times.'];
  const lack = [...bad, ...all.filter(f => f === 'njt')]; if (lack.length) return ['part', `Live at ${at}, except ${[...new Set(lack.map(f => ({ path: 'PATH', lirr: 'LIRR', mnr: 'Metro-North', njt: 'NJ Transit', ferry: 'NYC Ferry' })[f] || 'some subway lines'))].join(' and ')}: timetable times.`];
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
let BUS, BIKES, other = null, busy; const HOL = () => base.meta.hol;
const loadBus = () => busy ||= Promise.all([fetch('bus.json').then(r => r.json()), fetch('bikes.json').then(r => r.json())]).then(([b, k]) => { BUS = new Buses(b); BIKES = k.map(([n, y, x, cap, id]) => ({ n, y, x, cap, id })); if ($('sheet').open) return $('q').value && picking === 'stn' && !$('sq').hidden ? find($('q').value) : 0; if (!$('v-trains').hidden && !early) trains(); if (!$('v-stations').hidden) board(); }).catch(e => { console.error(e); busy = null; });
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
const here_ = () => S.stnAt || middle(S.stn), hereName = () => S.stnAt ? S.stnAt.me ? 'you' : S.stnAt.label : plain(S.stn);
function busBoard() {
  if (!BUS) { loadBus(); $('live2').innerHTML = ''; $('board').innerHTML = '<p class="load">Loading the buses…</p>'; return; }
  const c = clock(), list = BUS.around(here_(), 500, c.day, nowMin(c), 90, HOL()), show_ = busBoard.all ? list : list.slice(0, 14); busBoard.list = list.map(x => x.list[0]);
  $('live2').innerHTML = '<p class="lv off"><i></i>Printed bus times. Live bus times are not in this app.</p>';
  $('board').innerHTML = `<h2>Buses near ${esc(hereName())}, ${tm(c.s)}</h2>` + busNote(c.day) + (list.length ? '<div class="card">' + show_.map((x, i) => { const l = x.list; return `<button class="tr bd" data-bb="${i}">${bb(l[0].p.r)}<span class="m"><b>${esc(l[0].p.head)}</b></span><span class="t">${l[0].dep - nowMin(c)}<small>min</small></span><span class="d">${esc(x.s.n)}, ${Buses.foot(x.m)} min walk.${l.length > 1 ? ` Then ${l.slice(1, 4).map(d => bm(d.dep)).join(', ')}` : ''}</span><span class="r">${bm(l[0].dep)}</span></button>`; }).join('') + '</div>' : '<p class="msg">No buses within a short walk in the next 90 minutes. The app has all New York City buses, and the NJ Transit buses that stop near Harrison or a PATH station.</p>') + (list.length > 14 ? `<div class="more"><button data-act="wide">${busBoard.all ? 'Show fewer' : `Show all ${list.length} buses`}</button></div>` : '');
}
const busTimes = (p, b, k, i, j) => { const q = Buses.rel(p, k); return `<div class="leg" style="--c:${p.r.c}">` + p.s.map((s, n) => { const e = n === i || n === j; return `<time class="${e ? 'e' : ''}">${bm(b + q[n])}</time><i class="${n ? n === p.s.length - 1 ? 'z' : '' : 'a'}"></i><span class="${e ? 'e' : n < i || (j != null && n > j) ? 'off' : ''}">${esc(BUS.stops[s].n)}</span>`; }).slice(j == null ? 0 : i, j == null ? undefined : j + 1).join('') + '</div>'; };
function busRun(l) { sheet(`${l.p.r.b} → ${l.p.head}`, `<p class="msg">${bm(l.dep)} from <b>${esc(BUS.stops[l.stop].n)}</b>. Fare: ${busFare(l.p.r)}.</p><div class="more"><button data-br="${l.p.r.i}" data-dir="${l.p.dir}">Whole ${esc(l.p.r.b)} line</button><button data-bs="${l.stop}">All buses at this stop</button></div>${busTimes(l.p, l.b, l.k, l.j)}`); $('sb').querySelector('.e')?.scrollIntoView({ block: 'center' }); }
function busLine(r, dir) {
  const L = BUS.line(r), p = L.find(x => x.dir === dir) || L[0], R = BUS.routes[r], c = clock(), runs = BUS.runs(p, c.day, HOL()).filter(x => x[0] >= 0 && x[0] < 1440).length;
  sheet(`${R.b} bus`, `<p class="msg"><b>${esc(R.n)}</b>. Fare: ${busFare(R)}.</p><div class="more">${L.map(x => `<button data-br="${r}" data-dir="${x.dir}"${x === p ? ' aria-current="true"' : ''}>To ${esc(x.head)}</button>`).join('')}</div>${runs ? '' : '<p class="msg">This direction has no buses today on its main route.</p>'}<p class="tip">Tap a stop for its next buses.</p>${p.s.map(s => `<button class="res st_" data-bs="${s}"><b>${esc(BUS.stops[s].n)}</b></button>`).join('')}`);
}
function busStop(s) {
  const c = clock(), l = BUS.board(s, c.day, nowMin(c), 180, HOL()), g = new Map(); for (const x of l) { const k = x.p.r.i + '|' + x.p.head; g.set(k, [...(g.get(k) || []), x]); }
  sheet(BUS.stops[s].n, `<p class="msg">Next buses at this stop, ${tm(c.s)}. Printed times.</p>` + ([...g.values()].map(x => `<button class="tr" data-br="${x[0].p.r.i}" data-dir="${x[0].p.dir}"><span class="t">${x[0].dep - nowMin(c)}<small>min</small></span><span class="m">${bb(x[0].p.r)}<b>${esc(x[0].p.head)}</b></span><span class="r">${bm(x[0].dep)}</span><span class="d">${x.length > 1 ? 'Then ' + x.slice(1, 5).map(d => bm(d.dep)).join(', ') : 'No other in the next 3 hours'}</span></button>`).join('') || '<p class="msg">No buses here in the next 3 hours.</p>'));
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
  const el = $('alt'); if (!el || early) return; if (!BUS) { loadBus(); return; } const a = endAt('from'), b = endAt('to'), m = metres(a, b), t = Math.ceil(w.s / 60), last = j ? (j.arr + tail()) / 60 + 30 : Infinity;
  const L = m < 250 ? [] : BUS.direct(a, b, w.day, t, HOL()).filter(o => o.end <= last).map(o => ({ ...o, start: o.b, kind: 'bus', a, b })), nj = p => p.x < -74.022 && p.y > 40.65, isle = p => p.y > 40.683 && p.y < 40.6945 && p.x < -74.01 && p.x > -74.027;
  if (!stepOn && m > 500 && m < 6500 && nj(a) === nj(b) && isle(a) === isle(b)) { docks(); const f = freshDocks(), p = bikesNear(a, 500, 6), q = bikesNear(b, 500, 6), p1 = p.find(x => !f || (bikeState(x.b)?.on && bikeState(x.b).bikes + bikeState(x.b).e > 0)), q1 = q.find(x => !f || bikeState(x.b)?.free > 0); if (p1 && q1 && p1.b !== q1.b) { const d = metres(p1.b, q1.b) * 1.35, ride = Math.max(2, Math.round(d / 220)); L.push({ kind: 'bike', a, b, p: p1, q: q1, d, ride, w0: Buses.foot(p1.m), w1: Buses.foot(q1.m), dep: t + Buses.foot(p1.m), end: t + Buses.foot(p1.m) + ride + Buses.foot(q1.m) }); } }
  alt.list = L; el.innerHTML = L.length ? '<h2>Without a train</h2><div class="card">' + L.map((o, i) => o.kind === 'bus' ? `<button class="tr way" data-alt="${i}"><span class="t">${tms(o.dep * 60 + 86400)}</span><span class="m">${bb(o.p.r)}<b>Bus, no change</b></span><span class="r">${bm(o.end)}<small>${o.end - o.dep + o.w0} min</small></span><span class="d">From ${esc(BUS.stops[o.p.s[o.i]].n)}, ${o.w0 + o.w1} min walk in all</span></button>` : `<button class="tr way" data-alt="${i}"><span class="t">${o.ride}<small>min</small></span><span class="m"><span class="b p" style="background:#0A5CA8;color:#fff">Citi Bike</span></span><span class="r">${bm(o.end)}<small>${o.end - o.dep + o.w0} min</small></span><span class="d">From ${esc(o.p.b.n)}, about ${(o.d / 1609).toFixed(1)} mi</span></button>`).join('') + '</div>' : '';
}
const endName = end => S[end + 'At']?.me ? 'where you are' : S[end + 'As'] || plain(S[end]);
function otherSheet(o) {
  otherSheet.o = o; const st = (n, t, d) => `<div class="step"><i>${n}</i><div><h3>${t}</h3><p>${d}</p></div></div>`, gm = (a, b, how) => guide(a, b).replace('walking', how); let h;
  if (o.kind === 'bus') { const p = o.p, x = BUS.stops[p.s[o.i]], y = BUS.stops[p.s[o.j]], n = o.j - o.i; h = `<p class="msg"><b>${bm(o.dep - o.w0)} to ${bm(o.end)}</b>, ${o.end - o.dep + o.w0} min. Fare: ${busFare(p.r)}. These are printed times, and buses can run late in traffic.</p>` + busNote(when().day) + '<button class="act map" data-omap="1">Show this route on the map</button>' + st(1, `Walk to the bus stop at ${esc(x.n)}`, `About ${o.w0} min from ${esc(endName('from'))}.<br>${guide(o.a, x)}`) + st(2, `Take the ${bb(p.r)} to ${esc(p.head)}`, `Get on at ${bm(o.dep)}. Get off at <b>${esc(y.n)}</b> at ${bm(o.arr)}, ${n === 1 ? 'the next stop' : `${n} stops later`}.`) + `<details><summary>All stops</summary>${busTimes(p, o.start, o.k, o.i, o.j)}</details>` + st(3, `Walk to ${esc(endName('to'))}`, `About ${o.w1} min.<br>${guide(y, o.b)}`); }
  else { const f = freshDocks(), s = f && bikeState(o.p.b), e = f && bikeState(o.q.b); h = `<p class="msg"><b>About ${o.end - o.dep + o.w0} min</b>, with ${o.ride} min of riding over about ${(o.d / 1609).toFixed(1)} miles. Without a membership: $4.99 to unlock, and e-bikes are charged by the minute.</p><button class="act map" data-omap="1">Show this route on the map</button>` + st(1, `Walk to ${esc(o.p.b.n)}`, `About ${o.w0} min.${s ? ` It has ${some_(s.bikes, 'bike')} and ${some_(s.e, 'e-bike')} now.` : ''}<br>${guide(o.a, o.p.b)}`) + st(2, `Ride to ${esc(o.q.b.n)}`, `About ${o.ride} min.${e ? ` It has ${some_(e.free, 'free dock')} now.` : ''}<br>${gm(o.p.b, o.q.b, 'bicycling')}`) + st(3, `Walk to ${esc(endName('to'))}`, `About ${o.w1} min.`); }
  sheet(`${S.fromAs || plain(S.from)} → ${S.toAs || plain(S.to)}`, h);
}
// A bus or bike trip on the map, drawn in true directions like the suburban trips
async function otherMap() {
  const o = other; if (!(await useMap('far'))) return; const m = $('map'), svg = m.querySelector('svg'); m.querySelector('#hl')?.remove();
  const pts = (o.kind === 'bus' ? o.p.s.slice(o.i, o.j + 1).map(s => BUS.stops[s]) : [o.p.b, o.q.b]).map(spotOf), A0 = spotOf(o.a), B0 = spotOf(o.b), c = o.kind === 'bus' ? o.p.r.c : '#0A5CA8', all = [A0, ...pts, B0], X = all.map(p => p[0]), Y = all.map(p => p[1]), d = l => 'M' + l.map(p => p.join(' ')).join('L');
  $('rbar').hidden = false; $('rbar').innerHTML = `<div class="rh"><b>${esc(S.fromAs || plain(S.from))} → ${esc(S.toAs || plain(S.to))}</b><button data-r="steps">Steps</button><button data-r="clear">Clear</button></div><p>${o.kind === 'bus' ? bb(o.p.r) : 'Citi Bike'} ${bm(o.dep - o.w0)} to ${bm(o.end)}, ${o.end - o.dep + o.w0} min</p>`;
  const x0 = Math.min(...X), x1 = Math.max(...X), y0 = Math.min(...Y), y1 = Math.max(...Y), w = Math.min(9000, Math.max(least(), Math.min((m.clientWidth - 90) / (x1 - x0 + 8), (m.clientHeight - 130) / (y1 - y0 + 8)) * VB[2])), u = VB[2] / w, cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, half = m.clientWidth * u / 2 - 6 * u, g = document.createElementNS('http://www.w3.org/2000/svg', 'g'); g.id = 'hl';
  const low = A0[1] > B0[1], tag = (p, t, up, end) => { const W1 = (t.length * 8 + 22) * u, H = 28 * u, x = Math.min(cx + half - W1, Math.max(cx - half, p[0] - W1 / 2)), y = p[1] + (up ? -44 : 16) * u; return `<rect x="${x}" y="${y}" width="${W1}" height="${H}" rx="${7 * u}" fill="#fff" stroke="${end ? '#0a7a3d' : '#111'}" stroke-width="${2 * u}"/><text x="${x + W1 / 2}" y="${y + 19 * u}" font-size="${14 * u}" font-weight="700" text-anchor="middle" fill="#111">${esc(t)}</text>`; };
  g.innerHTML = `<rect x="${VB[0]}" y="${VB[1]}" width="${VB[2]}" height="${VB[3]}" fill="#fff" opacity=".88"/><path d="${d(pts)}" fill="none" stroke="#111" stroke-width="${11 * u}" stroke-linejoin="round" stroke-linecap="round"/><path d="${d(pts)}" fill="none" stroke="${c}" stroke-width="${7 * u}" stroke-linejoin="round" stroke-linecap="round"/><path d="${d([A0, pts[0]])}${d([pts.at(-1), B0])}" fill="none" stroke="#111" stroke-width="${4 * u}" stroke-dasharray="${u} ${7 * u}" stroke-linecap="round"/>${[pts[0], pts.at(-1)].map(p => `<circle cx="${p[0]}" cy="${p[1]}" r="${6 * u}" fill="#fff" stroke="#111" stroke-width="${3 * u}"/>`).join('')}${[A0, B0].map(p => `<circle cx="${p[0]}" cy="${p[1]}" r="${8 * u}" fill="#D93A30" stroke="#fff" stroke-width="${3 * u}"/>`).join('')}<g pointer-events="none">${tag(A0, S.fromAs || plain(S.from), !low)}${tag(B0, S.toAs || plain(S.to), low, true)}</g>`;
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
  return lastGood.scan(base.journeys(day, from, to, start, 60, 86400 + 4 * 3600));
}
lastGood.night = (day, from, to, now) => lastGood.scan(base.journeys(day, from, to, now, 30, 4 * 3600));
lastGood.scan = list => {
  if (!list.length) return null; const gaps = list.slice(1, 7).map((x, i) => x.dep - list[i].dep).sort((a, b) => a - b), usualGap = gaps[gaps.length >> 1] || 0, limit = Math.max(1500, usualGap * 1.8), run = list.map(j => j.arr - j.dep), usual = Math.min(...run.slice(0, 6));
  for (let i = 0; i < list.length - 1; i++) { const gap = list[i + 1].dep - list[i].dep, slow = Math.min(...run.slice(i + 1, i + 4)) - usual; if (gap >= limit) return { dep: list[i].dep, why: `After it the next one is at ${tm(list[i + 1].dep)}.` }; if (slow >= 900) return { dep: list[i].dep, why: `After it the trip takes about ${Math.round(slow / 60)} min longer.` }; }
  const z = list.at(-1); return list.length < 30 && 28 * 3600 - z.dep % 86400 - (z.dep < 43200 ? 86400 : 0) > limit ? { dep: z.dep, why: 'It is the last one tonight.' } : null;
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
    (z ? item('last', 'Last good train tonight', `The ${tm(z.dep)}. ${esc(z.next)} ${late([z]) ? 'It is too late for a warning.' : window.Phone ? `Rings at ${clockAt(z)}.` : `Set it for ${clockAt(z)}.`}`, !window.Phone || late([z])) : `<p class="msg">Last train: this trip has trains all night with no long gap, so there is no last train to miss.</p>`) +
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
window.closePanel = () => { if (!$('sheet').open) return false; $('sheet').close(); return true; };
window.fromPhone = (what, ok) => { if (what === 'signin') return T && fromBrowser(); if (what === 'voice') return noTongue(); if (what !== 'notify') return; const k = alerts.want; alerts.want = null; alerts.off = !ok; if (ok && k) add(build(k, alerts.j)); if ($('sheet').open && alerts.j) alerts(alerts.j); };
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
const TONGUE = { en: 'en-US', es: 'es-US', hi: 'hi-IN' };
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
  if (!['guide', 'lost'].includes(G.on) || !$('arrow') || G.back == null) return; const h = facing(), to = h == null ? G.back : Guide.turn(h, G.back); G.rot = G.rot == null ? to : G.rot + Guide.turn(G.rot, to);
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
  $('gm').innerHTML = `<svg class="chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="Map of the streets between you and the entrance"><g class="ln">${lines}</g><g class="nm">${tags.map(t => `<text x="${f(t.x)}" y="${f(t.y)}" transform="rotate(${f(t.an * 180 / Math.PI)} ${f(t.x)} ${f(t.y)})">${esc(t.n)}</text>`).join('')}</g><path class="wy" d="M${f(mx)} ${f(my)}L${f(ex)} ${f(ey)}"/>${G.list.filter(x => x.y !== e.y || x.x !== e.x).map(x => { const [a, b] = px(x); return `<circle class="od" cx="${f(a)}" cy="${f(b)}" r="4.500"/>`; }).join('')}<circle class="ac" cx="${f(mx)}" cy="${f(my)}" r="${f(R)}"/><path id="cone" class="cn" data-at="translate(${f(mx)} ${f(my)})" d="M0 0-15-34A37 37 0 0 1 15-34Z"/><circle class="me_" cx="${f(mx)}" cy="${f(my)}" r="8"/><circle class="to_" cx="${f(ex)}" cy="${f(ey)}" r="10"/><path class="n_" d="M${W - 18} 30V12m-5 6 5-6 5 6"/></svg><p class="key"><i class="k1"></i>You<i class="k2"></i>Your entrance<i class="k3"></i>Other entrances</p>`; point();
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
    el.innerHTML = `<div class="gv good"><b>You are near ${esc(place)}</b><span>${esc(w.area)}${me.acc > 60 ? `. This may be off by ${Guide.far(me.acc)}.` : ''}</span></div>${way_()}<h3 class="grp">The nearest station</h3><div class="aim"><div class="dial" id="dial"><svg viewBox="-50 -50 100 100" aria-hidden="true"><path id="arrow" d="M0-34 22 26 0 14-22 26Z"/></svg></div><div><b id="gd"></b><span id="gw"></span></div></div><p class="ent"><small>${sname(first)} ${badges(T.places[first.id].routes)}</small><b>${d0 ? esc(d0.n) : 'The middle of the station'}</b></p><div id="gm"></div><div class="two gb"><button data-g="tell">Tell someone where I am</button>${voiceBtn()}</div><h3 class="grp">Other stations near you</h3>${near.slice(1).map(o => `<button class="near" data-lp="${o.id}"><b>${sname(o)}</b><span>${min(o.walk)} walk</span><small>${badges(T.places[o.id].routes)}</small></button>`).join('')}${under}${danger}`; G.drawn = ''; G.rot = null;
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
function endRide() { ride = null; keep('ride', null); if (G.on !== 'guide') watchMe(false); onway(); }
const trainsOf = () => ride.legs.filter(l => l.r);
// Follow each train in the live feed: new times, and the platform if it is known
function follow() {
  const net = T.net(ride.day);
  for (const l of trainsOf()) T.lines.forEach((L, i) => {
    if (L.r !== l.r) return; const z = L.s.indexOf(l.to); if (z < 0) return; const a = L.s.indexOf(l.from);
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
  if (p.at === 'wait') { const from = T.stops[p.l.from].c, j = fromHere(from, now + 30); if (j && due() - j.arr >= 240 && j.legs.find(l => l.trip)) return say('f' + p.k + Math.round(j.arr / 300), 'There is a faster way now', `Your train is late or slow. This one gets there ${Math.round((due() - j.arr) / 60)} min sooner.`, from, now + 30); }
  return null;
}
const short = j => j.legs.filter(l => l.trip).map(l => `${badge(l.r)} ${tm(l.dep)} from ${stop(l.from)}`).join(', then ');
function rideSheet() { Object.assign(G, { on: 'ride', key: '' }); awake(true); sheet('Your trip now', '<div id="ri"></div>'); rideNow(true); }
const tr_ = (k, l, now) => `<li><b>${badge(l.r)} ${stop(l.end)}</b><span>${stop(l.from)} ${tm(l.dep)} → ${stop(l.to)} ${tm(l.arr)}</span></li>`;
function rideNow(force) {
  if (!ride) return; const now = now_(ride.day); if (now > due() + 5400) { endRide(); if (G.on === 'ride') $('sheet').close(); return; } follow(); const p = phase(now), l = p.l, bad = trouble(now, p), m = s => Math.max(0, Math.round(s / 60)); let h, t;
  if (p.at === 'wait') { const first = !ride.legs.slice(0, p.k).some(x => x.r); h = `${badge(l.r)} to ${stop(l.end)}`; t = `Leaves ${stop(l.from)} at ${tm(l.dep)}, in ${m(l.dep - now)} min.${l.track ? ` Track ${esc(l.track)}.` : ''}`; if (first) once('w' + p.k, `Take the ${nameR(l.r)} from ${T.stops[l.from].n} at ${tm(l.dep)}. | It is marked ${T.stops[l.end].n}.`); else once('w' + p.k, `Change here. | Take the ${nameR(l.r)} from ${T.stops[l.from].n} at ${tm(l.dep)}. | It is marked ${T.stops[l.end].n}.`); }
  else if (p.at === 'ride') { const z = l.s.indexOf(l.to), n = l.at.findIndex(x => x > now), left = z - n + 1; h = left <= 1 ? `Get off at the next stop: ${stop(l.to)}` : `Get off at ${stop(l.to)}`; t = `At ${tm(l.arr)}, in ${m(l.arr - now)} min.${left > 1 ? ` ${left} more stops. Next: ${stop(l.s[n])}.` : ''}`; once('r' + p.k, `Get off at ${T.stops[l.to].n} at ${tm(l.arr)}.`); if (l.arr - now < 100 || left <= 1) once('o' + p.k, `Get ready. | Get off at the next stop: ${T.stops[l.to].n}.`); }
  else { const g = gate(l.to, ride.at || placeAt('to'), false, l.z); h = p.at === 'done' ? `You are at ${esc(ride.name)}` : `Walk to ${esc(ride.name)}`; t = g ? `Leave the station by ${esc(g.n)}.` : 'Follow the exit signs.'; once('d', p.at === 'done' && !ride.at ? `You have arrived at ${ride.name}.` : `Now walk to ${ride.name}.${g ? ` | Leave the station by ${g.n}.` : ''}`); }
  onway(h, t, bad); if (bad) once('x' + bad.k, `${bad.h}${bad.h.endsWith('?') ? '' : '.'} | ${bad.t}`); if (G.on !== 'ride' || !$('ri')) return; const k = JSON.stringify([h, t, bad?.k, bad?.j?.dep, voice, rideNow.ask]); if (!force && G.key === k) return; G.key = k; rideNow.bad = bad;
  const seen = trainsOf().filter(x => x.arr > now), upto = trainsOf().some(x => x.dep <= now);
  $('ri').innerHTML = `<div class="gv ${p.at === 'done' ? 'good' : 'next'}"><b>${h}</b><span>${t}</span></div>` + (bad ? `<div class="gv warn"><b>${esc(bad.h)}</b><span>${esc(bad.t)}</span></div>${bad.j ? `<div class="new"><p><b>New way:</b> ${short(bad.j)}. Arrives ${tm(bad.j.arr)}.</p><div class="two"><button data-g="use">Use the new way</button><button data-g="keep">Keep my trip</button></div></div>` : '<p class="msg">There is no other way right now.</p>'}` : '') + (ask() || '') +
    (seen.length ? `<h3 class="grp">Still to come</h3><ol class="in">${seen.map((x, i) => tr_(i, x, now)).join('')}</ol><p class="msg">Arrives ${tm(due() + (ride.tail || 0))}, ${esc(ride.name)}.</p>` : '') + `<div class="two gb">${p.at === 'wait' && !upto ? '<button data-g="walkto">Show me the entrance</button>' : ''}${voiceBtn()}</div>` + (p.at === 'done' ? '' : `<h3 class="grp">Plans changed?</h3><div class="ch"><button data-g="missed">I missed the train</button>${upto ? '<button data-g="past">I missed my stop</button>' : ''}<button data-g="line">Problem on this line</button></div>`) + `<div class="more"><button data-g="end">End this trip</button></div>`;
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
function tick() { if (!T || document.hidden) return; again(); if (G.on === 'guide') guideNow(); else if (G.on === 'lost') lostNow(); if (ride) rideNow(); }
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
  else if (k === 'use') newWay(rideNow.bad.j); else if (k === 'keep') { ride.no.push(rideNow.bad.k); storeRide(); rideNow(true); } else if (k === 'useit') newWay(rideNow.ask.j); else if (k === 'drop') { rideNow.ask = null; rideNow(true); }
  else if (['missed', 'past', 'line'].includes(k)) changed(k); else if (k === 'end') { endRide(); $('sheet').close(); }
  return true;
}
// Rider reports, and PATH's live times for the website, through the small server in /server. server.json holds its address.
// While that is empty nothing of this shows. A report is a station and one fixed choice: no text, no name, no location.
const SITE = 'https://crunckcode.github.io/n-indicator/', doorKey = e => e.y.toFixed(5) + ',' + e.x.toFixed(5);
const okServer = u => typeof u === 'string' && (/^https:\/\/[a-z0-9-]+(\.[a-z0-9-]+)*\.workers\.dev$/.test(u) || location.hostname === 'localhost' && /^http:\/\/localhost:\d+$/.test(u)) ? u : '';
let SERVER = canLive ? okServer(load('server', '')) : '', REPS = [], mine_ = load('reported', []); REPS.t = 0;
const SAYS = { crowd: 'Riders say it is crowded', closed: 'Riders say an entrance is closed', lift: 'Riders say an elevator is not working' }, OVER = { crowd: 'Not crowded now', closed: 'It is open', lift: 'It works again' };
const redrawReps = () => { if (G.on === 'guide') { if (T && $('gv')) doorSay(); } else if (T && !$('v-stations').hidden && !$('sheet').open) board(); };
async function findServer() {
  if (!canLive || navigator.onLine === false) return;
  try { const r = await fetch((APP ? SITE : '') + 'server.json', { cache: 'no-store' }); if (r.ok) { const j = await r.json(), u = okServer(j.url), a = !!u && j.accounts === true; if (a !== ACCOUNTS) { ACCOUNTS = a; keep('accounts', a); more(); } if (u !== SERVER) { SERVER = u; keep('server', u); if (live && !APP) { live.at.path = live.at.news = 0; setTimeout(poll, 300); } more(); redrawReps(); } } } catch { /* no internet: keep the last address */ }
  loadReps(); sync(true);
}
async function loadReps() {
  if (!SERVER || document.hidden || navigator.onLine === false) return;
  try {
    const r = await fetch(SERVER + '/reports', { signal: AbortSignal.timeout(10000) }); if (!r.ok) return; const l = (await r.json()).list, t = Date.now(); if (!Array.isArray(l)) return; if (l.length && !EXITS) await loadExits();
    // Only what this app knows: its own stations, its own entrances, the three choices
    REPS = l.filter(x => T?.places[x.place] && Object.hasOwn(SAYS, x.kind) && +x.people > 1 && +x.ago >= 0).map(x => ({ place: x.place, kind: x.kind, people: Math.round(+x.people), at: t - x.ago * 6e4, spot: x.kind === 'closed' ? String(x.spot) : '', n: x.kind === 'closed' ? T.places[x.place].stops.flatMap(s => EXITS?.[s] || []).find(e => doorKey({ y: e[0], x: e[1] }) === x.spot)?.[3] : '' })).filter(x => x.kind !== 'closed' || x.n);
    REPS.t = t; redrawReps();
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
let ACCOUNTS = !!SERVER && load('accounts', false), me_ = load('acct', null), met_ = load('acct-met', null);
const back_ = /^#signin=([\w-]{2,64})$/.exec(location.hash)?.[1] || ''; if (back_) history.replaceState(null, '', '#more'); let toAcc = location.hash === '#account'; if (toAcc) history.replaceState(null, '', '#more');
const G_LOGO = '<svg class="gl" viewBox="0 0 48 48" aria-hidden="true"><path fill="#EA4335" d="M24 9.500c3.540 0 6.710 1.220 9.210 3.600l6.850-6.850C35.900 2.380 30.470 0 24 0 14.620 0 6.510 5.380 2.560 13.220l7.980 6.190C12.430 13.720 17.740 9.500 24 9.500z"/><path fill="#4285F4" d="M46.980 24.550c0-1.570-.15-3.090-.38-4.550H24v9.020h12.940c-.58 2.960-2.260 5.480-4.780 7.180l7.730 6c4.510-4.180 7.090-10.360 7.090-17.650z"/><path fill="#FBBC05" d="M10.530 28.590c-.48-1.450-.76-2.990-.76-4.590s.27-3.140.76-4.590l-7.980-6.190C.920 16.460 0 20.120 0 24c0 3.880.920 7.540 2.560 10.780l7.970-6.190z"/><path fill="#34A853" d="M24 48c6.480 0 11.930-2.130 15.890-5.810l-7.730-6c-2.150 1.450-4.920 2.300-8.160 2.300-6.260 0-11.570-4.220-13.470-9.910l-7.980 6.190C6.510 42.620 14.620 48 24 48z"/></svg>';
const url64 = b => btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const tellMe = t => { account.note = t; account(); };
function account() {
  $('acc').hidden = $('j-acc').hidden = !ACCOUNTS; if (!ACCOUNTS) return;
  const note = account.note ? `<p class="msg" role="status">${account.note}</p>` : '', legal = `<p class="lk"><a class="ext" href="${SITE}privacy.html" target="_blank" rel="noopener">Privacy</a></p>`;
  const html = me_ ? `${note}<div class="card who"><p><small>Signed in as</small><b data-raw>${esc(me_.name || me_.email || 'Google')}</b>${me_.name && me_.email ? `<small data-raw>${esc(me_.email)}</small>` : ''}</p><p class="${sync.bad ? 'dim' : 'ok'}">${sync.bad ? 'Not saved yet. It will try again when you have internet.' : 'Your trips, home, work and settings are saved in your account.'}</p><div class="two"><button data-ac="out">Sign out</button><button data-ac="del">Delete account</button></div></div>${legal}`
    : `${note}<p>Optional. The app works without an account. Sign in to keep your saved trips, home, work and settings when you change phones.</p><button class="google" data-ac="in"${account.busy ? ' disabled' : ''}>${G_LOGO}<span>${account.busy ? 'Signing in…' : 'Continue with Google'}</span></button>${legal}`;
  if (account.html !== html) $('acc-b').innerHTML = account.html = html; if (toAcc && T) { toAcc = false; setTimeout(() => $('h-acc').scrollIntoView({ block: 'start' }), 60); }
}
const call = (method, path, body) => fetch(SERVER + path, { method, cache: 'no-store', headers: { ...(me_ ? { Authorization: 'Bearer ' + me_.token } : {}), ...(body ? { 'Content-Type': 'application/json' } : {}) }, ...(body ? { body: JSON.stringify(body) } : {}), signal: AbortSignal.timeout(12000) });
async function signIn() {
  if (navigator.onLine === false) return tellMe('Sign in needs internet.');
  // The key stays on this phone. Only its fingerprint goes along, so the answer is of use to this phone alone.
  const key = url64(crypto.getRandomValues(new Uint8Array(32))), lock = url64(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(key)));
  keep('signin', { key, t: Date.now() }); account.note = ''; location.href = `${SERVER}/in?app=${APP ? 'android' : 'web'}&lock=${lock}`;
}
async function signedIn(code) {
  if (!ACCOUNTS || !code) return; const k = load('signin', null), show_ = () => { if (location.hash !== '#more') location.hash = 'more'; setTimeout(() => $('h-acc').scrollIntoView({ block: 'start' }), 60); };
  show_(); if (code === 'no') return tellMe('You are not signed in. Nothing was changed.');
  if (!k || Date.now() - k.t > 18e5) return tellMe('Sign in did not finish. Open N-Indicator where you started and try again there.');
  account.busy = true; tellMe('');
  try {
    const r = await call('POST', '/session', { code, key: k.key }); if (!r.ok) throw Error(r.status); const j = await r.json();
    keep('signin', null); me_ = { token: j.token, id: j.id, name: j.name, email: j.email, rev: j.rev }; keep('acct', me_); account.busy = false; joinIn(j); await sync(); show_();
    if (Lang.now !== load('lang', 'en')) location.reload();
  } catch { account.busy = false; tellMe('Sign in did not finish. Try again.'); }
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
        if (r.status === 401) { me_ = null; keep('acct', null); sync.bad = false; tellMe('You were signed out. Your trips are still on this phone.'); break; }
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
async function signOut() { await sync(); try { await call('POST', '/out'); } catch { /* no internet: the phone forgets its key anyway */ } me_ = null; keep('acct', null); sync.bad = false; tellMe('You are signed out. Your trips are still on this phone.'); }
function askDelete(t = '') { sheet('Delete your account?', `${t ? `<p class="msg" role="status">${t}</p>` : ''}<p>This deletes your account and everything saved in it, for good. What is on this phone stays here.</p><div class="more"><button data-ac="keep">Keep my account</button><button class="bad" data-ac="gone">Delete for good</button></div>`); }
async function deleteMe() {
  if (deleteMe.on || !me_) return; deleteMe.on = true; clearTimeout(edited.t);
  try { await sync.on; const r = await call('DELETE', '/account'); if (!r.ok && r.status !== 401) throw Error(r.status); me_ = met_ = null; keep('acct', null); keep('acct-met', null); sync.bad = false; $('sheet').close(); tellMe(r.ok ? 'Your account is deleted.' : 'Please sign in again.'); }
  catch { askDelete('This did not work. Check your internet and try again.'); } finally { deleteMe.on = false; }
}
document.addEventListener('click', e => { const k = e.target.closest?.('[data-ac]')?.dataset.ac; if (k) ({ in: signIn, out: signOut, del: () => askDelete(), keep: () => $('sheet').close(), gone: deleteMe })[k](); });
// The Android app gets the code from the browser and holds it until the page asks
const fromBrowser = () => signedIn(window.Phone?.signin?.() || '');
setInterval(loadReps, 120000); setInterval(findServer, 1800000);
const views = ['trains', 'stations', 'map', 'more'];
function show() {
  const v = views.includes(location.hash.slice(1)) ? location.hash.slice(1) : 'trains';
  for (const x of views) $('v-' + x).hidden = x !== v;
  for (const a of $('nav').children) a.hash === '#' + v ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current');
  if (!T) return; ({ trains, stations: board, map, more })[v](); if (v !== 'map') document.querySelector('main').scrollTop = 0;
}
addEventListener('hashchange', show);
for (const id of ['from', 'to', 'stn']) $(id).onclick = () => T && pick(id);
$('swap').onclick = () => { const [a, b, c, d, e, f] = trip(); [S.from, S.to, S.fromAs, S.toAs, S.fromAt, S.toAt] = [b, a, d, c, f, e]; S.fromPin = S.toPin = ''; count = 8; early = false; remember(); trains(); };
$('now').onclick = () => { S.now = true; count = 8; early = false; trains(); };
$('later').onclick = () => { S.now = false; early = false; trains(); $('time').focus(); };
$('day').onchange = e => { if (e.target.value) { S.day = e.target.value; S.now = false; early = false; trains(); } };
$('time').onchange = e => { if (e.target.value) { S.time = e.target.value; S.now = false; early = false; trains(); } };
$('save').onclick = () => { const i = saved.findIndex(t => tripKey(t) === tripKey(trip())); i < 0 ? saved.unshift(trip()) : saved.splice(i, 1); keep('saved', saved); form(); };
$('close').onclick = () => $('sheet').close();
$('sheet').onclick = e => { if (e.target === $('sheet')) $('sheet').close(); };
$('q').oninput = e => find(e.target.value);
$('sb').onclick = e => {
  if (goTap(e)) return; if (e.target.closest('[data-me]')) return useMe();
  const bx = e.target.closest('[data-br],[data-bs],[data-omap]'); if (bx) return bx.dataset.br ? busLine(+bx.dataset.br, +(bx.dataset.dir || 0)) : bx.dataset.bs ? busStop(+bx.dataset.bs) : ($('sheet').close(), other = otherSheet.o, location.hash === '#map' ? map() : location.hash = 'map');
  if (e.target.dataset.alerts) return alerts(detail.j);
  if (e.target.dataset.share) return share(detail.j); if (e.target.dataset.guide) return guideTo(detail.j); if (e.target.dataset.start) return startRide(detail.j);
  const al = e.target.closest('[data-al]')?.dataset.al; if (al) return tapAlert(al);
  const b = e.target.closest('[data-p]'), h = e.target.dataset.h, at = e.target.closest('[data-at]'), fill = e.target.closest('[data-fill]'); if (at) chooseAt(find.at[at.dataset.at]);
  else if (fill) { $('q').value = ' ' + fill.dataset.fill; $('q').focus(); $('q').setSelectionRange(0, 0); $('sb').innerHTML = '<p class="msg">Type the house number in front of the street name.</p>'; }
  else if (b) choose(b.dataset.p, b.dataset.as);
  else if (e.target.dataset.map) { other = null; $('sheet').close(); $('map').querySelector('#hl')?.remove(); location.hash === '#map' ? map() : location.hash = 'map'; }
  else if (h) { const [id, as] = here.at; if (h === 'stn') { S.stn = id; S.stnAt = null; S.seg = 'rail'; } else { put(h, id, as); const o = h === 'to' ? 'from' : 'to'; if (S.from === S.to) put(o, T.stops[id === T.stops.PHAR.c ? 'PWTC' : 'PHAR'].c); } S.now = h === 'stn' ? S.now : true; count = 8; early = false; remember(); $('sheet').close(); if (h === 'stn') location.hash = 'stations'; else { form(); map(); } }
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
  else if (a === 'share') share(trains.opts[0]); else if (a === 'guide') { if (trains.opts[0]) guideTo(trains.opts[0]); }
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
$('theme').onchange = e => { const v = e.target.value; keep('theme', v); if (v) document.documentElement.dataset.theme = v; else delete document.documentElement.dataset.theme; window.Phone?.look?.(v); tint(); };
// The phone's top bar takes the color of the header
const night = matchMedia('(prefers-color-scheme: dark)'), tint = () => { const t = load('theme', ''); document.querySelector('meta[name=theme-color]').content = (t ? t === 'dark' : night.matches) ? '#0D1C36' : '#0F2C59'; };
tint(); night.addEventListener('change', tint);
$('jump').onclick = e => { const t = e.target.closest('[data-to]'); if (t) $(t.dataset.to).scrollIntoView({ behavior: 'smooth', block: 'start' }); };
for (const id of ['mi', 'slow', 'tw', 'ta']) $(id).oninput = taxi;
setInterval(poll, 10000); addEventListener('online', poll); addEventListener('online', () => sync(true)); addEventListener('offline', () => { polled = 0; poll(); });
setInterval(() => { if (!T || $('sheet').open || document.hidden || early) return; if (!$('v-trains').hidden && S.now) trains(); if (!$('v-stations').hidden) board(); }, 20000);
document.addEventListener('visibilitychange', () => { poll(); if (Date.now() - REPS.t > 60000) loadReps(); if (!document.hidden) { freshMe(); sync(true); } if (!document.hidden && T && !$('sheet').open) { if (!$('v-trains').hidden && S.now && !early) trains(); if (!$('v-stations').hidden) board(); } });

window.claude?.hot?.snapshot(() => ({ S, count, early, t: [$('mi').value, $('slow').value, $('tw').value, $('ta').value] }));
async function start(d) {
  try {
    const [rows, pl] = await Promise.all([fetch('timetable.json').then(r => r.json()), fetch('places.json').then(r => r.json())]);
    T = base = new Timetable(rows); places = pl; if (canLive) live = new Live(base, FEED);
    for (const k of ['from', 'to', 'stn']) S[k] = T.stops[S[k]].c;
    for (const t of TRIPS) [0, 1].forEach(i => t[i] = T.stops[t[i]].c);
    const [a, b, c, x, y, p, q, sa, sg] = load('trip', []); S.stnAt = sa || null; S.seg = sg || 'rail'; if (T.places[a] && T.places[b]) { S.fromAs = x || ''; S.toAs = y || ''; S.fromAt = p || null; S.toAt = q || null; } if (T.places[a]) S.from = a; if (T.places[b]) S.to = b; if (T.places[c]) S.stn = c;
    saved = saved.filter(t => T.places[t[0]] && T.places[t[1]]);
    if (d?.S) { Object.assign(S, d.S); count = d.count; early = d.early; ['mi', 'slow', 'tw', 'ta'].forEach((k, i) => $(k).value = d.t[i]); }
    if (HOME && !T.places[HOME[0]]) HOME = null; if (WORK && !T.places[WORK[0]]) WORK = null; { const r = load('ride', null); if (T.places[r?.to] && r.legs?.every(l => T.stops[l.from] && T.stops[l.to]) && now_(r.day) < Math.max(...r.legs.map(l => l.arr || 0)) + 5400) { ride = r; watchMe(true); } } setTimeout(loadSigns, 600);
    show(); if (ride) loadExits().then(tick); poll(); freshMe(); if (APP) fromBrowser(); else signedIn(back_); setTimeout(loadBus, 1500); setTimeout(findServer, 900); setTimeout(loadExits, 300);
  } catch (e) { console.error(e); $('list').innerHTML = '<p class="msg">The timetable did not load. Check your connection and open the app again.</p>'; }
}
window.claude?.hot?.ready ? window.claude.hot.ready(start) : start();
if ('serviceWorker' in navigator && top_ && location.protocol === 'https:' && !location.hostname.includes('claude') && !/NIndicatorApp/.test(navigator.userAgent)) {
  navigator.serviceWorker.register('sw.js').catch(() => {}); navigator.storage?.persist?.().catch(() => {});
  navigator.serviceWorker.ready.then(() => { kept = true; install(); });
}
}
