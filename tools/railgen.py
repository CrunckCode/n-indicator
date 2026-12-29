# Adds LIRR, Metro-North, NJ Transit rail and the Hudson-Bergen and Newark light rail lines to ../docs/timetable.json.
# usage: python3 -I railgen.py <gtfs folder> <timetable.json>   (folders lirr, mnr and njt inside; run build.py and distgen.py first)
import csv,json,math,sys,re,datetime,statistics
from collections import defaultdict,Counter
G,OUT=sys.argv[1:3]; KY,KX=110950,84370; ONE=datetime.timedelta(1)
T=[r for r in json.load(open(OUT)) if not (r.get('rail') or (r['k']=='stop' and r['s'] not in('sub','path')) or (r['k']=='route' and r.get('s')))]
meta=T[0]; D0=datetime.date(2026,12,17); D1=datetime.date.fromisoformat(meta['to']); ND=(D1-D0).days+1
sec=lambda t:sum(int(a)*b for a,b in zip(t.strip().split(':'),(3600,60,1)))
R=lambda d,f:list(csv.DictReader(open(f'{G}/{d}/{f}.txt',encoding='utf-8-sig')))
flat=lambda a,b:math.hypot((a[0]-b[0])*KY,(a[1]-b[1])*KX)
PRE=dict(lirr='lr',mnr='mn',njt='nj')
LR={'HBLR','NLR'}; SKIP={'ATLC','RVLN'}   # Philadelphia and Camden side lines never meet the New York network
MERGE={'42545':'26326','38174':'38187'}   # arrival and departure platforms, and the two levels at Secaucus, are one station
FIX={'Newark Penn Station':'Newark Penn Station','Msu':'Montclair State University','Princeton Jct.':'Princeton Junction','Jersey Ave.':'Jersey Avenue','Hohokus':'Ho-Ho-Kus','Convent':'Convent Station','Newark Broad St':'Newark Broad Street','New York Penn Station':'New York Penn Station','Secaucus Upper Level':'Secaucus Junction','Newark Airport Railroad Station':'Newark Airport','Middletown Nj':'Middletown NJ','Middletown Ny':'Middletown NY','Wayne/route 23 Transit Center [rr]':'Wayne-Route 23','Mlk Drive':'MLK Drive','Penn Station Departure':'Newark Penn Station','Njpac/centre Street':'NJPAC-Center Street','Liberty State Park-ride Sta':'Liberty State Park','Hoboken Terminal':'Hoboken Terminal','Port Imperial Hblr Station':'Port Imperial','Meadowlands Rail Station':'Meadowlands','Harriet Tubman Square':'Harriet Tubman Square','Edison Station':'Edison','Trenton Transit Center':'Trenton','Metropark':'Metropark','Ramsey Route 17 Station':'Ramsey Route 17','Bergenline Ave':'Bergenline Avenue','Park Avenue Newark':'Park Avenue'}
def nice(n):
    n=re.sub(r' LIGHT RAIL (STATION|STA)\b|LIGHT RAIL (?=DEPARTURE)| LIGHT RAIL$','',n).strip()
    n=' '.join('-'.join(p.capitalize() for p in w.split('-')) for w in n.split()); n=re.sub(r'\b(\d+)(St|Nd|Rd|Th)\b',lambda m:m[1]+m[2].lower(),n)
    return FIX.get(n,n)
Z={}  # LIRR and Metro-North fare zones, from the MTA fare tables of 4 January and 1 July 2026
def zones(p,txt):
    for part in txt.strip().split('\n'):
        z,l=part.split(':'); Z.update({(p,x.strip()):int(z) for x in l.split(',')})
