#!/usr/bin/env python3
"""restrooms.json: public toilets of New York City and the New Jersey side, for "Toilets near you".

Sources: NYC Open Data "Public Restrooms" (i7jb-7jku), which has names and hours, and OpenStreetMap through Overture Maps
(Open Database License), which has more places and the exact spot of the door. Station toilets stay in toilets.json.
usage: pip install pyarrow shapely; python3 -I restroomgen.py 2026-12-16.0 ../raw/restrooms.json ../docs/restrooms.json
The second file is https://data.cityofnewyork.us/resource/i7jb-7jku.json?$limit=5000 . Write - for it to use OpenStreetMap alone.
Each row: [id, lat, lon, name, where, hours, marks, floor]. hours: 0 when not published, 24 for always,
or [[days, open, close], ...], days as bits from Monday = 1, minutes after midnight, close past 1440 for after midnight.
marks: c customers only, f costs money, s step-free, b changing table, p portable or temporary, y not open all year,
d the door is known, l open later in warm months (the hours are the short winter ones), h closed on holidays, k ask for a key, o outside the fare gates,
q a public space inside a private building, a in an airport terminal, maybe behind security, x closed for now, says the city.
"""
import json, math, re, sys, zlib
from collections import Counter

W, E, S, N = -74.35, -73.65, 40.48, 40.95
KY, KX = 110950, 84370
AIRPORTS = [('JFK', 40.6455, -73.7845, 1900), ('Newark Airport', 40.6905, -74.177, 1700), ('LaGuardia', 40.7725, -73.871, 1500)]
DAYS = ['mo', 'tu', 'we', 'th', 'fr', 'sa', 'su']


def dist(a, b):
    return math.hypot((a[0] - b[0]) * KY, (a[1] - b[1]) * KX)


def tidy(rows):
    """Joins days with the same hours, and sorts them."""
    d = {}
    for days, a, b in rows:
        d[(a, b)] = d.get((a, b), 0) | days
    return sorted(([k, a, b] for (a, b), k in d.items()), key=lambda r: ((r[0] & -r[0]), r[1])) or 0


def osm_hours(t):
    """Opening hours in OpenStreetMap's own notation. Anything with months, dates or words gives 0: not known."""
    t = (t or '').strip()
    if t == '24/7':
        return 24
    out = {}
    for part in filter(None, (p.strip() for p in t.split(';'))):
        if re.fullmatch(r'PH( off)?', part):
            continue
        m = re.fullmatch(r'((?:Mo|Tu|We|Th|Fr|Sa|Su)(?:[-, ]+(?:Mo|Tu|We|Th|Fr|Sa|Su|PH))*)?\s*(off|closed|\d\d?:\d\d-\d\d?:\d\d(?:\s*,\s*\d\d?:\d\d-\d\d?:\d\d)*)', part)
        if not m:
            return 0
        days = 0
        for a, b in re.findall(r'(Mo|Tu|We|Th|Fr|Sa|Su)(?:-(Mo|Tu|We|Th|Fr|Sa|Su))?', m[1] or 'Mo-Su'):
            i, j = DAYS.index(a.lower()), DAYS.index((b or a).lower())
            while True:
                days |= 1 << i
                if i == j:
                    break
                i = (i + 1) % 7
        times = []
        for a, b, c, d in re.findall(r'(\d\d?):(\d\d)-(\d\d?):(\d\d)', m[2]):
            o, c = int(a) * 60 + int(b), int(c) * 60 + int(d)
            times.append((o, c if c > o else c + 1440))
        for i in range(7):  # a later rule replaces an earlier one for the same day
            if days >> i & 1:
                out[i] = times
    return tidy([(1 << i, a, b) for i, l in out.items() for a, b in l])


