// Live buses and NJ Transit. Both need a key, so the phone asks here and this server asks them. The keys are secrets:
//   MTA_BUS_KEY, NJT_USER and NJT_PASS, set with "npx wrangler@4 secret put NAME". Never write them in a file.
//   GET /bus?s=308214,305423   the next live buses at up to 10 MTA stops
//   GET /njt/rail              NJ Transit's live trains, as they send them (GTFS Realtime)
//   GET /njt/bus?r=40,1        NJ Transit's live buses on these lines only, because the whole feed is large
const SIRI = 'https://bustime.mta.info/api/siri/stop-monitoring.json', STOPS = 10, FRESH = 25, MINUTE_IP = 90, MINUTE_ALL = 900;
const NJT = {
  rail: { token: 'https://raildata.njtransit.com/api/GTFSRT/getToken', trips: 'https://raildata.njtransit.com/api/GTFSRT/getTripUpdates' },
  bus: { token: 'https://pcsdata.njtransit.com/api/GTFSG2/authenticateUser', trips: 'https://pcsdata.njtransit.com/api/GTFSG2/getTripUpdates' },
};
const form = o => { const f = new FormData(); for (const k in o) f.set(k, o[k]); return f; };
const unix = s => { const t = Date.parse(s || ''); return t ? Math.round(t / 1000) : 0; };

// How many stops were asked for in this minute, by one network and by everyone. Only a count in memory, gone after the minute.
let minute = 0, asked = new Map();
const room = (ip, n) => {
  const m = Math.floor(Date.now() / 6e4); if (m !== minute) { minute = m; asked = new Map(); }
  const a = (asked.get(ip) || 0) + n, b = (asked.get('*') || 0) + n; if (a > MINUTE_IP || b > MINUTE_ALL) return false;
  asked.set(ip, a); asked.set('*', b); return true;
};

/** What the app needs from the MTA's answer for one stop: [line, direction, printed time, live time, when the bus last reported, stops away, trip]. Times are unix seconds, 0 when unknown. */
export function visits(j) {
  const d = j?.Siri?.ServiceDelivery, m = d?.StopMonitoringDelivery?.[0]; if (!m || m.ErrorCondition) throw Error('bus feed');
  const one = x => Array.isArray(x) ? x[0] : x, out = [];
  for (const v of m.MonitoredStopVisit || []) {
    const b = v.MonitoredVehicleJourney, c = b?.MonitoredCall; if (!c || b.Monitored === false) continue;
    const live = unix(c.ExpectedDepartureTime) || unix(c.ExpectedArrivalTime); if (!live) continue; // only a distance: no live time to show
    out.push([String(one(b.PublishedLineName) || '').slice(0, 12), +b.DirectionRef || 0, unix(c.AimedDepartureTime) || unix(c.AimedArrivalTime), live, unix(v.RecordedAtTime), c.NumberOfStopsAway ?? c.Extensions?.Distances?.StopsFromCall ?? -1, String(b.FramedVehicleJourneyRef?.DatedVehicleJourneyRef || '').slice(0, 80)]);
  }
  return { t: unix(m.ResponseTimestamp || d.ResponseTimestamp), l: out };
}

export async function askToken(kind, env) {
  const r = await fetch(NJT[kind].token, { method: 'POST', headers: { Accept: 'text/plain' }, body: form({ username: env.NJT_USER, password: env.NJT_PASS }), signal: AbortSignal.timeout(10000) });
  const j = await r.json(); if (!r.ok || String(j?.Authenticated) !== 'True' && j?.Authenticated !== true || typeof j.UserToken !== 'string' || !j.UserToken) throw Error('token'); return j.UserToken;
}