zones('lr','''1:Atlantic Terminal,East New York,Forest Hills,Grand Central,Hunterspoint Avenue,Kew Gardens,Long Island City,Mets-Willets Point,Nostrand Avenue,Penn Station,Woodside
3:Auburndale,Bayside,Broadway,Douglaston,Flushing Main Street,Hollis,Jamaica,Laurelton,Little Neck,Locust Manor,Murray Hill,Queens Village,Rosedale,St. Albans
4:Bellerose,Belmont Park,Cedarhurst,Country Life Press,East Williston,Elmont-UBS Arena,Far Rockaway,Floral Park,Garden City,Gibson,Great Neck,Hempstead,Hempstead Gardens,Hewlett,Inwood,Lakeview,Lawrence,Lynbrook,Malverne,Manhasset,Merillon Avenue,Mineola,Nassau Boulevard,New Hyde Park,Plandome,Port Washington,Stewart Manor,Valley Stream,West Hempstead,Westwood,Woodmere
7:Albertson,Baldwin,Bellmore,Bethpage,Carle Place,Centre Avenue,East Rockaway,Farmingdale,Freeport,Glen Cove,Glen Head,Glen Street,Greenvale,Hicksville,Island Park,Locust Valley,Long Beach,Massapequa,Massapequa Park,Merrick,Oceanside,Oyster Bay,Rockville Centre,Roslyn,Sea Cliff,Seaford,Syosset,Wantagh,Westbury
9:Amityville,Babylon,Cold Spring Harbor,Copiague,Deer Park,Greenlawn,Huntington,Lindenhurst,Northport,Pinelawn,Wyandanch
10:Bay Shore,Brentwood,Central Islip,Great River,Islip,Kings Park,Medford,Oakdale,Patchogue,Port Jefferson,Ronkonkoma,Sayville,St. James,Smithtown,Stony Brook
12:Bellport,Mastic-Shirley,Speonk,Yaphank-BNL
14:Amagansett,Bridgehampton,East Hampton,Greenport,Hampton Bays,Mattituck,Montauk,Riverhead,Southampton,Southold,Westhampton''')
zones('mn','''1:Grand Central,Harlem-125 St
2:Yankees-E 153 St,Morris Heights,University Heights,Marble Hill,Spuyten Duyvil,Riverdale,Melrose,Tremont,Fordham,Botanical Garden,Williams Bridge,Woodlawn,Wakefield
3:Ludlow,Yonkers,Glenwood,Greystone,Mt Vernon West,Fleetwood,Bronxville,Tuckahoe,Crestwood
4:Hastings-on-Hudson,Dobbs Ferry,Ardsley-on-Hudson,Irvington,Scarsdale,Hartsdale,White Plains,North White Plains
5:Tarrytown,Philipse Manor,Scarborough,Ossining,Croton-Harmon,Valhalla,Mt Pleasant,Hawthorne,Pleasantville,Chappaqua
6:Cortlandt,Peekskill,Mt Kisco,Bedford Hills,Katonah,Goldens Bridge
7:Manitou,Garrison,Cold Spring,Breakneck Ridge,Purdy's,Croton Falls,Brewster,Southeast
8:Beacon,New Hamburg,Patterson,Pawling,Appalachian Trail
9:Poughkeepsie,Harlem Valley-Wingdale,Dover Plains
10:Tenmile River,Wassaic
12:Mt Vernon East,Pelham,New Rochelle
13:Larchmont,Mamaroneck,Harrison
14:Rye,Port Chester
15:Greenwich,Cos Cob,Riverside,Old Greenwich
16:Stamford,Noroton Heights,Darien,Rowayton
17:South Norwalk,East Norwalk
18:Westport,Green's Farms,Southport,Fairfield,Fairfield-Black Rock
19:Bridgeport
20:Stratford,Milford
21:West Haven,New Haven,New Haven-State St
31:Glenbrook,Springdale,Talmadge Hill,New Canaan
41:Merritt 7,Wilton,Cannondale
42:Branchville,Redding,Bethel,Danbury
51:Derby-Shelton,Ansonia,Seymour,Beacon Falls,Naugatuck,Waterbury''')
stops={};routes=[];pats={};sets={};pair=defaultdict(list);DIST={}
NM=dict(lirr='LIRR',mnr='Metro-North',njt='NJ Transit')
for d in ('lirr','mnr','njt'):
    p=PRE[d]; raw={r['stop_id']:r for r in R(d,'stops')}; rt={}
    for r in R(d,'routes'):
        sn=r.get('route_short_name') or ''
        if sn in SKIP: continue
        lt=sn in LR; c='#'+r['route_color']; L=sum(int(r['route_color'][i:i+2],16)*w for i,w in((0,.299),(2,.587),(4,.114)))
        rt[r['route_id']]=p+'R'+r['route_id']; n=r['route_long_name']+(' Line' if d=='mnr' else '')
        routes.append(dict(k='route',id=rt[r['route_id']],b='Light Rail' if lt else NM[d],n=n.replace('Light Rail','Light Rail'),c=c,t='#000000' if L>150 else '#FFFFFF',s='lrt' if lt else d))
    sysof={r['id']:r['s'] for r in routes}
    # Which days each service runs. After a timetable's last day its last normal week carries on.
    act=defaultdict(set); bys=defaultdict(set)
    for r in R(d,'calendar_dates'):
        if r['exception_type']=='1': act[r['service_id']].add(datetime.datetime.strptime(r['date'],'%Y%m%d').date())
    trips={t['trip_id']:t for t in R(d,'trips') if t['route_id'] in rt}
    last={'lirr':datetime.date(2027,2,28),'mnr':datetime.date(2027,5,16),'njt':datetime.date(2027,4,25)}[d]
    ends={'lirr':'2027-02-28','mnr':'2027-05-22','njt':'2027-05-01'}[d]; meta[d]=ends
    days={}
    for s,v in act.items():
        b=0
        for i in range(ND):
            y=D0+i*ONE
            while y>last and y>datetime.date.fromisoformat(ends): y-=7*ONE
            if y in v: b|=1<<i
        days[s]=b
    sh=defaultdict(list); used_sh={t['shape_id'] for t in trips.values()}
    for r in R(d,'shapes'):
        if r['shape_id'] in used_sh: sh[r['shape_id']].append((int(r['shape_pt_sequence']),float(r['shape_pt_lon'])*KX,float(r['shape_pt_lat'])*KY))
    st=defaultdict(list)
    for r in R(d,'stop_times'):
        if r['trip_id'] not in trips: continue
        pu,do=r['pickup_type']=='1',r['drop_off_type']=='1'
        st[r['trip_id']].append((int(r['stop_sequence']),MERGE.get(r['stop_id'],r['stop_id']),sec(r['arrival_time']),sec(r['departure_time']),(1 if pu else 0)|(2 if do else 0)))
    seen=Counter(); shapes_done=set(); merged={}
    for tid,v in st.items():
        t=trips[tid]; v.sort(); sid=t['shape_id']; full=tuple(x[1] for x in v)
        if (sid,full) not in shapes_done and len(sh.get(sid,[]))>1:
            shapes_done.add((sid,full)); P=[q[1:] for q in sorted(sh[sid])]; cum=[0]
            for a,b in zip(P,P[1:]): cum.append(cum[-1]+math.dist(a,b))
            prev=0; lst=None
            for s in full:
                X,Y=float(raw[s]['stop_lon'])*KX,float(raw[s]['stop_lat'])*KY; c=[]
                for i,(a,b) in enumerate(zip(P,P[1:])):
                    if cum[i+1]<prev: continue
                    ux,uy=b[0]-a[0],b[1]-a[1]; l=ux*ux+uy*uy; f=max(0,min(1,((X-a[0])*ux+(Y-a[1])*uy)/l)) if l else 0; at=cum[i]+f*math.sqrt(l)
                    if at>=prev: c.append((math.hypot(X-a[0]-f*ux,Y-a[1]-f*uy),at))
                m=min(c)[0] if c else 9e9; off,at=next(((x,z) for x,z in c if x<=m+25),(9e9,prev))
                if lst and off<400 and lst[1]<400: pair[p+lst[0],p+s].append(at-lst[2])
                lst=(s,off,at); prev=at
        # arriving and leaving platforms of one station are one stop
        w=[]
        for x in v:
            if w and w[-1][1]==x[1]: w[-1]=(w[-1][0],x[1],w[-1][2],x[3],w[-1][4]&x[4])
            else: w.append(x)
        v=w
        # a stop where nobody may get on or off is not a stop for riders
        v=[x for x in v if x[4]!=3]
        if len(v)<2: continue
        tm=[x[3] for x in v]; tm[-1]=v[-1][2]
        for i in range(1,len(tm)): tm[i]=max(tm[i],tm[i-1])
        b=tm[0]; key=(rt[t['route_id']],int(t['direction_id'] or 0),tuple(p+x[1] for x in v),''.join(str(x[4]) for x in v))
        num=t.get('trip_short_name') or (t['block_id'] if d=='njt' and sysof[rt[t['route_id']]]=='njt' else '');  # NJ Transit writes the train number as the block
        num=int(num) if num.isdigit() else 0; num=num*2+(t.get('peak_offpeak')=='1')
        k=(key,b,tuple(x-b for x in tm),num); merged[k]=merged.get(k,0)|days.get(t['service_id'],0)
    for (key,b,rel,num),bits in merged.items():
        if not bits: continue
        q=pats.setdefault(key,dict(rel={},t=defaultdict(list))); q['t'][sets.setdefault(bits,'d%d'%len(sets))].append((b,q['rel'].setdefault(rel,len(q['rel'])),num))
    for key in [k for k in pats if k[0].startswith(p)]:
        for s in key[2]:
            r=raw[s[2:]]; n=nice(r['stop_name']) if d=='njt' else r['stop_name'].strip()
            y=dict(k='stop',id=s,n=n,s=sysof[key[0]],y=round(float(r['stop_lat']),5),x=round(float(r['stop_lon']),5),c=s)
            if p=='mn' and n=='Harrison': y['n']='Harrison NY'   # not the Harrison in New Jersey
            if (p,n) in Z: y['z']=Z[p,n]
            elif p!='nj': print('no zone',p,n)
            stops[s]=y
