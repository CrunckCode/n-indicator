# Adds the length of the track to every line in ../docs/timetable.json ("m": metres from its first stop to each stop).
# Lengths follow the official GTFS shapes. usage: python3 -I distgen.py <subway gtfs folder> <PATH gtfs folder> <timetable.json>
import csv,json,math,sys,statistics
from collections import defaultdict
KY,KX=110950,84370; pair=defaultdict(list)
T=json.load(open(sys.argv[3])); S={r['id']:r for r in T if r['k']=='stop'}; path=[s for s in S.values() if s['s']=='path']
rd=lambda p:csv.DictReader(open(p,encoding='utf-8-sig'))
xy=lambda y,x:(float(x)*KX,float(y)*KY)
def go(d,sub):
    st={}
    for r in rd(d+'/stops.txt'):
        if sub: st[r['stop_id']]=r['stop_id'].rstrip('NS')
        else: y,x=float(r['stop_lat']),float(r['stop_lon']); st[r['stop_id']]=min(path,key=lambda s:math.hypot((s['y']-y)*KY,(s['x']-x)*KX))['id']
    sh=defaultdict(list)
    for r in rd(d+'/shapes.txt'): sh[r['shape_id']].append((int(r['shape_pt_sequence']),*xy(r['shape_pt_lat'],r['shape_pt_lon'])))
    tr={r['trip_id']:r['shape_id'] for r in rd(d+'/trips.txt')}; seq=defaultdict(list)
    for r in rd(d+'/stop_times.txt'): seq[r['trip_id']].append((int(r['stop_sequence']),st[r['stop_id']]))
    pats={(tr[t],tuple(s for _,s in sorted(q))) for t,q in seq.items()}; print(d,len(pats),'patterns')
    for sid,q in pats:
        P=[p[1:] for p in sorted(sh.get(sid,[]))]
        if len(P)<2: continue
        cum=[0]
        for a,b in zip(P,P[1:]): cum.append(cum[-1]+math.dist(a,b))
        def near(s,frm):
            X,Y=xy(S[s]['y'],S[s]['x']); c=[]
            for i,(a,b) in enumerate(zip(P,P[1:])):
                if cum[i+1]<frm: continue
                ux,uy=b[0]-a[0],b[1]-a[1]; l=ux*ux+uy*uy; f=max(0,min(1,((X-a[0])*ux+(Y-a[1])*uy)/l)) if l else 0
                at=cum[i]+f*math.sqrt(l)
                if at>=frm: c.append((math.hypot(X-a[0]-f*ux,Y-a[1]-f*uy),at))
            m=min(c)[0] if c else 9e9
            return next(((x,at) for x,at in c if x<=m+25),(9e9,frm))
        prev=0; last=None
        for s in q:
            off,at=near(s,prev)
            if last and off<300 and last[1]<300: pair[last[0],s].append(at-last[2])
            last=(s,off,at); prev=at
go(sys.argv[1],1); go(sys.argv[2],0)
flat=lambda a,b:math.hypot((S[a]['y']-S[b]['y'])*KY,(S[a]['x']-S[b]['x'])*KX)
D={k:statistics.median(v) for k,v in pair.items()}
bad=[(S[a]['n'],S[b]['n'],round(d),round(flat(a,b))) for (a,b),d in D.items() if d<flat(a,b)*.93 or d>flat(a,b)*1.9+200]; print(len(D),'pairs; odd:',len(bad),bad[:12])
miss=set()
for r in T:
    if r['k']!='line': continue
    m=[0]
    for a,b in zip(r['s'],r['s'][1:]):
        d=D.get((a,b)) or D.get((b,a))
        if d is None or d<flat(a,b)*.93: miss.add((a,b)); d=flat(a,b)*1.1
        m.append(m[-1]+d)
    r['m']=[round(x/10) for x in m]   # tens of metres
print('estimated pairs',len(miss),list(miss)[:8]); json.dump(T,open(sys.argv[3],'w'),separators=(',',':'),ensure_ascii=False)
