# Draws ../docs/region.svg: every railroad line around New York, true directions, distances drawn in towards the edge.
# usage: python3 -I regionmap.py <ne_10m_land.geojson> <timetable.json> <out.svg>     Land: Natural Earth, public domain.
import json,math,sys
from collections import defaultdict,Counter
LAND,TT,OUT=sys.argv[1:4]; T=json.load(open(TT)); S={r['id']:r for r in T if r['k']=='stop'}; RT={r['id']:r for r in T if r['k']=='route'}
CY,CX=40.752,-73.99; W,H=5250,4450; OX,OY=2000,2590; POW=.62; SC=26.2
def P(y,x):   # app.js has the same formula in region()
    dx=(x-CX)*84.37; dy=-(y-CY)*110.95; r=math.hypot(dx,dy) or 1e-9; k=(r**POW)*SC*4.6/r; return OX+dx*k,OY+dy*k
def clip(poly,x0,y0,x1,y1):
    for ax,v,sg in((0,x0,1),(0,x1,-1),(1,y0,1),(1,y1,-1)):
        o=[]
        for i,b in enumerate(poly):
            a=poly[i-1]; ia=(a[ax]-v)*sg>=0; ib=(b[ax]-v)*sg>=0
            if ia!=ib: f=(v-a[ax])/(b[ax]-a[ax]); o.append((a[0]+f*(b[0]-a[0]),a[1]+f*(b[1]-a[1])))
            if ib: o.append(b)
        poly=o
        if not poly: break
    return poly
land=[]
for f in json.load(open(LAND))['features']:
    g=f['geometry']
    for poly in ([g['coordinates']] if g['type']=='Polygon' else g['coordinates']):
        q=clip([tuple(c[:2]) for c in poly[0]],-77.5,38.6,-70,43.2)
        if len(q)<3: continue
        pts=[]
        for a,b in zip(q,q[1:]+q[:1]):
            n=max(1,int(math.dist(a,b)/.05)); pts+=[P(a[1]+(b[1]-a[1])*i/n,a[0]+(b[0]-a[0])*i/n) for i in range(n)]
        land.append('M'+'L'.join(f'{x:.0f} {y:.0f}' for x,y in pts)+'Z')
o=[f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}" font-family="\'Inter Tight\',Helvetica,Arial,sans-serif"><rect width="{W}" height="{H}" fill="#12407F"/><path d="{"".join(land)}" fill="#fff"/>']
for t,x,y,a in(('New Jersey',560,3420,'#c9d3de'),('Hudson Valley',1330,560,'#c9d3de'),('Connecticut',3950,700,'#c9d3de'),('Long Island',4330,3150,'#9db8dd'),('Atlantic Ocean',3600,3900,'#5b82bb')): o.append(f'<text x="{x}" y="{y}" font-size="80" font-weight="700" fill="{a}" text-anchor="middle">{t}</text>')
pos={i:P(s['y'],s['x']) for i,s in S.items()}
# Track between neighbours: parallel lines run side by side
edge=defaultdict(set); cnt=Counter()
for l in T:
    if l['k']!='line' or not (l.get('rail') or l['r'][0]=='P'): continue
    n=sum(len(v) for v in l['t'].values())
    for a,b in zip(l['s'],l['s'][1:]): e=tuple(sorted((a,b))); edge[e].add(l['r']); cnt[e]+=n
# An express hop is drawn along the local stops it passes, so keep only hops that have no stop in between
nb=defaultdict(set)
for a,b in edge: nb[a].add(b); nb[b].add(a)
D=lambda a,b:math.hypot((S[a]['y']-S[b]['y'])*110.95,(S[a]['x']-S[b]['x'])*84.37)
import heapq
def detour(a,b):
    lim=D(a,b)*1.22+.3; best={a:0}; via={}; h=[(0,a)]
    while h:
        d,u=heapq.heappop(h)
        if u==b: 
            r=[b]
            while r[-1]!=a: r.append(via[r[-1]])
            return r[::-1]
        if d>best[u]: continue
        for v in nb[u]:
            if {u,v}=={a,b}: continue
            c=d+D(u,v)+.0
            if c<=lim and c<best.get(v,9e9) and D(u,v)<D(a,b)*.999: best[v]=c; via[v]=u; heapq.heappush(h,(c,v))
way={}
for e in sorted(edge,key=lambda e:D(*e)):
    r=detour(*e)
    if r and len(r)>2: way[e]=r
base=defaultdict(set)
def spread(e,rs,dep=0):
    if e in way and dep<12:
        for a,b in zip(way[e],way[e][1:]): spread(tuple(sorted((a,b))),rs,dep+1)
    else: base[e]|=rs
for e,rs in edge.items(): spread(e,rs)
seg=[]
for (a,b),rs in base.items():
    cols=sorted({RT[r]['c'] for r in rs}); (x1,y1),(x2,y2)=pos[a],pos[b]; L=math.dist((x1,y1),(x2,y2)) or 1; nx,ny=-(y2-y1)/L,(x2-x1)/L
    if len(cols)>4: cols=cols[:4]
    for i,c in enumerate(cols):
        w=9 if len(cols)<3 else 7; f=(i-(len(cols)-1)/2)*w; o.append(f'<path d="M{x1+nx*f:.1f} {y1+ny*f:.1f}L{x2+nx*f:.1f} {y2+ny*f:.1f}" stroke="{c}" stroke-width="{w}" stroke-linecap="round" fill="none"/>')
    for k in range(int(L/7)+1): t=k/(int(L/7)+1); seg.append((x1+(x2-x1)*t,y1+(y2-y1)*t))
