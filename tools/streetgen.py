#!/usr/bin/env python3
"""streets.json: the named streets within a short walk of every station, for the small map on "Guide me" and "I'm lost".

Source: Overture Maps Foundation, transportation theme, which is OpenStreetMap data (Open Database License).
usage: pip install pyarrow; python3 streetgen.py 2026-12-16.0
Format: {"n": [names], "s": [[name index, lat, lon, then steps to the next points], ...]} in units of 0.00001 degree.
"""
import json, math, struct, sys
import pyarrow.dataset as ds
import pyarrow.fs as fs

REACH = 480  # metres around a station
KEEP = ['trunk', 'primary', 'secondary', 'tertiary', 'residential', 'unclassified', 'living_street', 'pedestrian']
KY, KX = 110950, 84370

stops = [r for r in json.load(open('../docs/timetable.json')) if r['k'] == 'stop']
cells = {}
for s in stops:
    for a in range(-1, 2):
        for b in range(-1, 2):
            cells.setdefault((int(s['y'] / .006) + a, int(s['x'] / .008) + b), []).append((s['y'], s['x']))


def near(y, x):
    return any(math.hypot((y - a) * KY, (x - b) * KX) < REACH for a, b in cells.get((int(y / .006), int(x / .008)), ()))


def simplify(p, tol):
    if len(p) < 3:
        return p
    (y0, x0), (y1, x1) = p[0], p[-1]
    ux, uy = (x1 - x0) * KX, (y1 - y0) * KY
    n = math.hypot(ux, uy)
    far, at = 0, 0
    for i, (y, x) in enumerate(p[1:-1], 1):
        vx, vy = (x - x0) * KX, (y - y0) * KY
        d = abs(vx * uy - vy * ux) / n if n else math.hypot(vx, vy)
        if d > far:
            far, at = d, i
    return simplify(p[:at + 1], tol)[:-1] + simplify(p[at:], tol) if far > tol else [p[0], p[-1]]


d = ds.dataset(f'overturemaps-us-west-2/release/{sys.argv[1]}/theme=transportation/type=segment/', filesystem=fs.S3FileSystem(anonymous=True, region='us-west-2'), format='parquet')
lo, hi = min(s['y'] for s in stops) - .01, max(s['y'] for s in stops) + .01
west, east = min(s['x'] for s in stops) - .01, max(s['x'] for s in stops) + .01
want = (ds.field('bbox', 'xmin') < east) & (ds.field('bbox', 'xmax') > west) & (ds.field('bbox', 'ymin') < hi) & (ds.field('bbox', 'ymax') > lo) & (ds.field('subtype') == 'road') & ds.field('class').isin(KEEP)
lines = {}
for b in d.to_batches(filter=want, columns=['names', 'geometry', 'class']):
    for names, g in zip(b.column('names').to_pylist(), b.column('geometry').to_pylist()):
        name = (names or {}).get('primary')
        if not name:
            continue
        n = struct.unpack('<I', g[5:9])[0]
        v = struct.unpack(f'<{2 * n}d', g[9:9 + 16 * n])
        p, run = [(v[i + 1], v[i]) for i in range(0, 2 * n, 2)], []
        for i, q in enumerate(p):
            if near(*q) or (i and near(*p[i - 1])) or (i + 1 < n and near(*p[i + 1])):
                run.append(q)
            elif run:
                lines.setdefault(name, []).append(run)
                run = []
        if len(run) > 1:
            lines.setdefault(name, []).append(run)

out, table = [], sorted(lines)
for k, name in enumerate(table):
    # Join pieces of the same street that touch, then drop points a thin map does not need
    pieces = [[(round(y * 1e5), round(x * 1e5)) for y, x in p] for p in lines[name] if len(p) > 1]
    joined = True
    while joined:
        joined, ends = False, {}
        for i, p in enumerate(pieces):
            if p is None:
                continue
            for e in (p[0], p[-1]):
                j = ends.get(e)
                if j is not None and j != i and pieces[j]:
                    q = pieces[j]
                    if q[-1] != e:
                        q = q[::-1]
                    r = p if p[0] == e else p[::-1]
                    if q[-1] == e and r[0] == e:
                        pieces[j], pieces[i], joined = q + r[1:], None, True
                        break
                ends[e] = i
            if joined:
                break
        pieces = [p for p in pieces if p]
    for p in pieces:
        s = simplify([(y / 1e5, x / 1e5) for y, x in p], 2.5)
        s = [(round(y * 1e5), round(x * 1e5)) for y, x in s]
        row, (a, b) = [k, *s[0]], s[0]
        for y, x in s[1:]:
            row += [y - a, x - b]
            a, b = y, x
        out.append(row)
json.dump({'n': table, 's': out}, open('../docs/streets.json', 'w'), ensure_ascii=False, separators=(',', ':'))
print(len(table), 'streets', len(out), 'lines')