def overture(release):
    import pyarrow.dataset as ds, pyarrow.fs as fs, shapely
    from shapely import STRtree
    s3 = fs.S3FileSystem(anonymous=True, region='us-west-2')
    box = (ds.field('bbox', 'xmin') < E) & (ds.field('bbox', 'xmax') > W) & (ds.field('bbox', 'ymin') < N) & (ds.field('bbox', 'ymax') > S)

    def read(path, cols, more=None):
        d = ds.dataset(f'overturemaps-us-west-2/release/{release}/{path}/', filesystem=s3, format='parquet')
        return [r for b in d.to_batches(filter=box if more is None else box & more, columns=cols) for r in b.to_pylist()]

    named = ds.field('names').is_valid()
    shapes = []  # what a toilet can be inside of, best name first
    for r in read('theme=buildings/type=building', ['names', 'geometry'], named):
        shapes.append((0, r))
    ok = {'park': 1, 'playground': 0, 'plaza': 1, 'garden': 1, 'zoo': 1, 'stadium': 1, 'recreation_ground': 1, 'nature_reserve': 2, 'golf_course': 1, 'retail': 1, 'university': 2, 'college': 2, 'pedestrian': 1, 'theme_park': 1, 'beach_resort': 1, 'marina': 1, 'state_park': 2, 'national_park': 3, 'hospital': 1, 'water_park': 1, 'dog_park': 3}
    for r in read('theme=base/type=land_use', ['names', 'geometry', 'class'], named):
        if r['class'] in ok:
            shapes.append((1 + ok[r['class']], r))
    geo = [shapely.from_wkb(r['geometry']) for _, r in shapes]
    tree = STRtree(geo)
    out = []
    for r in read('theme=base/type=infrastructure', ['geometry', 'names', 'class', 'source_tags', 'sources'], ds.field('class') == 'toilets'):
        t, g = dict(r['source_tags'] or []), shapely.from_wkb(r['geometry']).centroid
        if t.get('access') in ('private', 'no', 'permit') or t.get('toilets:access') in ('private', 'no') or t.get('airside') == 'yes' or 'ticket' in t.get('description', '') or 'only open during events' in t.get('note', '') or 'construction' in t:
            continue
        own = (r['names'] or {}).get('primary') or ''
        if re.fullmatch(r"(?i)(the )?((public|men'?s|wom[ea]n'?s|ladies'?|family|all.?gender|unisex|main|gender neutral)\s*(/|and|&)?\s*)*(rest ?rooms?|bath ?rooms?|toilets?|comfort stations?|wash ?rooms?|wc|lavatory|room)?\W*", own):
            own = ''
        spots = sorted(((shapes[i][0], geo[i].area, shapes[i][1]['names']['primary']) for i in tree.query(g, predicate='intersects')), key=lambda x: (x[0] > 0, x[1]))
        inside = [n for k, _, n in spots if not re.search(r'(?i)^(comfort station|restrooms?|public restroom|bathrooms?)$', n)]
        lv = t.get('level', '')
        out.append({'id': r['sources'][0]['record_id'].split('@')[0], 'at': (g.y, g.x), 'own': own, 'in': inside, 'level': int(lv) if re.fullmatch(r'-?\d', lv) else 0, 'hours': osm_hours(t.get('opening_hours')),
                    'marks': ('c' if t.get('access') == 'customers' else '') + ('f' if t.get('fee') == 'yes' else '') + ('s' if 'yes' in (t.get('wheelchair'), t.get('toilets:wheelchair')) or t.get('wheelchair') == 'designated' else '') + ('b' if t.get('changing_table') == 'yes' else '') + ('p' if t.get('portable') == 'yes' or t.get('toilets:disposal') == 'chemical' else '') + ('y' if t.get('seasonal') in ('yes', 'summer') or re.search(r'(Apr|May|Jun).*(Sep|Oct|Nov)|[Ss]easonal', t.get('opening_hours', '') + t.get('description', '')) else ''),
                    'brand': t.get('brand', '')})
    # The men's and the women's door of one place are one toilet
    out.sort(key=lambda x: (-len(x['marks']), x['id']))
    keep = []
    for o in out:
        near = next((k for k in keep if dist(k['at'], o['at']) < 35 and k['level'] == o['level'] and k['in'][:1] == o['in'][:1]), None)
        if not near:
            keep.append(o)
        elif not near['hours']:
            near['hours'] = o['hours']
    return keep



