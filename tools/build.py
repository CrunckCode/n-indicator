import csv,collections,json,re
import datetime
OUT='../docs/timetable.json'
def R(d,f): return list(csv.DictReader(open(d+f,encoding='utf-8-sig')))
sec=lambda t:sum(int(a)*b for a,b in zip(t.strip().split(':'),(3600,60,1)))
SUB='../raw/sub/';PA='../raw/path/';OLD='../raw/path-old/'  # OLD: the last PATH file that still has station coordinates by place and track shapes
stations={};pats={};BAD=[]
rows={r['stop_id']:r for r in R(SUB,'stops.txt')}
for i,r in rows.items():
  if r['location_type']=='1': stations[i]=dict(n=r['stop_name'],y=float(r['stop_lat']),x=float(r['stop_lon']),s='sub')
prow={r['stop_id']:r for r in R(OLD,'stops.txt')};pnew={r['stop_id']:r for r in R(PA,'stops.txt')}
pid={}
byname={r['stop_name']:i for i,r in prow.items() if i.startswith('place_')}
nm={'Newark':'Newark Penn Station'}
for n,i in byname.items():
  r=prow[i];k='P'+i[6:];pid[n]=k
  stations[k]=dict(n=nm.get(n,n),y=float(r['stop_lat']),x=float(r['stop_lon']),s='path')
def load(d,sv,stopf,rid):
  T={t['trip_id']:t for t in R(d,'trips.txt')};st=collections.defaultdict(list)
  for r in R(d,'stop_times.txt'):
    if r.get('pickup_type')=='1' and r.get('drop_off_type')=='1': continue
    st[r['trip_id']].append((int(r['stop_sequence']),sec(r['departure_time']),stopf(r['stop_id'])))
  for k,v in st.items():
    t=T[k];s=sv(t['service_id'])
    if s is None: continue
    v.sort()
    for i in range(1,len(v)):
      if v[i][1]<v[i-1][1]: v[i]=(v[i][0],v[i][1]+86400,v[i][2])
    b=v[0][1]
    key=(rid(t['route_id']),t['direction_id'],tuple(x[2] for x in v))
    p=pats.setdefault(key,dict(rel={},trips=collections.defaultdict(list)))
    rel=tuple(x[1]-b for x in v)
    if not all(q>=p0 for p0,q in zip(rel,rel[1:])): print('bad',k,[(x[1],x[2]) for x in v]); BAD.append(k); continue
    p['trips'][s].append((b,p['rel'].setdefault(rel,len(p['rel']))))
load(SUB,lambda s:{'Weekday':'W','Saturday':'S','Sunday':'U'}[s],lambda i:i[:-1],lambda r:r)
# PATH prints a separate timetable for holiday weeks, so work out which ones run on every date
cal=R(PA,'calendar.txt');exc={(r['service_id'],r['date']):r['exception_type'] for r in R(PA,'calendar_dates.txt')}
DAYS='monday tuesday wednesday thursday friday saturday sunday'.split()
sids=sorted(r['service_id'] for r in cal if 'NoLine' not in r['service_id']);pkey={x:'p%d'%i for i,x in enumerate(sids)}
def runs(d):
  y=d.strftime('%Y%m%d');o=[]
  for r in cal:
    i=r['service_id']
    if i in pkey and exc.get((i,y),'1' if r[DAYS[d.weekday()]]=='1' and r['start_date']<=y<=r['end_date'] else '2')=='1': o.append(pkey[i])
  return o
PLAST=max(datetime.datetime.strptime(r['end_date'],'%Y%m%d').date() for r in cal if r['service_id'] in pkey)
PFIRST=datetime.date(2026,12,22);ONE=datetime.timedelta(1)
pdays={};d=PFIRST
while d<=PLAST: pdays[d.isoformat()]=runs(d);d+=ONE
norm={};d=datetime.date(2027,3,15)
for q in range(7): norm[(d+q*ONE).isoweekday()%7]=runs(d+q*ONE)
ends={};
d=PLAST
while d>PFIRST:
  if pdays[d.isoformat()]==norm[d.isoweekday()%7] : del pdays[d.isoformat()]
  d-=ONE
print('path normal week',norm,'special days',pdays,'last printed',PLAST)
def ps(s): return pkey.get(s)
load(PA,ps,lambda i:pid[pnew[i]['stop_name']],lambda r:'P'+r)
routes=[]
for r in R(SUB,'routes.txt'):
  routes.append(dict(k='route',id=r['route_id'],b=r['route_short_name'],n=r['route_long_name'],c='#'+(r['route_color'] or '7C858C'),t='#'+(r['route_text_color'] or 'FFFFFF')))
