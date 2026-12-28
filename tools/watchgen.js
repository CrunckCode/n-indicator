// Makes android/test/usual.json: real MTA notices, real trips, and what docs/watch.js says about them. UsualTest.java must say the same.
// usage: node watchgen.js <subway-alerts.json> <lirr-alerts.json> <mnr-alerts.json>   (from api-endpoint.mta.info, camsys folder)
const fs = require('fs'), Timetable = require('../docs/router.js'), Live = require('../docs/live.js'), Watch = require('../docs/watch.js'), T = new Timetable(require('../docs/timetable.json'));
const [sub, lirr, mnr] = process.argv.slice(2).map(f => JSON.parse(fs.readFileSync(f)));
// Every kind of notice, but not all 300 of them: that would be a megabyte in the repository
const thin = (j, max) => { const n = {}; return { entity: j.entity.filter(e => { const k = e.alert?.['transit_realtime.mercury_alert']?.alert_type; return (n[k] = (n[k] || 0) + 1) <= max; }).map(e => ({ id: e.id, alert: { active_period: e.alert.active_period, informed_entity: e.alert.informed_entity.map(x => ({ agency_id: x.agency_id, route_id: x.route_id, stop_id: x.stop_id, trip: x.trip && { route_id: x.trip.route_id } })), header_text: { translation: e.alert.header_text.translation.filter(x => x.language === 'en') }, 'transit_realtime.mercury_alert': { alert_type: e.alert['transit_realtime.mercury_alert']?.alert_type } } })) }; };
const feeds = { alerts: thin(sub, 9), lirralerts: thin(lirr, 9), mnralerts: thin(mnr, 9) }, all = { alerts: Live.parseAlerts(feeds.alerts), lirralerts: Live.parseAlerts(feeds.lirralerts, 'lr'), mnralerts: Live.parseAlerts(feeds.mnralerts, 'mn') };
let s = 7; const r = n => (s = (s * 48271) % 2147483647) % n, ids = Object.keys(T.places), rail = ids.filter(i => [...T.places[i].routes].some(x => /^(lr|mn)/.test(x))), cases = [], times = Object.values(all).flat().flatMap(a => a.on.map(x => x[0]));
for (let i = 0; cases.length < 400 && i < 4000; i++) {
  const from = i % 4 ? ids : rail, a = from[r(from.length)], b = ids[r(ids.length)], j = a !== b && T.journeys('2027-01-0' + (4 + r(6)), a, b, r(86400), 1)[0]; if (!j) continue;
  const g = j.legs.filter(l => l.trip).map(Watch.leg), t = times[r(times.length)] + r(90000) - 3600, span = [0, 1800, 5400][r(3)], want = {}; if (!g.length) continue;
  for (const f in all) want[f] = Watch.find(all[f], g, t, span).map(x => x.head); if (Object.values(want).flat().length || !(i % 5)) cases.push({ g, t, span, want });
}
const words = ['NWK-WTC trains are delayed by 15 minutes', 'HOB-33 suspended due to signal problems', 'JSQ - 33 via HOB: <b>expect</b> delays', 'Elevator at Harrison is out of service', 'All PATH service is on or near schedule after an earlier incident', 'HOB-WTC delayed'], news = { data: words.map(preMessage => ({ incidentMessage: { preMessage } })) };
const path = ['PRED', 'PGRE', 'PBLU', 'PYEL', 'PATW', 'A'].map(x => ({ r: x, want: Watch.path(Live.parseNews(news).map(n => n.head), [{ r: x, s: [], e: [] }]) }));
fs.writeFileSync('../android/test/usual.json', JSON.stringify({ feeds, cases, news, path })); console.log(cases.length, 'trips,', cases.filter(c => Object.values(c.want).flat().length).length, 'with a notice,', fs.statSync('../android/test/usual.json').size, 'bytes');