# Hours of the city's list that are written in their own way, in OpenStreetMap's notation. Read again after a refresh: the script prints new ones.
HAND = {
    '8am-4pm, Open later seasonally': ('08:00-16:00', 'l'),
    'March-October: 7am - 11pm, November-March: 7am - 10pm': ('07:00-22:00', 'l'),
    'Fall, spring summer: 7am - 9pm. Winter: 7am - 5:30pm': ('07:00-17:30', 'l'),
    '7am-8pm, open later during Shakespeare in the Park': ('07:00-20:00', 'l'),
    'Bathrooms are open from 7 a.m.-7 p.m., with a one-hour closure for cleaning from 12 noon-1 p.m.': ('07:00-12:00,13:00-19:00', ''),
    'Monday to Friday 9:00 am to 8:00 pm, Saturday 10:00 am to 8:00 pm and Sunday 11:00 am to 7:00 pm': ('Mo-Fr 09:00-20:00; Sa 10:00-20:00; Su 11:00-19:00', ''),
    '10 am to 5 pm on weedays': ('Mo-Fr 10:00-17:00', ''),
    'TUES-SUN 12pm-10pm': ('Tu-Su 12:00-22:00', ''),
    'January - April: 7am-10pm; May - September: 7am-11pm; October: 7am-10pm; November - December: Mon - Wed: 7am-10pm, Thurs - Sun: 7am-midnight': ('07:00-22:00', 'l'),
    'Mon-Thurs-4:00pm-10pm Fri-Sat 11:00am-11:00pm Sunday 11:00am-10:00pm': ('Mo-Th 16:00-22:00; Fr-Sa 11:00-23:00; Su 11:00-22:00', ''),
    '7:00am-11:00pm (indoor season) 8:00am-7:30pm (outdoor season)': ('08:00-19:30', ''),
    'Mon-Tues: 8am - 12am; Wed-Thurs: 10am - 12am; Fri: 8am - 10pm; Sat-Sun: 8am - 10:30pm': ('Mo-Tu 08:00-24:00; We-Th 10:00-24:00; Fr 08:00-22:00; Sa-Su 08:00-22:30', ''),
    'Friday 4:00-10:00pm, Saturday 12:00pm-10:00pm, Sunday 12:00pm-6:00pm': ('Fr 16:00-22:00; Sa 12:00-22:00; Su 12:00-18:00', ''),
    'Open M-F, 8am-8pm': ('Mo-Fr 08:00-20:00', ''),
    'Monday to Saturday: 7:00 am-11:00 pm; Sunday & holidays: 11:00 am-7:00 pm': ('Mo-Sa 07:00-23:00; Su 11:00-19:00', ''),
    "Everyday 11:30 am-7:30 pm, except Mondays, Thanksgiving, Christmas, and New Year's; closed four times a year, each time for four consecutive days, for installation of new exhibits": ('Tu-Su 11:30-19:30', 'h'),
    'Monday to Friday: 8:00 am-7:00 pm': ('Mo-Fr 08:00-19:00', ''),
    'Monday to Friday: 8:00 am-10:00 pm; Saturday & Sunday: 9:00 am-10:00 pm': ('Mo-Fr 08:00-22:00; Sa-Su 09:00-22:00', ''),
    'Mon-Thurs: 10am - 12am; Fri: 10am - 10pm; Sat-Sun: 8am - 12am': ('Mo-Th 10:00-24:00; Fr 10:00-22:00; Sa-Su 08:00-24:00', ''),
    'Sun, Mon, Weds: 9:30am - 10pm; Tues, Thurs-Sat: 9:30am - 8pm': ('Su,Mo,We 09:30-22:00; Tu,Th-Sa 09:30-20:00', ''),
    'Weekends, 10am-1pm': ('Sa-Su 10:00-13:00', ''),
    '6am - 12am, 8am - 10pm': ('08:00-22:00', ''),
    '6am - 1am, 7am - 10pm': ('07:00-22:00', ''),
    'Weekdays - 12pm-Dusk Weekends 11am-Dusk': ('Mo-Fr 12:00-16:30; Sa-Su 11:00-16:30', 'l'),
    'Monday to Saturday: 8:30 am-10:00 pm; Sundays: 10:00 am-7:00 pm.': ('Mo-Sa 08:30-22:00; Su 10:00-19:00', ''),
    'M-T 10:00am-2:20pm W-S 10:00am-10:00pm': ('Mo-Tu 10:00-14:20; We-Su 10:00-22:00', ''),
    'Mon-Wed: 7:30am - 11pm; Thurs-Sun: 7:30am - 9:30pm': ('Mo-We 07:30-23:00; Th-Su 07:30-21:30', ''),
    'Mon-Fri - 7:00am - 12:00am Sat-Sun 7:00am-10:00pm': ('Mo-Fr 07:00-24:00; Sa-Su 07:00-22:00', ''),
    '11:00am - 10:00pm midnight on weekends': ('11:00-22:00', ''),
    'Monday to Saturday: 7:30 am-9:30 pm; Sunday: 11:00 am-7:00 pm': ('Mo-Sa 07:30-21:30; Su 11:00-19:00', ''),
    'M-F 10:30am-5:15pm S-S 12:00pm-8:00pm': ('Mo-Fr 10:30-17:15; Sa-Su 12:00-20:00', ''),
    '7:30am - 8:30pm/dusk': ('07:30-16:30', 'l'),
}
SKIP = {'Open by permit', 'Open during Urban Park Ranger programming', 'Open during games and weekends in ball season'}
NOHOURS = {'0', 'Tuesday-Saturday', 'https://sifunpark.com/2023-hours/', 'None', 'N/A', 'Temp Closed', ''}
TIME = r'(\d\d?)(?::(\d\d))? ?([ap])\.?m\.?'
new = Counter()