for i,n,c,t in [('RED','Newark – World Trade Center','#D93A30','#FFFFFF'),('YEL','Journal Square – 33rd Street','#FF9900','#000000'),('ATW','Journal Square – 33rd Street via Hoboken','#FF9900','#000000'),('BLU','Hoboken – 33rd Street','#4D92FB','#000000'),('GRE','Hoboken – World Trade Center','#65C100','#000000')]:
  routes.append(dict(k='route',id='P'+i,b='PATH',n=n,c=c,t=t))
# transfers
tr=[]
for r in R(SUB,'transfers.txt'):
  tr.append([r['from_stop_id'],r['to_stop_id'],int(r['min_transfer_time'] or 180),0])
tr+=[[k,k,60,0] for k in pid.values()]
walk=[('PWTC','E01',300),('PWTC','A36',420),('PWTC','138',240),('PWTC','228',420),('PWTC','R25',360),('PWTC','229',480),('PWTC','418',480),('PWTC','A38',480),('PWTC','M22',480),
('P33S','D17',240),('P33S','R17',240),('P33S','A28',600),('P33S','128',540),('P33S','127',720),('P23S','D18',180),('P14S','D19',180),('P14S','L02',180),('P14S','132',360),('P09S','A32',360),('P09S','D20',360),('PCHR','133',300)]
for a,b,t in walk:
  assert a in stations and b in stations,(a,b); print(stations[a]['n'],'->',stations[b]['n'],[rt for rt in {k[0] for k in pats if b in k[2]}])
  tr+= [[a,b,t,1],[b,a,t,1]]
for a in ('142','R27'): tr+=[[a,'S31',2400,2],['S31',a,2400,2]]
# complexes
par={i:i for i in stations}
def f(i):
  while par[i]!=i:i=par[i]
  return i
for a,b,t,w in tr:
  if not w and a in par and b in par: par[f(a)]=f(b)
serv=collections.defaultdict(set)
for k in pats:
  for s in k[2]: serv[s].add(k[0])
used={s for s in stations if serv[s]}
print('unused',[stations[s]['n'] for s in stations if s not in used])
# shapes for map
def dp(p,e):
  if len(p)<3:return p
  (x1,y1),(x2,y2)=p[0],p[-1];d=((x2-x1)**2+(y2-y1)**2)**.5 or 1e-12
  m,i=max((abs((x2-x1)*(y1-y)-(x1-x)*(y2-y1))/d,i) for i,(x,y) in enumerate(p))
  return dp(p[:i+1],e)[:-1]+dp(p[i:],e) if m>e else [p[0],p[-1]]
import sys;sys.setrecursionlimit(9999)
shp=[]
for d,rid in ((SUB,lambda r:r),(OLD,lambda r:'P'+r)):
  sh=collections.defaultdict(list)
  for r in R(d,'shapes.txt'): sh[r['shape_id']].append((int(r['shape_pt_sequence']),float(r['shape_pt_lon']),float(r['shape_pt_lat'])))
  cnt=collections.Counter((rid(t['route_id']),t['shape_id']) for t in R(d,'trips.txt') if t.get('direction_id')=='1' or d==OLD)
  seen=collections.defaultdict(set)
  for (r,s),n in cnt.most_common():
    if s not in sh: continue
    p=[(x,y) for _,x,y in sorted(sh[s])]
    cells={(round(x,3),round(y,3)) for x,y in p}
    if len(cells-seen[r])<8: continue
    seen[r]|=cells
    shp.append(dict(k='shape',r=r,p=[[round(x,4),round(y,4)] for x,y in dp(p,.00025)]))
out=[dict(k='meta',subway='2026-11-01 to 2027-05-15',path='2026-12-22 to '+PLAST.isoformat(),pathLast=PLAST.isoformat(),pathDay=pdays,pathWeek=norm,from_='2026-12-22',to='2027-05-15',
 hol={'2026-11-26':'U','2026-12-25':'U','2027-01-01':'U','2027-01-18':'S','2027-02-15':'S'})]+routes
for i in stations:
  if i in used:
    s=stations[i];out.append(dict(k='stop',id=i,n=s['n'],s=s['s'],y=round(s['y'],5),x=round(s['x'],5),c=f(i)))
out.append(dict(k='transfers',l=[t for t in tr if t[0] in used and t[1] in used]))
out+=shp
for (r,d,st),p in pats.items():
  out.append(dict(k='line',r=r,d=int(d),s=st,rel=list(p['rel']),t={s:[x for y in sorted(v) for x in y] for s,v in p['trips'].items()}))
open(OUT,'w').write('[\n'+',\n'.join(json.dumps(o,separators=(',',':'),ensure_ascii=False) for o in out)+'\n]\n')
import os;print(os.path.getsize(OUT),len(pats),len(shp),sum(len(s['p']) for s in shp))
