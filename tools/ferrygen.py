# Adds NYC Ferry to ../docs/timetable.json and its docks to ../docs/region.svg. Run after railgen.py and regionmap.py.
# usage: python3 -I ferrygen.py <ferry gtfs folder> <timetable.json> <region.svg>
import csv,json,math,sys,re,datetime,os
from collections import defaultdict,Counter
G,OUT,SVG=sys.argv[1:4]; KY,KX=110950,84370; ONE=datetime.timedelta(1)
own=lambda i:str(i).startswith('fy')
T=[r for r in json.load(open(OUT)) if not (own(r.get('id','')) or own(r.get('r','')))]; meta=T[0]
meta['sets']={k:v for k,v in meta['sets'].items() if k[0]!='f'}
D0=datetime.date.fromisoformat(meta['day0']); D1=datetime.date.fromisoformat(meta['to']); ND=(D1-D0).days+1
R=lambda f:list(csv.DictReader(open(f'{G}/{f}.txt',encoding='utf-8-sig'))); sec=lambda t:sum(int(a)*b for a,b in zip(t.split(':'),(3600,60,1)))
dist=lambda a,b:math.hypot((a['y']-b['y'])*KY,(a['x']-b['x'])*KX)
boats={r['route_id']:r for r in R('routes') if r['route_type']=='4'}; routes=[]
for r in boats.values():
    c=r['route_color']; L=sum(int(c[i:i+2],16)*w for i,w in((0,.299),(2,.587),(4,.114)))
    routes.append(dict(k='route',id='fyR'+r['route_id'],b='Ferry',n=r['route_long_name'],c='#'+c,t='#000000' if L>150 else '#FFFFFF',s='fry',rail=1))
wd='monday tuesday wednesday thursday friday saturday sunday'.split(); act=defaultdict(set)
F0=datetime.date(2026,12,26)   # the file starts here; the days before it copy the same weekday a week later
for r in R('calendar'):
    a,b=(datetime.datetime.strptime(r[x],'%Y%m%d').date() for x in('start_date','end_date'))
    for i in range(ND):
        d=D0+i*ONE
        if a<=d<=b and r[wd[d.weekday()]]=='1': act[r['service_id']].add(d)
for r in R('calendar_dates'):
    d=datetime.datetime.strptime(r['date'],'%Y%m%d').date(); (act[r['service_id']].add if r['exception_type']=='1' else act[r['service_id']].discard)(d)
sets={};raw={r['stop_id']:r for r in R('stops')}; NAME={'Wall St/Pier 11':'Wall St-Pier 11','Atlantic Ave/BBP Pier 6':'Atlantic Av-Pier 6','Dumbo/Fulton Ferry':'Dumbo-Fulton Ferry','Red Hook/Atlantic Basin':'Red Hook-Atlantic Basin','Sunset Park/BAT':'Sunset Park-Army Terminal','Battery Park City/Vesey St.':'Battery Park City-Vesey St','Midtown West 39th St-Pier 79':'Midtown West-Pier 79'}
trips={t['trip_id']:t for t in R('trips') if t['route_id'] in boats}; st=defaultdict(list)
for r in R('stop_times'):
    if r['trip_id'] in trips: st[r['trip_id']].append((int(r['stop_sequence']),r['stop_id'],sec(r['arrival_time']),sec(r['departure_time']),(1 if r['pickup_type']=='1' else 0)|(2 if r['drop_off_type']=='1' else 0)))
stops={};pats={}
for t,v in st.items():
    v.sort(); days=act[trips[t]['service_id']]; bits=sum(1<<i for i in range(ND) if D0+i*ONE in days)
    if not bits or len(v)<2: continue
    S=tuple('fy'+x[1] for x in v); tm=[x[3] for x in v]; tm[-1]=v[-1][2]; tm=[max(tm[:i+1]) for i in range(len(tm))]; key=('fyR'+trips[t]['route_id'],int(trips[t]['direction_id'] or 0),S,''.join(str(x[4]) for x in v))
    q=pats.setdefault(key,dict(rel={},t=defaultdict(list))); rel=tuple(x-tm[0] for x in tm); q['t'][sets.setdefault(bits,'f%d'%len(sets))].append((tm[0],q['rel'].setdefault(rel,len(q['rel'])),int(t)*2))
    for s in S: r=raw[s[2:]]; stops[s]=dict(k='stop',id=s,n=NAME.get(r['stop_name'],r['stop_name']),s='fry',y=round(float(r['stop_lat']),5),x=round(float(r['stop_lon']),5),c=s)