use=[i for i in S if S[i]['s']!='sub' and any(i in e for e in base)]
# one dot and one name for stations in the same spot
HUB={'Jamaica','Newark Penn Station','Secaucus Junction','Hoboken','Newark Broad Street','Summit','Dover','Rahway','Long Branch','Stamford','South Norwalk','Bridgeport','New Haven','Croton-Harmon','White Plains','Southeast','Poughkeepsie','Trenton','Hicksville','Babylon','Huntington','Ronkonkoma','Mineola','Valley Stream','Lynbrook','Woodside','Suffern','Princeton Junction','Penn Station','Grand Central','Atlantic Terminal','Harlem-125 St','Harrison','World Trade Center'}
grid=defaultdict(list)
for q in seg: grid[int(q[0]//40),int(q[1]//40)].append(q)
placed=[]; boxes=defaultdict(list); names={}
def hit(quad):
    xs=[p[0] for p in quad]; ys=[p[1] for p in quad]; n=0
    for gx in range(int(min(xs)//40),int(max(xs)//40)+1):
        for gy in range(int(min(ys)//40),int(max(ys)//40)+1):
            for q in grid[gx,gy]:
                if inside(q,quad): n+=1
    return n
def inside(q,Q):
    s=0
    for i in range(4):
        a,b=Q[i],Q[(i+1)%4]; c=(b[0]-a[0])*(q[1]-a[1])-(b[1]-a[1])*(q[0]-a[0])
        if c>0: s+=1
        elif c<0: s-=1
    return abs(s)==4
def sat(A,B):
    for Q in(A,B):
        for i in range(2):
            a,b=Q[i],Q[i+1]; n=(b[1]-a[1],a[0]-b[0]); pa=[p[0]*n[0]+p[1]*n[1] for p in A]; pb=[p[0]*n[0]+p[1]*n[1] for p in B]
            if max(pa)<=min(pb) or max(pb)<=min(pa): return False
    return True
order=sorted(use,key=lambda i:(S[i]['n'] not in HUB,-len(nb[i])))
dots=[]; lost=[]; txt=[]
import difflib
for i in order:
    s=S[i]; x,y=pos[i]; hub=s['n'] in HUB; tw=[j for j,_ in dots if math.dist(pos[j],(x,y))<13]
    n=s['n'].replace('New York Penn Station','Penn Station')
    if tw and any(S[j]['n'].replace('New York ','').split()[0]==n.split()[0] for j in tw): dots.append((i,0)); continue
    dots.append((i,1)); size=27 if hub else 19; wd=len(n)*size*.52+6; hh=size*1.0; best=None
    r=12 if hub else 8
    for ang in(0,-45,45,-90,90,-25,25,-65,65):
        a=math.radians(ang); c,si=math.cos(a),math.sin(a)
        for side in(1,-1):
            for gap in(r+5,r+16,r+32,r+54):
                bx=lambda u,v:(x+side*c*(gap+u)-si*v*1,y+side*si*(gap+u)+c*v)
                Q=[bx(0,-hh/2),bx(wd,-hh/2),bx(wd,hh/2),bx(0,hh/2)]
                if min(q[0] for q in Q)<10 or max(q[0] for q in Q)>W-10 or min(q[1] for q in Q)<10 or max(q[1] for q in Q)>H-10: continue
                if any(abs(p[0]-Q[0][0])<700 and abs(p[1]-Q[0][1])<700 and sat(Q,p[2]) for p in placed): continue
                pen=hit(Q)*6+abs(ang)*.12+gap*.35+(3 if side<0 else 0)
                near=sum(1 for j in use if j!=i and abs(pos[j][0]-x)<400 and abs(pos[j][1]-y)<400 and inside(pos[j],Q))*60
                if best is None or pen+near<best[0]: best=(pen+near,ang,side,gap,Q)
    if not best or best[0]>150: lost.append(s['n']); continue
    _,ang,side,gap,Q=best; placed.append((Q[0][0],Q[0][1],Q)); c,si=math.cos(math.radians(ang)),math.sin(math.radians(ang)); X,Y=x+side*c*gap,y+side*si*gap
    if gap>r+20: o.append(f'<path d="M{x:.0f} {y:.0f}L{X:.0f} {Y:.0f}" stroke="#8b98a7" stroke-width="2.5"/>')
    txt.append((i,f'<text transform="translate({X:.1f} {Y:.1f}) rotate({ang})" y="{size*.35:.1f}" font-size="{size}" font-weight="{800 if hub else 600}" fill="#121a24" text-anchor="{"start" if side>0 else "end"}" stroke="#fff" stroke-width="5" paint-order="stroke" stroke-linejoin="round">{s["n"].replace("&","&amp;").replace("New York Penn Station","Penn Station")}</text>'))
T_=dict(txt)
for i,show in dots:
    x,y=pos[i]; hub=S[i]['n'] in HUB; r=12 if hub else 7
    o.append(f'<g class="st" data-id="{i}"><circle cx="{x:.1f}" cy="{y:.1f}" r="{r}" fill="#fff" stroke="#111" stroke-width="{5 if hub else 3.5}"/>{T_.get(i,"")}</g>' if show else f'<g class="st" data-id="{i}"></g>')
o.append('<g transform="translate(150 170)"><text font-size="104" font-weight="800" fill="#12407F">Suburban rail</text><text y="58" font-size="38" fill="#54616f">LIRR, Metro-North, NJ Transit, light rail and PATH</text><text y="106" font-size="30" fill="#54616f">Directions are true. Distances shrink towards the edge.</text></g></svg>')
open(OUT,'w').write(''.join(o)); xs=[pos[i][0] for i in use]; ys=[pos[i][1] for i in use]
print('stations',len(use),'names',len(txt),'no room',len(lost),lost,'extent',[round(v) for v in(min(xs),max(xs),min(ys),max(ys))],len(''.join(o)))