def clock_(h, m, half):
    return (int(h) % 12 + (12 if half == 'p' else 0)) * 60 + int(m or 0)


def city_hours(text, library):
    """(hours, extra marks)"""
    t = ' '.join((text or '').split())
    if t in NOHOURS:
        return 0, ''
    if re.search(r'(?i)^(open )?24(/7| hours)$', t):
        return 24, ''
    k = re.sub(r'(?<=day), (?=\d)|(?<=pm), (?=and)', ' ', t)
    if t in HAND or k in HAND:
        h, m = HAND.get(t) or HAND[k]
        return osm_hours(h), m
    low = t.lower().replace('–', '-').replace('midnight', '12 am').replace('noon', '12 pm')
    if library or re.match(r'(sun|mon)day:?\s', low) and low.count('day') > 5:
        rows = []
        for name, rest in re.findall(r'(mon|tue|wed|thu|fri|sat|sun)[a-z]*:?\s*(closed|[^a-z]*\d[^a-z]*[ap]\.?m[^a-z]*[ap]\.?m)', low):
            v = re.findall(TIME, rest)
            if len(v) == 2:
                a, b = clock_(*v[0]), clock_(*v[1])
                if a >= b and v[0][2] == 'p':  # "10:00 pm - 7:00 pm" in the city's list means 10 am
                    a -= 720
                rows.append((1 << DAYS.index(name[:2]), a, b))
        if rows:
            return tidy(rows), ''
    low = re.sub(r'^(open )?(everyday|all days,|monday to sunday,?)\s*|\s*(daily|et)$', '', low).strip()
    m = re.fullmatch(TIME + r'\s*(?:-|to)\s*(?:' + TIME + r'|dusk)', low)
    if m:
        a = clock_(*m.groups()[:3])
        if not m[4]:
            return [[127, a, 990]], 'l'  # dusk: half past four, the earliest of the year
        b = clock_(*m.groups()[3:])
        return [[127, a, b if b > a else b + 1440]], ''
    new[t] += 1
    return 0, ''


def short(note):
    """Only a note that helps to find the door, and not a long one."""
    t = ' '.join(note.split())
    return t if len(t) < 110 and re.search(r'(?i)level|floor|concourse|located|next to|between|near|inside|basement', t) else ''


def city_rows(path):
    out = []
    for r in json.load(open(path)):
        note, text, kind = r.get('additional_notes') or '', ' '.join((r.get('hours_of_operation') or '').split()), r['location_type']
        if r.get('open') == 'Future' or text in SKIP or 'staff only' in note:
            continue
        if re.search(r'(?i)(park|prk)wa?y (gas|snack)|gas station', r['facility_name']):
            continue  # highway stops: nobody walks there
        lib = kind == 'Library'
        hours, marks = city_hours(text, lib)
        name = re.sub(r'\s+', ' ', r['facility_name']).strip()
        name = re.sub(r', (BPL|NYPL|QPL)$| POPS$| (Modular|APT)$| (MTA|LIRR) Restroom$', '', name)
        if r['status'] != 'Operational' or text == 'Temp Closed':
            marks += 'x'
        if r.get('open') == 'Seasonal':
            marks += 'y'
        if r.get('accessibility') == 'Fully Accessible':
            marks += 's'
        if (r.get('changing_stations') or '').strip('"').startswith('Yes'):
            marks += 'b'
        if lib:
            marks += 'h'
        if re.search(r'(?i)\bkeys?\b|security will grant', note):
            marks, note = marks + 'k', ''
        if 'outside of fare gates' in note:
            marks, note = marks + 'o', ''
        if 'restaurant visitors' in note:
            marks, note = marks + 'c', ''
        if kind == 'Privately Owned Public Space':
            marks += 'q'
        if kind in ('Park',) or r.get('operator') in ('Throne Labs', 'NYC DOT/JCDecaux'):
            marks += 'd'
        if re.search(r'(?i)free to use|cycle alliance|^n/?a|^\W*$', note):
            note = ''
        at = float(r['latitude']), float(r['longitude'])
        head, _, rest = note.partition(',')
        if flat(head) and flat(head) in flat(name):
            note = rest.strip()
        i = 'c%08x' % zlib.crc32(f"{r['facility_name']}|{at[0]:.4f}|{at[1]:.4f}".encode())
        if S < at[0] < N and W < at[1] < E and all(x['id'] != i for x in out):  # a few rows are in the list twice
            out.append({'id': i, 'at': at, 'name': name, 'where': short(note), 'hours': hours, 'marks': marks, 'level': 0, 'kind': kind})
    return out