lines=[]
for (r,d,s,f),q in pats.items():
    m=[0]
    for a,b in zip(s,s[1:]): m.append(m[-1]+dist(stops[a],stops[b])*1.1)
    o=dict(k='line',rail=1,r=r,d=d,s=s,rel=list(q['rel']),t={},q={},m=[round(x/10) for x in m])
    if f.strip('0'): o['p']=f
    for k,v in q['t'].items(): v.sort(); o['t'][k]=[x for a in v for x in a[:2]]; o['q'][k]=[a[2] for a in v]
    lines.append(o)
meta['sets'].update({k:format(b,'x') for b,k in sets.items()})
S=[r for r in T if r['k']=='stop']; one=next(r for r in T if r['k']=='transfers'); one['l']=[x for x in one['l'] if not own(x[0]) and not own(x[1])]; tr=[[s,s,300,0] for s in stops]
AF=os.path.join(os.path.dirname(OUT),'addresses.json'); A=json.load(open(AF)); P=[]
for name,ar,*f in A['s']:
    if len(f)%3: f=f[1:]
    y=x=0
    for i in range(0,len(f),3): y+=f[i+1]; x+=f[i+2]; P.append((40.48+y/1e4,-74.27+x/1e4,ar))
for s in stops.values():
    near=sorted((math.hypot((s['y']-q[0])*KY,(s['x']-q[1])*KX),q[2]) for q in P if abs(q[0]-s['y'])<.015 and abs(q[1]-s['x'])<.02)[:9]
    A['st'][s['id']]=Counter(a for _,a in near).most_common(1)[0][0] if near and near[0][0]<900 else -1
isl=lambda s:A['areas'][A['st'][s]] if A['st'].get(s,-1)>=0 else '?'
for s in stops.values():
    for b in S:
        z=dist(s,b)
        if z<750 and isl(s['id'])==isl(b['id']): t=max(180,math.ceil(z*1.3/80+1)*60); tr+=[[s['id'],b['id'],t,1],[b['id'],s['id'],t,1]]; print(s['n'],'-',b['n'],b['s'],t//60,end='; ')
one['l']+=tr
i=max(n for n,r in enumerate(T) if r['k']=='route')+1; T[i:i]=routes; i=max(n for n,r in enumerate(T) if r['k']=='stop')+1; T[i:i]=list(stops.values()); T+=lines
open(OUT,'w').write('[\n'+',\n'.join(json.dumps(r,separators=(',',':'),ensure_ascii=False) for r in T)+'\n]\n'); json.dump(A,open(AF,'w'),separators=(',',':'),ensure_ascii=False)
print('\ndocks',{s['n']:isl(i) for i,s in stops.items()},'lines',len(lines),'sets',len(sets),'trips',sum(len(v) for p in pats.values() for v in p['t'].values()))
def pt(s):
    x,y=(s['x']+73.99)*KX/1000,-(s['y']-40.752)*KY/1000; h=math.hypot(x,y) or 1e-9; k=h**.62*26.2*4.6/h; return round(2000+x*k,1),round(2590+y*k,1)
v=open(SVG).read(); v=re.sub(r'<g id="ferry">.*?<!--ferry--></g>','',v,flags=re.S); col={r['id']:r['c'] for r in routes}; seen=set(); o=[]
for l in lines:
    for a,b in zip(l['s'],l['s'][1:]):
        k=(l['r'],*sorted((a,b)))
        if k not in seen: seen.add(k); p,q=pt(stops[a]),pt(stops[b]); o.append(f'<path d="M{p[0]} {p[1]}L{q[0]} {q[1]}" stroke="{col[l["r"]]}" fill="none" stroke-width="3" stroke-dasharray="7 5" opacity=".75"/>')
for s in stops.values(): x,y=pt(s); o.append(f'<g class="st" data-id="{s["id"]}"><title>{s["n"]} ferry dock</title><rect x="{x-5}" y="{y-5}" width="10" height="10" transform="rotate(45 {x} {y})" fill="#fff" stroke="#0A5CA8" stroke-width="3"/></g>')
j=v.index('<g class="st"'); open(SVG,'w').write(v[:j]+'<g id="ferry">'+''.join(o)+'<!--ferry--></g>'+v[j:])
