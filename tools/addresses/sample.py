# 24,000 random real addresses, as the source file writes them
import sys,json,random,re,math
sys.path.insert(0,'.')
import pyarrow.parquet as pq
T=pq.read_table('addresses/a.parquet').to_pylist(); random.seed(7); random.shuffle(T); o=[]; nj=0
tt=json.load(open('../docs/timetable.json')); P=[(r['y'],r['x']) for r in tt if r['k']=='stop' and r['s']=='path']
for r in T:
    if not r['st'] or not re.match(r'\d',r['n'] or ''): continue
    ny=r['src'].startswith('us/ny')
    if not ny:
        if not r['lv'].startswith('NJ') or nj>6000 or min(math.hypot((r['y']-p[0])*110950,(r['x']-p[1])*84370) for p in P)>3100: continue
        nj+=1
    n=r['n'].split()[0] if not ny else r['n']
    o.append([n,r['st'],r['zip'],r['y'],r['x'],'NY' if ny else re.sub(r' (Borough|Township|Town)$','',r['lv'].split(', ')[-1])])
    if len(o)>=24000: break
json.dump(o,open('addresses/sample.json','w'))