print('stops',len(stops),'lines',len(pats),'day sets',len(sets))
D={k:statistics.median(v) for k,v in pair.items()}; est=set()
lines=[]
for (r,d,s,f),q in pats.items():
    m=[0]
    for a,b in zip(s,s[1:]):
        A,B=stops[a],stops[b]; z=flat((A['y'],A['x']),(B['y'],B['x'])); v=D.get((a,b)) or D.get((b,a))
        if v is None or v<z*.93 or v>z*3+2000: est.add((A['n'],B['n'],round(z),v and round(v))); v=z*1.15
        m.append(m[-1]+v)
    o=dict(k='line',rail=1,r=r,d=d,s=s,rel=list(q['rel']),t={},q={},m=[round(x/10) for x in m])
    if f.strip('0'): o['p']=f
    for k,v in q['t'].items():
        v.sort(); o['t'][k]=[x for a in v for x in a[:2]]
        if any(a[2] for a in v): o['q'][k]=[a[2] for a in v]
    lines.append(o)
print('estimated lengths',len(est),list(est)[:8])
meta['sets']={k:format(b,'x') for b,k in sets.items()}; meta['day0']=D0.isoformat()
# Walks between systems. kind 3: the same building, but through the gates. Times are for a rider who follows the signs.
S={r['id']:r for r in T if r['k']=='stop'}; S.update(stops); tr=[[s,s,180,0] for s in stops]
def find(sys_,n,near=None):
    l=[s for s in S.values() if s['s']==sys_ and s['n']==n]
    if near: l=[s for s in l if flat((s['y'],s['x']),(S[near]['y'],S[near]['x']))<1500]
    assert l,(sys_,n,near); return [s['id'] for s in l]
