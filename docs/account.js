// What an account keeps, and how two phones' saved things are joined. No screen code and no network code.
const Account = {
  KEYS: ['home', 'work', 'lang', 'theme', 'voice', 'step', 'walk0'],
  same: (a, b) => JSON.stringify(a ?? null) === JSON.stringify(b ?? null),
  /**
   * Joins what this phone has (mine) with what the account has (theirs, or null when it is new).
   * base: what both had the last time they met, or null. A difference from base is a change made here.
   * other: base belongs to another person's account. What that person saved is not mixed into this one.
   * key: gives the name of a saved trip, so the same trip is not kept twice.
   */
  join(base, mine, theirs, key, other = false) {
    const names = l => new Set((l || []).map(key)), was = names(base?.saved), here = names(mine.saved), there = names(theirs?.saved), out = {};
    const added = (mine.saved || []).filter(t => !there.has(key(t)) && (!base || !was.has(key(t)) || (!theirs && !other)));
    const gone = t => !other && base && was.has(key(t)) && !here.has(key(t));
    out.saved = [...added, ...(theirs?.saved || []).filter(t => !gone(t))].slice(0, 100);
    for (const k of Account.KEYS) {
      const has = theirs?.[k] != null, changed = base ? !Account.same(mine[k], base[k]) : !has;
      out[k] = changed ? mine[k] : has ? theirs[k] : (k === 'home' || k === 'work') && (theirs || other) && base ? null : mine[k];
    }
    return out;
  },
};
if (typeof module !== 'undefined') module.exports = Account;