def flat(s):
    return re.sub(r'[^a-z0-9]', '', s.lower().replace('’', ''))


def merge(city, osm):
    """The city knows names and hours, OpenStreetMap the door. Every place of one list is used once."""
    pairs = []
    for i, c in enumerate(city):
        for j, o in enumerate(osm):
            if abs(c['at'][0] - o['at'][0]) > .003 or abs(c['at'][1] - o['at'][1]) > .004:
                continue
            d = dist(c['at'], o['at'])
            same = any(flat(c['name']) and (flat(c['name']) in flat(n) or flat(n) in flat(c['name'])) for n in o['in'] + [o['own']] if len(flat(n)) > 4)
            if d < (60 if c['kind'] == 'Park' else 30) or same and d < 250:
                pairs.append((d, i, j))
    a, b = {}, set()
    for d, i, j in sorted(pairs):
        if i not in a and j not in b:
            a[i] = j
            b.add(j)
    rows = []
    for i, c in enumerate(city):
        o = osm[a[i]] if i in a else None
        at = o['at'] if o and 'o' not in c['marks'] else c['at']
        marks = c['marks'] + (''.join(m for m in o['marks'] if m in 'bp') + 'd' if o else '')
        rows.append([c['id'], at, c['name'], c['where'], c['hours'], marks, o['level'] if o else 0])
    for j, o in enumerate(osm):
        # A second dot for a place the city already has
        if j in b or any(dist(c['at'], o['at']) < 25 for c in city):
            continue
        if o['hours'] == [[127, 420, 720], [127, 780, 1140]] or 'Grand Central Terminal' in o['in']:
            continue  # the subway's own toilets are in toilets.json
        name = o['own'] or (o['brand'] and o['brand'] + ' toilet') or (o['in'] or ['Public toilet'])[0]
        where, marks = next((n for n in o['in'] if n != name), ''), o['marks'] + 'd'
        port = next((n for n, y, x, r in AIRPORTS if dist((y, x), o['at']) < r), None)
        if port:
            name, where, marks = f'{port} {name}', '', marks + 'a'
            if any(r[2] == name and dist(r[1], o['at']) < 150 for r in rows):
                continue
        rows.append([o['id'], o['at'], name, where, o['hours'], marks, o['level']])
    return rows, len(a)


if __name__ == '__main__':
    release, path, out = sys.argv[1:4]
    osm = overture(release)
    city = city_rows(path) if path != '-' else []
    rows, both = merge(city, osm)
    rows = [[i, round(at[0], 5), round(at[1], 5), n, w, h, ''.join(sorted(set(m))), lv] for i, at, n, w, h, m, lv in rows]
    assert len({r[0] for r in rows}) == len(rows), 'two rows with one id'
    with open(out, 'w') as f:
        f.write('[' + ',\n'.join(json.dumps(r, ensure_ascii=False, separators=(',', ':')) for r in rows) + ']')
    print(len(rows), 'toilets:', len(city), 'from the city,', both, 'of them also on OpenStreetMap;', sum(r[5] != 0 for r in rows), 'with hours;', sum('x' in r[6] for r in rows), 'closed for now')
    if new:
        print('Hours not understood, add them to HAND:', *new.items(), sep='\n  ')
