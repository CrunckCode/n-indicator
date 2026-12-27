# Builds ../docs/addresses.json from the Overture Maps address file (addr/a.parquet, made by addr/get.py).
# Each street keeps only the house numbers needed to place any other number to within about 40 metres.
import pyarrow.parquet as pq,re,json,math
from collections import defaultdict,Counter
T=pq.read_table('addr/a.parquet').to_pydict()
tt=json.load(open('../docs/timetable.json'))
path=[(r['y'],r['x']) for r in tt if r['k']=='stop' and r['s']=='path']
KX=math.cos(math.radians(40.72))*111320; KY=110950
SUF=dict(ST='Street',AVE='Avenue',RD='Road',PL='Place',BLVD='Boulevard',DR='Drive',LN='Lane',CT='Court',PKWY='Parkway',TER='Terrace',EXPY='Expressway',CRES='Crescent',CIR='Circle',HWY='Highway',TPKE='Turnpike',GRN='Green',CONC='Concourse',PLZ='Plaza',SQ='Square',PROM='Promenade',TRL='Trail',HTS='Heights',CV='Cove',ALY='Alley',EXT='Extension',BRG='Bridge',MT='Mount',FT='Fort',BCH='Beach',N='North',S='South',E='East',W='West',SW='Southwest',SE='Southeast',NW='Northwest',NE='Northeast',GDNS='Gardens',ESPL='Esplanade',SVC='Service',APPR='Approach',XING='Crossing',PT='Point',CTR='Center',IS='Island',PK='Park',LNDG='Landing',MNR='Manor',VLG='Village',CP='Camp',TUNL='Tunnel',PIER='Pier',HL='Hill',RDG='Ridge',VW='View',EST='Estate',ESTS='Estates',GTWY='Gateway',OVAL='Oval',MEWS='Mews',SPUR='Spur')
def ordn(n): n=int(n); return f"{n}{'th' if 10<=n%100<=20 else {1:'st',2:'nd',3:'rd'}.get(n%10,'th')}"
def nice(s):
    w=s.upper().replace('.','').split(); o=[]
    for i,x in enumerate(w):
        if x=='ST' and i<len(w)-1 and not w[i-1:i][0:1]==[] and re.fullmatch(r'\d+',w[i-1]): o.append('Street')
        elif x=='ST' and i<len(w)-1 and w[i+1] not in SUF and w[i+1] not in ('PLAZA','SQUARE','COURT','PLACE','EXTENSION','TERRACE'): o.append('St')
        elif len(x)==1 and i==1 and w[0] in('AVE','AVENUE','BLOCK'): o.append(x)   # Avenue S is a letter, not South
        elif x in SUF: o.append(SUF[x])
        elif re.fullmatch(r'\d+',x): o.append(ordn(x))
        elif x in('FDR','JFK','RFK','II','III','IV'): o.append(x)
        elif re.fullmatch(r"MC[A-Z]{3,}",x): o.append('Mc'+x[2:].capitalize())
        elif re.match(r"[OD]'[A-Z]",x): o.append(x[:2]+x[2:].capitalize())
        elif x in('OF','THE','AND') and i: o.append(x.lower())
        elif re.fullmatch(r'\d+(ST|ND|RD|TH)',x): o.append(x.lower())
        else: o.append('-'.join(p.capitalize() for p in x.split('-')))
    return re.sub(r'\b(Mac|Mc) (?=[A-Z][a-z]{3})(?!Street|Avenue|Place|Road|Drive|Lane|Court)',r'\1',' '.join(o))