J=lambda n:find('njt',n)[0]
man=[]
def w(a,bs,t,k=3):
    for b in bs: man.append((a,b,t,k))
PENN,NYP,GCM,GCT='lr237',J('New York Penn Station'),'lr349','mn1'
w(PENN,[NYP],300); w(PENN,find('sub','34 St-Penn Station',PENN),240); w(NYP,find('sub','34 St-Penn Station',NYP),300)
for a in(PENN,NYP): w(a,['P33S'],600,1); w(a,['D17','R17'],540,1)
w(GCT,find('sub','Grand Central-42 St',GCT),300); w(GCM,find('sub','Grand Central-42 St',GCT),600); w(GCT,[GCM],480)
w('lr241',find('sub','Atlantic Av-Barclays Ctr','lr241'),240); w('lr102',find('sub','Sutphin Blvd-Archer Av-JFK Airport','lr102'),300); w('lr214',find('sub','61 St-Woodside','lr214'),180)
w('lr50',find('sub','Broadway Junction','lr50'),480,1)
w(J('Newark Penn Station'),['PNWK'],240); w(J('Hoboken'),['PHOB'],300)
hb=[s for s in stops.values() if s['s']=='lrt' and s['n']=='Hoboken Terminal'][0]['id']; w(hb,['PHOB'],240); w(hb,[J('Hoboken')],240)
npl=[s for s in stops.values() if s['s']=='lrt' and s['n']=='Newark Penn Station'][0]['id']; w(npl,['PNWK',J('Newark Penn Station')],240)
bsl=[s for s in stops.values() if s['s']=='lrt' and s['n']=='Broad Street'][0]['id']; w(bsl,[J('Newark Broad Street')],180,1)
done={frozenset(x[:2]) for x in man}
for a in stops.values():
    for b in S.values():
        if a['id']==b['id'] or a['s']==b['s'] or frozenset((a['id'],b['id'])) in done: continue
        z=flat((a['y'],a['x']),(b['y'],b['x']))
        if z<520 and not {a['id'],b['id']}&{PENN,NYP,GCM,GCT}: done.add(frozenset((a['id'],b['id']))); man.append((a['id'],b['id'],max(180,math.ceil(z*1.3/80+1)*60),1))
