#!/usr/bin/env python3
"""Station entrances from OpenStreetMap: osm-entrances.json, a list of [node id, lat, lon, tags].

Reads the node part of the whole-world file kept in the public Amazon copy (osm-planet-us-west-2), in pieces, and keeps
only railway entrances around New York. About 70 GB passes through and nothing big is stored: 10 to 15 minutes on a fast line.
usage: pip install osmium; python3 osmentrances.py planet/pbf/2026/planet-261221.osm.pbf ../raw/osm-entrances.json
With "shops" at the end it keeps pharmacies and food shops instead, for shopgen.py: ... ../raw/osm-shops.json shops
Map data (c) OpenStreetMap contributors, Open Database License.
"""
import json, re, struct, sys, time, urllib.request, zlib
from concurrent.futures import ProcessPoolExecutor
import osmium

URL = 'https://osm-planet-us-west-2.s3.amazonaws.com/' + sys.argv[1]
PIECE = 64 << 20
SOUTH, WEST, NORTH, EAST = 39.2, -75.3, 42.0, -71.8
START = re.compile(rb'\x00\x00\x00[\x0c-\x20]\x0a\x07OSMData')
SHOPS = sys.argv[3:] == ['shops']
if SHOPS:
    WANT = osmium.filter.TagFilter(('amenity', 'pharmacy'), *(('shop', k) for k in ('supermarket', 'convenience', 'grocery', 'greengrocer', 'chemist', 'deli')))
    WORDS = [b'pharmacy', b'supermarket', b'convenience', b'grocer', b'chemist', b'deli']
else:
    WANT = osmium.filter.TagFilter(('railway', 'subway_entrance'), ('railway', 'train_station_entrance'), ('public_transport', 'entrance'))
    WORDS = [b'subway_entrance', b'station_entrance']
_head = None


def get(a, b):
    for n in range(6):
        try:
            with urllib.request.urlopen(urllib.request.Request(URL, headers={'Range': f'bytes={a}-{b}'}), timeout=120) as r:
                return r.read()
        except OSError:
            if n == 5:
                raise
            time.sleep(2 * n + 1)


def varint(b, i):
    n = s = 0
    while True:
        c = b[i]
        i += 1
        n |= (c & 127) << s
        s += 7
        if c < 128:
            return n, i


def length(h, j):
    while h[j] != 0x18:  # skip index data in front of the size
        n, k = varint(h, j + 1)
        j = k + n
    return varint(h, j + 1)[0]


def blobs(a):
    d = get(a, a + PIECE - 1)
    m = START.search(d)
    i = m.start() if m else len(d)
    while i < min(PIECE, len(d)):
        if i + 40 > len(d):
            d += get(a + len(d), a + len(d) + 999)
        n = struct.unpack('>I', d[i:i + 4])[0]
        body = i + 4 + n
        end = body + length(d[i + 4:body], 9)
        if end > len(d):
            d += get(a + len(d), a + end + 99)
        yield d[i:end], d[body:end]
        i = end


def unpack(b):
    i = 0
    while i < len(b):
        t = b[i]
        n, k = varint(b, i + 1)
        if t & 7 == 0:
            i = k
            continue
        if t >> 3 == 1:
            return b[k:k + n]
        if t >> 3 == 3:
            return zlib.decompress(b[k:k + n])
        i = k + n
    raise ValueError('unknown packing')


def head():
    global _head
    if _head is None:
        d = get(0, 200000)
        n = struct.unpack('>I', d[:4])[0]
        _head = d[:4 + n + length(d[4:4 + n], 11)]
    return _head


def piece(a):
    """(True when only ways and relations are left, entrances found)"""
    out, nodes, any_ = [], False, False
    for whole, body in blobs(a):
        r = unpack(body)
        any_ = True
        n, k = varint(r, 1)
        group = k + n
        _, g = varint(r, group + 1)
        if r[g] >> 3 != 2:
            continue
        nodes = True
        names = r[k:k + n]
        if not any(w in names for w in WORDS):
            continue
        for o in osmium.FileProcessor(osmium.io.FileBuffer(head() + whole, 'pbf')).with_filter(WANT):
            if o.is_node() and SOUTH < o.location.lat < NORTH and WEST < o.location.lon < EAST:
                out.append([o.id, o.location.lat, o.location.lon, dict(o.tags)])
    return any_ and not nodes, out


if __name__ == '__main__':
    size = int(urllib.request.urlopen(urllib.request.Request(URL, method='HEAD')).headers['Content-Length'])
    found, step = [], 80
    with ProcessPoolExecutor(20) as pool:
        for n in range(0, size, PIECE * step):
            done = list(pool.map(piece, range(n, min(size, n + PIECE * step), PIECE)))
            for _, o in done:
                found += o
            print(f'{min(size, n + PIECE * step) / 1e9:.0f} of {size / 1e9:.0f} GB, {len(found)} found', flush=True)
            if all(over for over, _ in done[-5:]):
                break
    json.dump(sorted(found), open(sys.argv[2], 'w'), ensure_ascii=False)