B={'100':'Manhattan','101':'Manhattan','102':'Manhattan','103':'Staten Island','104':'Bronx','112':'Brooklyn','108':'Bronx'}
S=defaultdict(lambda:defaultdict(list)); drop=Counter(); near={}
for n,st,z,lv,src,x,y in zip(T['n'],T['st'],T['zip'],T['lv'],T['src'],T['x'],T['y']):
    if src.startswith('us/ny'): 
        a=B.get((z or '')[:3],'Queens')
        if z=='10044': a='Roosevelt Island'
        elif z in('11691','11692','11693','11694','11697'): a='Rockaway, Queens'
        # islands with no way to walk to a station
        if (y<40.696 and x<-74.0105 and y>40.683 and a=='Manhattan') or x<-74.03 and a=='Manhattan' or (y>40.786 and y<40.80 and -73.895<x<-73.87): continue
    elif lv.startswith('NJ'):
        if min(math.hypot((y-p[0])*KY,(x-p[1])*KX) for p in path)>3200: continue
        a=re.sub(r' (Borough|Township|Town|City of)$','',lv.split(', ')[-1])+', NJ'
    else: continue
    m=re.match(r'\s*(\d+)(?:-(\d+))?',n or '')
    if not m or not st: drop[a]+=1; continue
    # Queens writes 37-12: the block, then the house. Other places write 10-12 for a range, so only the city's count. 37-12 is kept as 37012.
    if m[2] and 'Queens' in a: k=int(m[1])*1000+int(m[2])
    else: k=int(m[1])
    if not k or k>400000: drop[a]+=1; continue
    h=bool(m[2]) and 'Queens' in a
    S[(nice(st),a)][(h,k)].append((y,x))
med=lambda v:sorted(v)[len(v)//2]
def simp(p,eps=40):
    keep={0,len(p)-1}; st=[(0,len(p)-1)]
    while st:
        i,j=st.pop(); 
        if j-i<2: continue
        w,wd=None,eps
        for q in range(i+1,j):
            f=(p[q][0]-p[i][0])/((p[j][0]-p[i][0]) or 1)
            d=math.hypot((p[i][1]+f*(p[j][1]-p[i][1])-p[q][1])*KY,(p[i][2]+f*(p[j][2]-p[i][2])-p[q][2])*KX)
            if d>wd: w,wd=q,d
        if w is not None: keep.add(w); st+=[(i,w),(w,j)]
    return [p[i] for i in sorted(keep)]
areas=sorted({a for _,a in S}); out=[]; tot=0
for (name,a),v in sorted(S.items()):
    for hy in (False,True):
        p=[(k,med([q[0] for q in z]),med([q[1] for q in z])) for (h,k),z in sorted(v.items()) if h==hy]
        if not p: continue
        if hy is False and len(p)<3 and sum(h for h,_ in v)>10: continue   # stray unhyphenated numbers on a hyphenated street
        q=simp(p); tot+=len(q); f=[]; L=None
        for k,y,x in q:
            c=(k,round((y-40.48)*1e4),round((x+74.27)*1e4))
            f+= [c[0],c[1],c[2]] if not f else [c[0]-L[0],c[1]-L[1],c[2]-L[2]]; L=c
        out.append([name,areas.index(a)]+([1] if hy else [0])+f)
ST={}
import numpy as np
P=np.array([(y,x,areas.index(a)) for (_,a),v in S.items() for z in v.values() for y,x in z[:1]])
for r in tt:
    if r['k']!='stop': continue
    d=((P[:,0]-r['y'])*KY)**2+((P[:,1]-r['x'])*KX)**2; q=np.argsort(d)[:15]
    ST[r['id']]=int(Counter(P[q,2].astype(int).tolist()).most_common(1)[0][0])
json.dump({'areas':areas,'st':ST,'s':out},open('../docs/addresses.json','w'),separators=(',',':'))
import os,gzip
print(len(out),tot,os.path.getsize('../docs/addresses.json'),len(gzip.compress(open('../docs/addresses.json','rb').read())),drop.most_common(9)); print(Counter(areas[o[1]] for o in out))

for i,a in enumerate(areas): print(a,sorted({r['n'] for r in tt if r['k']=='stop' and ST[r['id']]==i})[:400 if 'NJ' in a or a in('Roosevelt Island','Rockaway, Queens','Staten Island') else 6])
print([o[0] for o in out if re.search('Mac[A-Z]|FDR|World Trade|Rockefeller|Penn |Avenue S|7th Avenue|Times',o[0])])
