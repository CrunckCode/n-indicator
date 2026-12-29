# Makes ../docs/bus.json: every New York City bus (MTA) and the NJ Transit buses that stop near a PATH station.
# usage: python3 -I busgen.py <folder with m bx b q si busco njt> <timetable.json> <bus.json>
# Times are kept to the minute. Day kinds: 1 weekday, 2 Saturday, 4 Sunday, 8 the holiday weekdays of 28 to 31 December 2026.
import csv,json,math,sys,re,datetime,gzip,os
from collections import defaultdict,Counter
G,TT,OUT=sys.argv[1:4]; KY,KX=110950,84370
DAY={1:'20261216',2:'20261219',4:'20261220',8:'20261229'}
NJ={}
path=[(r['y'],r['x']) for r in json.load(open(TT)) if r['k']=='stop' and r['s']=='path']; HAR=(40.7393,-74.1557)
R=lambda d,f:csv.DictReader(open(f'{G}/{d}/{f}.txt',encoding='utf-8-sig'))
dist=lambda a,b:math.hypot((a[0]-b[0])*KY,(a[1]-b[1])*KX)
UP={'NW','SW','NE','SE','LIRR','JFK','NYU','CUNY','LGA','SBS','YMCA','PATH','FDR','MLK','NJ','NY','PS','IS','HS','II','III','NYPD','VA','BMCC','UN','PABT','CVS','UMDNJ','NJIT','A/C','M/L'}
def nice(s):
    s=re.sub(r'\s+',' ',s.strip()).replace('_',' '); out=[]
    for w in s.split(' '):
        p=[x if x in UP else x[:1].upper()+x[1:].lower() if not re.match(r'^\d',x) else x.lower() for x in re.split(r'([/\-(])',w)]
        out.append(''.join(p))
    s=' '.join(out); s=re.sub(r'\b(\d+) (st|nd|rd|th)\b',r'\1\2',s); return re.sub(r'\b(At|Via|Of|To)\b(?=.)',lambda m:m[0].lower() if m.start() else m[0],s.replace("'S","'s")).rstrip('# ').strip()
stops={};sid={};pats={};routes={};heads=Counter();byp=defaultdict(Counter)
seen_trip=set()
for d in ('m','bx','b','q','si','busco','njt'):
    nj=d=='njt'; rs={r['route_id']:r for r in R(d,'routes')}; on=defaultdict(int)
    if nj:   # NJ Transit's own calendar, one bit for each of its services
        for r in R(d,'calendar_dates'):
            b=1<<int(r['service_id']); on[r['service_id']]|=b
            if r['exception_type']=='1': NJ[r['date']]=NJ.get(r['date'],0)|b
    for bit,day in ({} if nj else DAY).items():
        wd=datetime.datetime.strptime(day,'%Y%m%d').strftime('%A').lower(); act=set()
        if os.path.exists(f'{G}/{d}/calendar.txt'): act={r['service_id'] for r in R(d,'calendar') if r['start_date']<=day<=r['end_date'] and r[wd]=='1'}
        for r in R(d,'calendar_dates'):
            if r['date']==day: (act.add if r['exception_type']=='1' else act.discard)(r['service_id'])
        for s in act: on[s]|=bit
        print(d,day,len(act),end='; ')
    ST={r['stop_id']:(r['stop_name'],float(r['stop_lat']),float(r['stop_lon'])) for r in R(d,'stops')}
    TR={r['trip_id']:(r['route_id'],on[r['service_id']],r['trip_headsign'],r['direction_id'] or '0') for r in R(d,'trips') if on.get(r['service_id'])}
    st=defaultdict(list)
    for r in csv.reader(open(f'{G}/{d}/stop_times.txt',encoding='utf-8-sig')):
        if r[0] in TR: h,m,s=r[2].split(':'); st[r[0]].append((int(r[4]),r[3],int(h)*60+int(m)+(int(s)>=30 and 0),(1 if r[5]=='1' else 0)|(2 if r[6]=='1' else 0)))
    if nj:   # keep a route when one of its stops is within 1 km of a PATH station in New Jersey, or 3 km of Harrison
        PJ=[p for p in path if p[1]<-74.02]; close={s for s,(n,y,x) in ST.items() if dist((y,x),HAR)<3000 or any(dist((y,x),p)<1000 for p in PJ)}
        keep={TR[t][0] for t,v in st.items() if any(x[1] in close for x in v)}; st={t:v for t,v in st.items() if TR[t][0] in keep}; print('njt routes',len(keep))
    for t,v in st.items():
        rid,bit,head,dr=TR[t]; v.sort(); v=[x for x in v if x[3]!=3]
        if len(v)<2: continue
        r=rs[rid]; b=(r['route_short_name'] or rid).strip(); key=('N' if nj else 'M')+b
        col=r.get('route_color') or '000000'; col='#0A5CA8' if nj else '#'+col
        routes.setdefault(key,[b,nice(r['route_long_name']),col,'#FFFFFF' if nj else '#'+(r.get('route_text_color') or 'FFFFFF'),1 if nj else 0])
        if nj:
            head=re.sub(r'(?i)-?\s*\bex[a-z]*( Fare)?$','',re.sub(r'^'+re.escape(b)+r'[A-Z]?\s+','',head))
            head=re.sub(r'(?i)\bexpress\b','',head)
        else: head=re.sub(r'^(SELECT BUS|LTD|LIMITED|EXPRESS)\s+','',head)
        T=[x[2] for x in v]
        for i in range(1,len(T)): T[i]=max(T[i],T[i-1])
        S=tuple(('N' if nj else 'M')+x[1] for x in v)
        for x in v:
            k=('N' if nj else 'M')+x[1]
            if k not in stops: stops[k]=(nice(ST[x[1]][0]),ST[x[1]][1],ST[x[1]][2])
        fl=''.join(str(x[3]) for x in v); fl='' if not fl.strip('0') else fl
        p=pats.setdefault((key,dr,S,fl),dict(prof={},t={})); byp[(key,dr,S,fl)][nice(head)]+=1
        pr=tuple(b-a for a,b in zip(T,T[1:])); i=p['prof'].setdefault(pr,len(p['prof'])); p['t'][(T[0],i)]=p['t'].get((T[0],i),0)|bit
    print()
