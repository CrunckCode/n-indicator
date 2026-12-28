// Which service notices matter for one trip. Used on the screen, and written again in Java (Usual.java) for the check
// the Android app makes while it is closed. Change both together: android/test/UsualTest.java compares them.
const Watch = {
  // Notices that do not slow a trip down
  QUIET: /^(station notice|boarding change|extra service|special notice|special event|information|service change ended)/i,
  leg: l => ({ r: l.r, s: l.L.s.slice(l.i, l.j + 1), e: [l.from, l.to] }),
  /** Does this notice touch this train ride? A notice without stations is about the whole line. */
  hits(a, g) {
    const l = a.ents.filter(x => x[0] === g.r || x[0] + 'X' === g.r); if (!l.length) return false; if (l.some(x => !x[1])) return true;
    const all = new Set(l.map(x => x[1])), on = g.s.filter(s => all.has(s)).length, end = g.e.some(s => all.has(s));
    if (/skipped/i.test(a.kind)) return end;
    // "No trains between X and Y": the trains still reach X and Y themselves
    if (/suspended/i.test(a.kind)) return on > 1 || all.size === 1 && end;
    return on > 0;
  },
  /** The notices that matter for these rides at some moment from t to t + span (seconds since 1970), problems of today before planned work. */
  find(alerts, legs, t, span = 0) {
    return alerts.filter(a => a.ents && !Watch.QUIET.test(a.kind) && (!a.on.length || a.on.some(([x, y]) => t + span >= x && t < y)) && legs.some(g => Watch.hits(a, g))).sort((a, b) => a.plan - b.plan);
  },
  LINES: { PRED: /NWK\W{0,3}WTC/i, PGRE: /HOB\W{0,3}WTC/i, PBLU: /HOB\W{0,3}33/i, PYEL: /JSQ\W{0,3}33/i, PATW: /JSQ\W{0,3}33/i },
  /** PATH's notices are plain text. One that names only other lines, or an elevator, is left out. */
  path(news, legs) {
    const mine = legs.filter(g => Watch.LINES[g.r]); if (!mine.length) return [];
    return news.filter(t => !/elevator|escalator/i.test(t) && (!Object.values(Watch.LINES).some(x => x.test(t)) || mine.some(g => Watch.LINES[g.r].test(t))));
  },
};
if (typeof module !== 'undefined') module.exports = Watch;
