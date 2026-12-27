import urllib.request,io,re,json,sys
import pyarrow.parquet as pq
from concurrent.futures import ThreadPoolExecutor
B="https://overturemaps-us-west-2.s3.us-west-2.amazonaws.com/"
P="release/2026-12-16.0/theme=addresses/type=address/"
keys=[];tok=''
x=urllib.request.urlopen(B+"?list-type=2&prefix="+P+"&max-keys=1000").read().decode()
keys=re.findall(r'<Key>([^<]*parquet)</Key>.*?<Size>(\d+)',x)
print(len(keys))
def rng(k,a,b):
    for t in range(4):
        try:
            return urllib.request.urlopen(urllib.request.Request(B+k,headers={'Range':f'bytes={a}-{b}'}),timeout=60).read()
        except Exception as e: err=e
    raise err
W,E,S,N=-74.27,-73.68,40.48,40.93
def f(ks):
    k,s=ks;s=int(s)
    t=rng(k,s-8,s-1);n=int.from_bytes(t[:4],'little')
    d=rng(k,s-8-n,s-1)
    m=pq.read_metadata(io.BytesIO(b'PAR1'+d))
    out=[]
    names=None
    for i in range(m.num_row_groups):
        g=m.row_group(i);st={}
        for c in range(g.num_columns):
            q=g.column(c)
            if q.path_in_schema.startswith('bbox.') and q.statistics: st[q.path_in_schema[5:]]=(q.statistics.min,q.statistics.max)
        if len(st)<4: out.append((k,i,'nostat'));continue
        if st['xmax'][1]>=W and st['xmin'][0]<=E and st['ymax'][1]>=S and st['ymin'][0]<=N: out.append((k,i,g.num_rows,g.total_byte_size,st))
    return s,m.num_row_groups,out,[m.row_group(0).column(c).path_in_schema for c in range(m.row_group(0).num_columns)]
R=list(ThreadPoolExecutor(12).map(f,keys))
print(R[0][3])
hits=[o for r in R for o in r[2]]
for h in hits: print(h)
json.dump([dict(k=h[0],s=int(dict(keys)[h[0]]),g=h[1]) for h in hits if h[2]!='nostat'],open('hits.json','w'))