# Names of NJ Transit lines come from where they go
rk={k:i for i,k in enumerate(sorted(routes,key=lambda k:(k[0]!='M',re.sub(r'\d+',lambda m:m[0].zfill(4),k))))}
ends=defaultdict(Counter)
for k,p in pats.items(): ends[k[0]][byp[k].most_common(1)[0][0]]+=len(p['t'])
for k,r in routes.items():
    if not r[1]: r[1]=' - '.join(re.sub(r' via .*','',x) for x,_ in ends[k].most_common(2))
order=sorted(stops,key=lambda s:(round(stops[s][1]*200),stops[s][2])); si={s:i for i,s in enumerate(order)}
B='0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ'
enc=lambda p:''.join(B[x] if x<62 else '('+str(x)+')' for x in p)
hs={};L=[]
for k in sorted(pats,key=lambda k:(rk[k[0]],k[1],-len(pats[k]['t']))):
    p=pats[k]; h=byp[k].most_common(1)[0][0]; s=[si[x] for x in k[2]]; t=sorted(p['t'].items()); prev=0; q=[]
    for (b,i),m in t: q+=[b-prev,i,m]; prev=b
    L.append([rk[k[0]],int(k[1]),hs.setdefault(h,len(hs)),[s[0]]+[b-a for a,b in zip(s,s[1:])],'|'.join(enc(x) for x in p['prof']),q]+([k[3]] if k[3] else []))
names={}; ni=[names.setdefault(stops[s][0],len(names)) for s in order]
o=dict(from_='2026-12-26',mta='2027-01-02',nj={k:v for k,v in sorted(NJ.items()) if '20261217'<=k<='20270601'},hol8=['2026-12-28','2026-12-31'],routes=[routes[k] for k in sorted(rk,key=rk.get)],heads=list(hs),names=list(names),n=ni,y=[round((stops[s][1]-40)*1e5) for s in order],x=[round((stops[s][2]+75)*1e5) for s in order],ids=[int(s[1:]) if s[1:].isdigit() else 0 for s in order],p=L)  # ids: the number on the bus stop, needed for live times
open(OUT,'w').write(json.dumps(o,separators=(',',':'),ensure_ascii=False)); b=open(OUT,'rb').read()
print('routes',len(routes),'stops',len(stops),'patterns',len(L),'trips',sum(len(p['t']) for p in pats.values()),'profiles',sum(len(p['prof']) for p in pats.values()),'size',len(b),len(gzip.compress(b)),'flags',sum(len(x)>6 for x in L))
print(list(stops.values())[::1500],list(hs)[::60])
print([r for r in o['routes'] if r[4]][:60])
if len(sys.argv)>4: json.dump(order,open(sys.argv[4],'w'))