// Reads one number of the protobuf format: [value, next place]
const num = (b, i) => { let v = 0, m = 1, c; do { if (i >= b.length) throw Error('cut short'); c = b[i++]; v += (c & 127) * m; m *= 128; } while (c > 127); return [v, i]; };
// Calls f(field, start of the part, start of its content, end) for each part of a message
const parts = (b, i, end, f) => {
  while (i < end) { const from = i; let t, n; [t, i] = num(b, i); const w = t % 8; if (w === 2) { [n, i] = num(b, i); if (i + n > end) throw Error('cut short'); f(Math.floor(t / 8), from, i, i + n); i += n; } else if (w === 0) { const s = i; [, i] = num(b, i); f(Math.floor(t / 8), from, s, i); } else if (w === 5) i += 4; else if (w === 1) i += 8; else throw Error('not a live feed'); }
};
/** The same feed with only the trips on these lines. It looks at the line of each trip and skips the rest, so it is quick. */
export function only(b, lines) {
  const keep = []; let size = 0; const text = new TextDecoder(), add = (s, e) => { keep.push(b.subarray(s, e)); size += e - s; };
  parts(b, 0, b.length, (f, from, s, e) => {
    if (f === 1) return add(from, e); if (f !== 2) return; let line = null;
    parts(b, s, e, (g, _, s1, e1) => { if (g === 3) parts(b, s1, e1, (h, _2, s2, e2) => { if (h === 1) parts(b, s2, e2, (k, _3, s3, e3) => { if (k === 5) line = text.decode(b.subarray(s3, e3)); }); }); });
    if (line != null && lines.has(line)) add(from, e);
  });
  const out = new Uint8Array(size); let i = 0; for (const p of keep) { out.set(p, i); i += p.length; } return out;
}

async function njt(kind, env, store) {
  let token = await store().token(kind);
  for (let again = 0; again < 2; again++) {
    if (!token) throw Error('no token');
    const r = await fetch(NJT[kind].trips, { method: 'POST', body: form({ token }), signal: AbortSignal.timeout(12000) }), b = new Uint8Array(await r.arrayBuffer());
    if (r.ok && b[0] === 10) return b; // a live feed starts with its header. Their errors are words, also with status 200
    const why = new TextDecoder().decode(b.subarray(0, 200)); if (!/token/i.test(why) && r.status !== 401) throw Error('feed ' + r.status);
    token = await store().token(kind, token);
  }
  throw Error('token refused');
}

export async function feeds(url, env, { say, head, keep, store, ip }) {
  if (url.pathname === '/bus') {
    if (!env.MTA_BUS_KEY) return say(503, { error: 'off' });
    const s = [...new Set((url.searchParams.get('s') || '').split(','))]; if (!s.length || s.length > STOPS || !s.every(x => /^\d{6}$/.test(x))) return say(400, { error: 'stops' });
    if (!room(ip, s.length)) return say(429, { error: 'many' });
    const stops = {}; let good = 0;
    await Promise.all(s.map(async x => {
      try {
        stops[x] = await keep('bus' + x, FRESH, async () => { try {
          const r = await fetch(`${SIRI}?${new URLSearchParams({ key: env.MTA_BUS_KEY, version: '2', OperatorRef: 'MTA', MonitoringRef: x, StopMonitoringDetailLevel: 'normal', MaximumStopVisits: '40', MinimumStopVisitsPerLine: '3' })}`, { signal: AbortSignal.timeout(9000) });
          if (!r.ok) throw Error('feed ' + r.status); return visits(await r.json());
        } catch { return null; } }); // kept too, so a broken feed is not asked again at once. The error is not passed on: it could hold the address, and that has the key in it
        if (stops[x]) good++;
      } catch { stops[x] = null; }
    }));
    return good ? say(200, { stops }) : say(502, { error: 'try later' });
  }
  const k = /^\/njt\/(rail|bus)$/.exec(url.pathname)?.[1]; if (!k) return null;
  if (!env.NJT_USER || !env.NJT_PASS) return say(503, { error: 'off' });
  const r = (url.searchParams.get('r') || '').split(',').filter(Boolean); if (k === 'bus' && (!r.length || r.length > 80 || !r.every(x => /^[A-Za-z0-9]{1,8}$/.test(x)))) return say(400, { error: 'lines' });
  if (!room(ip, 1)) return say(429, { error: 'many' });
  const b = await keep('njt' + k, FRESH, () => njt(k, env, store).catch(() => null)); if (!b) return say(502, { error: 'try later' });
  return new Response(k === 'bus' ? only(b, new Set(r)) : b, { headers: { ...head, 'Content-Type': 'application/octet-stream', 'Cache-Control': 'no-store' } });
}
