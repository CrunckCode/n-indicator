#!/usr/bin/env python3
"""shops.json: pharmacies and food shops near the stations, for "Stop on the way".

Sources: OpenStreetMap (Open Database License), which has names, addresses and often the hours, and Overture Maps places (CDLA Permissive 2.0),
which has more pharmacies and supermarkets but no hours, and knows which ones have closed for good.
usage, in tools/: pip install pyarrow osmium
  python3 osmentrances.py planet/pbf/2026/planet-261221.osm.pbf ../raw/osm-shops.json shops   (about 20 minutes)
  python3 shopgen.py 2026-12-16.0 ../raw/osm-shops.json ../docs/timetable.json ../docs/shops.json
Each row: [lat, lon, kind, name, address, hours, phone]. lat and lon in hundred-thousandths of a degree.
kind: p pharmacy, g supermarket or greengrocer, c small food shop (only with known hours).
hours as in restrooms.json: 0 not published, 24 always, or [[days, open, close], ...]. phone: ten digits, or missing.
"""
import json, math, re, sys
from collections import Counter
from restroomgen import osm_hours

FAR = 460  # metres from a station
KY, KX = 110950, 84370
GONE = re.compile(r'(?i)rite.?aid|eckerd|pathmark|waldbaum|a&p\b|fairway market - closed|closed')  # Rite Aid closed its last stores in October 2025
CHAIN = [('cvs', 'CVS'), ('duane', 'Duane Reade'), ('walgreen', 'Walgreens')]
DRUG = re.compile(r'(?i)pharma|drug|chemist|apothecar|\brx\b|cvs|duane|walgreen|farmacia')
FOOD = re.compile(r'(?i)super ?market|\bfoods?\b|key food|c-?town|associated|food ?town|trader joe|whole foods|gristedes|d.?agostino|morton williams|stop (&|and) shop|shoprite|aldi|lidl|western beef|bravo|fine fare|food bazaar|food universe|h ?mart|wegmans|acme|target|citarella|westside market|brooklyn fare|ideal food|market ?place|fresh market|farm market|green ?market|grocer(y|ies)? (outlet|store)')
NOT = re.compile(r'(?i)smoke|vape|\bdeli\b|bodega|consult|distribut|wholesale|restaurant|catering|pet |liquor|wine|pizza|cafe|cbd|gourmet deli|vet|hospital|clinic|infusion|long.?term|specialty|llc|\binc\b|corp|research|photo|minuteclinic|jewel|candy|bakery|import|export')


def dist(a, b):
    return math.hypot((a[0] - b[0]) * KY, (a[1] - b[1]) * KX)


class Grid:
    """Things by place, to find what is close."""
    def __init__(self, rows=()):
        self.d = {}
        for at, v in rows:
            self.add(at, v)

    def add(self, at, v):
        self.d.setdefault((int(at[0] * 200), int(at[1] * 200)), []).append((at, v))

    def near(self, at, m):
        a, b = int(at[0] * 200), int(at[1] * 200)
        return sorted(((dist(at, p), v) for i in (-1, 0, 1) for j in (-1, 0, 1) for p, v in self.d.get((a + i, b + j), ()) if dist(at, p) < m), key=lambda x: x[0])


def flat(s):
    s = re.sub(r'(?i)pharmac(y|ies)|drugs?|supermarkets?|market|store|the |inc|corp|llc', '', s)
    return re.sub(r'[^a-z0-9]', '', s.lower())


def same(a, b):
    a, b = flat(a), flat(b)
    return bool(a and b) and (a in b or b in a or a[:5] == b[:5])


def hours(t, k=''):
    """The app needs plain weekly hours. Closed days and public holidays are left out of the text first."""
    parts = [p.strip() for p in (t or '').replace('\u2013', '-').split('||')]
    # "open 'Store' || ... open 'Pharmacy'": the counter often closes first, so its hours count for a pharmacy
    t = next((p for p in parts if re.search('pharmacy' if k == 'p' else 'store|shop', p, re.I)), parts[0])
    t = re.sub(r'\s*(open)?\s*"[^"]*"', '', t).replace('+', '')
    t = re.sub(r'(?<=\d\d:\d\d)\s*,\s*(?=[A-Z][a-z])', '; ', t)
    t = re.sub(r'(?i);?\s*(PH|SH|Dec \d+|Jan \d+|Nov \d+|Thanksgiving)[^;]*', '', t).strip('; ')
    t = re.sub(r'\b(\d):', r'0\1:', t)
    h = osm_hours(t)
    return 24 if isinstance(h, list) and h == [[127, 0, 1440]] else h


def phone(t):
    d = re.sub(r'\D', '', (t or '').split(';')[0].split(',')[0])
    d = d[1:] if len(d) == 11 and d[0] == '1' else d
    return d if len(d) == 10 else ''


def street(t):
    n, s = t.get('addr:housenumber', ''), t.get('addr:street', '')
    return f'{n} {s}'.strip() if s else ''


def place(t):
    return re.sub(r'(?i),? (ste|suite|fl|floor|unit|#|btwn|between|bet|store|frnt|lbby)\b.*$', '', t or '').strip()


