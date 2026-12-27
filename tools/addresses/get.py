import urllib.request,io,json
import pyarrow.parquet as pq, pyarrow as pa
from concurrent.futures import ThreadPoolExecutor
B="https://overturemaps-us-west-2.s3.us-west-2.amazonaws.com/"
def rng(k,a,b):
    for t in range(4):
        try: return urllib.request.urlopen(urllib.request.Request(B+k,headers={'Range':f'bytes={a}-{b}'}),timeout=60).read()
        except Exception as e: err=e
    raise err
class F(io.RawIOBase):
    def __init__(s,k,n): s.k,s.n,s.p=k,n,0
    def seekable(s): return True
    def readable(s): return True
    def seek(s,o,w=0): s.p=o if w==0 else s.p+o if w==1 else s.n+o; return s.p
    def tell(s): return s.p
    def read(s,n=-1):
        if n<0: n=s.n-s.p
        if n==0: return b''
        d=rng(s.k,s.p,min(s.n,s.p+n)-1); s.p+=len(d); return d
H=json.load(open('hits.json'))
md={}
for h in H:
    if h['k'] not in md: md[h['k']]=pq.read_metadata(F(h['k'],h['s']))
C=['number','street','postal_city','postcode','address_levels','sources','bbox']
def g(h):
    t=pq.ParquetFile(F(h['k'],h['s']),metadata=md[h['k']],pre_buffer=True).read_row_group(h['g'],columns=C)
    b=t['bbox'].combine_chunks()
    s=t['sources'].combine_chunks()
    lv=[ '|'.join(x['value'] or '' for x in (r or [])) for r in t['address_levels'].to_pylist()]
    sr=[(r[0]['dataset']) if r else '' for r in s.to_pylist()]
    return pa.table({'n':t['number'],'st':t['street'],'pc':t['postal_city'],'zip':t['postcode'],'lv':lv,'src':sr,'x':b.field('xmin'),'y':b.field('ymin')})
print(len(H))
T=pa.concat_tables(list(ThreadPoolExecutor(8).map(g,H)))
import pyarrow.compute as c
m=c.and_(c.and_(c.greater(T['x'],-74.27),c.less(T['x'],-73.69)),c.and_(c.greater(T['y'],40.48),c.less(T['y'],40.93)))
T=T.filter(m); print(T.num_rows)
pq.write_table(T,'a.parquet')
from collections import Counter
print(Counter(zip(T['src'].to_pylist(),T['lv'].to_pylist())).most_common(70))
print(T.slice(0,5).to_pylist())
i=c.and_(c.equal(T['st'],'WALL STREET'),True)
print([r for r in T.filter(c.match_substring_regex(c.utf8_upper(T['st']),'^WALL ST')).to_pylist()][:25])