for a,b,t,k in man: tr+=[[a,b,t,k],[b,a,t,k]]
for x in tr:
    if x[0]==x[1] and x[0]==J('Secaucus Junction'): x[2]=420
    if x[0]==x[1] and stops[x[0]]['s']=='lrt': x[2]=120
    if x[0]==x[1] and x[0]=='lr102': x[2]=150
for a,b,t,k in man: print(f"{S[a]['n']} ({S[a]['s']}) - {S[b]['n']} ({S[b]['s']}) {t//60} min",end='; ')
one=next(r for r in T if r['k']=='transfers'); one['l']=[x for x in one['l'] if x[0] in S and x[1] in S and x[0][:2] not in('lr','mn','nj') and x[1][:2] not in('lr','mn','nj')]+tr
i=max(n for n,r in enumerate(T) if r['k']=='route')+1; T[i:i]=[dict(r,rail=1) for r in routes]
i=max(n for n,r in enumerate(T) if r['k']=='stop')+1; T[i:i]=list(stops.values()); T+=lines
open(OUT,'w').write('[\n'+',\n'.join(json.dumps(r,separators=(',',':'),ensure_ascii=False) for r in T)+'\n]\n')
import os,gzip; print('\n',os.path.getsize(OUT),len(gzip.compress(open(OUT,'rb').read())))
print(sorted({s['n'] for s in stops.values() if s['s'] in('njt','lrt')}))
# The area of each new station, for addresses near it. Stations far from the address book get none.
import os
AF=os.path.join(os.path.dirname(OUT),'addresses.json'); A=json.load(open(AF)); P=[]
for name,ar,*f in A['s']:
    if len(f)%3: f=f[1:]
    y=x=0
    for i in range(0,len(f),3): y+=f[i+1]; x+=f[i+2]; P.append((40.48+y/1e4,-74.27+x/1e4,ar))
for s in stops.values():
    near=sorted((flat((s['y'],s['x']),(q[0],q[1])),q[2]) for q in P if abs(q[0]-s['y'])<.015 and abs(q[1]-s['x'])<.02)[:9]
    A['st'][s['id']]=Counter(a for _,a in near).most_common(1)[0][0] if near and near[0][0]<900 else -1
json.dump(A,open(AF,'w'),separators=(',',':'),ensure_ascii=False); print('in the address book:',sum(A['st'][s]>=0 for s in stops))