def overture(release):
    import pyarrow.dataset as ds, pyarrow.fs as fs
    f, s3 = ds.field, fs.S3FileSystem(anonymous=True, region='us-west-2')
    d = ds.dataset(f'overturemaps-us-west-2/release/{release}/theme=places/type=place/', filesystem=s3, format='parquet')
    box = (f('bbox', 'xmin') < -71.8) & (f('bbox', 'xmax') > -75.3) & (f('bbox', 'ymin') < 41.9) & (f('bbox', 'ymax') > 39.9)
    kinds = {'pharmacy': 'p', 'drugstore': 'p', 'grocery_store': 'g', 'organic_grocery_store': 'g', 'asian_grocery_store': 'g', 'supermarket': 'g', 'delicatessen': 'c', 'convenience_store': 'c'}
    out = []
    for b in d.to_batches(filter=box, columns=['names', 'taxonomy', 'confidence', 'addresses', 'phones', 'bbox', 'operating_status', 'sources']):
        for r in b.to_pylist():
            k = kinds.get((r['taxonomy'] or {}).get('primary'))
            if k and (r['names'] or {}).get('primary'):
                out.append({'at': (r['bbox']['ymin'], r['bbox']['xmin']), 'k': k, 'n': r['names']['primary'], 'sure': r['confidence'], 'open': r['operating_status'], 'w': ((r['addresses'] or [{}])[0] or {}).get('freeform') or '', 'ph': phone((r['phones'] or [''])[0]), 'src': r['sources'][0]['dataset']})
    return out


def stations(path):
    text = open(path).read().strip()
    rows = json.loads(text) if text[0] == '[' else [json.loads(x) for x in text.split('\n')]
    return Grid(((r['y'], r['x']), r['n']) for r in rows if r['k'] == 'stop')


def tidy_name(n, k):
    if k == 'p':
        for a, b in CHAIN:
            if a in n.lower():
                return b
    n = re.sub(r'\s+', ' ', n).strip()
    return n.title() if n.isupper() and len(n) > 5 else n


if __name__ == '__main__':
    release, osm, table, out = sys.argv[1:5]
    st, places, rows, taken, why = stations(table), overture(release), [], Grid(), Counter()
    near = lambda at: bool(st.near(at, FAR))
    known = Grid((p['at'], p) for p in places)
    for _, y, x, t in json.load(open(osm)):
        at, name, shop = (y, x), t.get('name') or t.get('brand') or '', t.get('shop', '')
        if not name or not near(at):
            continue
        k = 'p' if t.get('amenity') == 'pharmacy' or shop == 'chemist' and DRUG.search(name) else 'g' if shop in ('supermarket', 'greengrocer', 'grocery') else 'c' if shop in ('convenience', 'deli') else ''
        if not k or GONE.search(name) or any(a.startswith(('disused:', 'was:', 'abandoned:')) for a in t) or t.get('access') in ('private', 'no'):
            why['gone or not a shop'] += 1
            continue
        h = hours(t.get('opening_hours'), k)
        if t.get('opening_hours') and not h:
            why['hours not read'] += 1
        if k == 'c' and (not h or re.search(r'(?i)caviar|smoke|vape|tobacco|news|candy|gift|boutique|cannabis|gas\b|lotto', name)):
            continue
        twin = [p for _, p in known.near(at, 90) if same(p['n'], name)]
        if twin and all(p['open'] == 'permanently_closed' for p in twin):
            why['closed for good, says Overture'] += 1
            continue
        if k == 'p' and re.search(r'(?i)cvs|duane|walgreen', name) and not [p for p in twin if p['open'] != 'permanently_closed']:
            why['chain pharmacy that Overture does not have'] += 1
            continue
        if any(same(v[3], name) and v[2] == k for _, v in taken.near(at, 45)):
            continue
        row = [at[0], at[1], k, tidy_name(name, k), street(t) or place(next((p['w'] for p in twin if p['w']), '')), h, phone(t.get('phone') or t.get('contact:phone')) or next((p['ph'] for p in twin if p['ph']), '')]
        rows.append(row)
        taken.add(at, row)
    n0 = len(rows)
    for p in sorted(places, key=lambda p: -p['sure']):
        good = DRUG if p['k'] == 'p' else FOOD
        if p['k'] == 'c' or p['open'] != 'open' or p['sure'] < .95 or p['src'] == 'BrightQuery' or not good.search(p['n']) or NOT.search(p['n']) or GONE.search(p['n']) or not near(p['at']):
            continue
        if any(same(v[3], p['n']) or v[2] == p['k'] and d < 20 for d, v in taken.near(p['at'], 120)):
            continue
        row = [*p['at'], p['k'], tidy_name(p['n'], p['k']), place(p['w']), 0, p['ph']]
        rows.append(row)
        taken.add(p['at'], row)
    rows = [[round(r[0] * 1e5), round(r[1] * 1e5), *r[2:6], *([r[6]] if r[6] else [])] for r in sorted(rows, key=lambda r: (round(r[0], 5), r[1]))]
    with open(out, 'w') as f:
        f.write('[' + ',\n'.join(json.dumps(r, ensure_ascii=False, separators=(',', ':')) for r in rows) + ']')
    print(len(rows), 'shops,', n0, 'from OpenStreetMap;', dict(Counter(r[2] for r in rows)), '; with hours', dict(Counter(r[2] for r in rows if r[5])), dict(why))
