import json,math,collections,statistics,html
D=json.load(open('../docs/timetable.json'))
S={o['id']:o for o in D if o['k']=='stop'}
P=[o for o in D if o['k']=='line']
def hav(a,b):
  R=3958.8;p=math.radians;h=math.sin(p(b['y']-a['y'])/2)**2+math.cos(p(a['y']))*math.cos(p(b['y']))*math.sin(p(b['x']-a['x'])/2)**2
  return 2*R*math.asin(h**.5)
BL,RD,GN,OR,YL,PU,GR,BR,LG,LS='#0062CF','#D82233','#009952','#EB6800','#F6BC26','#9A38A1','#7C858C','#8E5C33','#799534','#7C858C'
PR,PB,PG,PY='#D93A30','#4D92FB','#65C100','#FF9900'
# route, colour, side of labels (r l u d), width, path. "*" fills in the stops between two named ones.
L=[
('A',BL,'l',14,"Inwood-207 St@900,375 * 168 St@900,600 * "+"59 St-Columbus Circle@900,1250","AC"),
('A',BL,'l',14,"59 St-Columbus Circle@900,1250 50 St@900,1310 42 St-Port Authority Bus Terminal@900,1370 34 St-Penn Station@900,1430 23 St@900,1640 14 St@900,1730 W 4 St-Wash Sq@900,1820 Spring St@900,1872 Canal St@900,1922 Chambers St@900,1980 900,2000 980,2080 Fulton St@1300,2080 High St@1300,2270 1450,2420 Jay St-MetroTech@1560,2420","A8"),
('A',BL,'u',14,"Jay St-MetroTech@1560,2420 Hoyt-Schermerhorn Sts@1800,2420 Lafayette Av@2110,2420 Clinton-Washington Avs@2175,2420 Franklin Av@2270,2420 Nostrand Av@2340,2420 * Utica Av@2480,2420 2500,2420 * Broadway Junction@2726,2200 2856,2330 Liberty Av@2875,2330 * Rockaway Blvd@3270,2330 * Ozone Park-Lefferts Blvd@3440,2330","A"),
('A',BL,'r',14,"Rockaway Blvd@3270,2330 Aqueduct Racetrack@3270,2380 Aqueduct-N Conduit Av@3270,2428 Howard Beach-JFK Airport@3270,2480 Broad Channel@3270,2560 3270,2600 Beach 67 St@3310,2640 * Far Rockaway-Mott Av@3500,2830","A"),
('H',LS,'l',9,"Broad Channel@3270,2560 3270,2600 Beach 90 St@3230,2640 * Rockaway Park-Beach 116 St@3110,2760","H"),
('E',BL,'u',10,"50 St@900,1310 940,1270 7 Av@1270,1270 5 Av/53 St@1690,1270 Lexington Av/53 St@1900,1270 Court Sq-23 St@2240,1270 Queens Plaza@2330,1270","E"),
('E',BL,'l',10,"Kew Gardens-Union Tpke@3084,1586 Jamaica-Van Wyck@3084,1660 Sutphin Blvd-Archer Av-JFK Airport@3084,1730 Jamaica Center-York College@3150,1796","E"),
('E',BL,'',8,"2330,1270 2760,1270 2770,1270 3084,1584",""),
('R',YL,'',8,"2330,1286 2754,1286 3010,1542",""),
('R',YL,'x',10,"Lexington Av/59 St@1900,1150 2210,1150 Queens Plaza@2330,1270",""),
('D',OR,'l',10,"914,1250 145 St@914,750 948,750 1198,500 155 St@1330,500 1480,500 161 St-Yankee Stadium@1500,480 * Norwood-205 St@1500,120","D"),
('D',OR,'u',10,"59 St-Columbus Circle@914,1250 934,1257 7 Av@1270,1257 1470,1257 47-50 Sts-Rockefeller Ctr@1520,1307","D"),
('F',OR,'x',10,"47-50 Sts-Rockefeller Ctr@1520,1307 1560,1282 5 Av/53 St@1690,1282 Lexington Av/53 St@1900,1282 Court Sq-23 St@2240,1280 Queens Plaza@2330,1278",""),
('F',OR,'r',14,"57 St@1520,1210 47-50 Sts-Rockefeller Ctr@1520,1310 42 St-Bryant Pk@1520,1370 34 St-Herald Sq@1520,1430 23 St@1520,1640 14 St@1520,1730 W 4 St-Wash Sq@1520,1820 1560,1860 Broadway-Lafayette St@1790,1860 2 Av@1980,1860 2020,1860 Delancey St-Essex St@2120,1960 East Broadway@2120,2040 York St@2120,2230 2120,2250 1990,2380 Jay St-MetroTech@1720,2380 Bergen St@1720,2630 Carroll St@1720,2685 Smith-9 Sts@1720,2740 1770,2790 4 Av-9 St@1840,2790 7 Av@1950,2790 15 St-Prospect Park@2050,2790 2065,2790 2140,2865 Fort Hamilton Pkwy@2140,2905 * Neptune Av@2140,3380 W 8 St-NY Aquarium@2140,3500 Coney Island-Stillwell Av@1980,3500","F"),
('F',OR,'d',12,"57 St@1520,1210 1520,1180 1620,1080 Lexington Av/63 St@1790,1080 Roosevelt Island@2110,1080 21 St-Queensbridge@2240,1080 2270,1080 2460,1270 2500,1278","F"),
('E',YL,'x',8,"Queens Plaza@2330,1286 36 St@2400,1286","R"),
('F',OR,'r',10,"36 St@2400,1278 * 65 St@2650,1278 Jackson Hts-Roosevelt Av@2760,1278 2768,1278 * Kew Gardens-Union Tpke@3070,1580 * Jamaica-179 St@3280,1790","FM"),
('D',OR,'r',12,"1970,1860 2030,1920 Grand St@2030,2020 DeKalb Av@2030,2480 Atlantic Av-Barclays Ctr@2030,2560 2030,2600 Union St@1940,2690 1700,2930 36 St@1700,2950 9 Av@1790,2950 1810,2950 Fort Hamilton Pkwy@1860,3000 50 St@1860,3038 55 St@1860,3074 62 St@1860,3112 * Bay 50 St@1860,3400 1960,3500 Coney Island-Stillwell Av@1980,3500","D"),
('Q',YL,'r',12,"96 St@2010,900 86 St@2010,955 72 St@2010,1010 2010,1030 1974,1066 Lexington Av/63 St@1790,1066 1600,1066 1440,1190 57 St-7 Av@1440,1210","Q"),
('N',YL,'r',12,"Astoria-Ditmars Blvd@2330,790 * 39 Av-Dutch Kills@2330,1040 Queensboro Plaza@2330,1150 Lexington Av/59 St@1900,1150 5 Av/59 St@1640,1150 1500,1150 57 St-7 Av@1440,1210","N"),
('R',YL,'l',14,"57 St-7 Av@1440,1210 49 St@1440,1310 Times Sq-42 St@1440,1370 34 St-Herald Sq@1440,1430 1440,1445 28 St@1640,1590 23 St@1640,1640 14 St-Union Sq@1640,1730 8 St-NYU@1640,1780 Prince St@1640,1890 Canal St@1640,1960 City Hall@1640,2020 Cortlandt St@1640,2075 Rector St@1640,2125 Whitehall St-South Ferry@1640,2175 Court St@1640,2330 Jay St-MetroTech@1640,2400 1720,2480 DeKalb Av@2016,2480 Atlantic Av-Barclays Ctr@2016,2560 2016,2596 Union St@1926,2686 4 Av-9 St@1826,2786 Prospect Av@1770,2842 25 St@1720,2892 1686,2930 36 St@1686,2950 * 59 St@1686,3112 * Bay Ridge-95 St@1686,3312","R"),
('Q',YL,'x',10,"Canal St@1640,1960 1640,1980 1650,1990 2010,1990 2044,2024 DeKalb Av@2044,2480 Atlantic Av-Barclays Ctr@2044,2560",""),
('N',YL,'u',12,"59 St@1686,3112 8 Av@1745,3112 Fort Hamilton Pkwy@1802,3112 New Utrecht Av@1860,3112 18 Av@1920,3112 1950,3112 2000,3162 20 Av@2000,3200 * 86 St@2000,3390 2000,3480 Coney Island-Stillwell Av@1980,3500","N"),
('Q',YL,'r',14,"Atlantic Av-Barclays Ctr@2044,2560 2044,2580 7 Av@2140,2676 Prospect Park@2230,2766 2300,2836 Parkside Av@2300,2860 * Brighton Beach@2300,3400 2300,3440 Ocean Pkwy@2240,3500 W 8 St-NY Aquarium@2140,3500 Coney Island-Stillwell Av@1980,3500","Q"),
('1',RD,'r',14,"Van Cortlandt Park-242 St@1120,150 * 168 St-Washington Hts@1120,600 * 59 St-Columbus Circle@1120,1250 50 St@1120,1310 Times Sq-42 St@1120,1370 34 St-Penn Station@1120,1430 28 St@1120,1590 23 St@1120,1640 18 St@1120,1685 14 St@1120,1730 Christopher St-Stonewall@1120,1785 Houston St@1120,1885 Canal St@1120,1917 Franklin St@1120,1949 Chambers St@1120,1980 WTC Cortlandt@1120,2035 Rector St@1120,2125 South Ferry@1120,2175","1"),
('2',RD,'r',14,"96 St@1120,1000 1180,940 1370,940 1400,910 110 St-Malcolm X Plaza@1400,880 116 St@1400,825 125 St@1400,770 135 St@1400,715 1555,560 149 St-Hostos@1720,560 3 Av-149 St@1850,560 1910,560 Jackson Av@1955,515 2000,470 Prospect Av@2000,450 * E 180 St@2000,215 * Wakefield-241 St@2000,-150","2"),
('3',RD,'r',14,"135 St@1400,715 145 St@1400,655 Harlem-148 St@1400,605","3"),
('2',RD,'d',14,"Chambers St@1120,1980 Park Place@1250,1980 1380,1980 Fulton St@1480,2080 Wall St@1480,2135 Clark St@1480,2270 Borough Hall@1480,2330 1480,2440 Hoyt St@1600,2560 Nevins St@1886,2560 Atlantic Av-Barclays Ctr@2030,2560 Bergen St@2110,2560 Grand Army Plaza@2170,2560 Eastern Pkwy-Brooklyn Museum@2235,2560 Franklin Av-Medgar Evers College@2330,2560","2"),
('3',RD,'d',14,"Franklin Av-Medgar Evers College@2330,2560 Nostrand Av@2395,2560 * Crown Hts-Utica Av@2510,2560 2525,2560 Sutter Av-Rutland Rd@2565,2600 2605,2640 Saratoga Av@2620,2640 Rockaway Av@2680,2640 Junius St@2740,2640 * New Lots Av@2930,2640","3"),
('2',RD,'r',14,"Franklin Av-Medgar Evers College@2330,2560 2360,2560 2460,2660 President St-Medgar Evers College@2460,2700 * Flatbush Av-Brooklyn College@2460,3000","2"),
('4',GN,'r',14,"Woodlawn@1640,60 * 161 St-Yankee Stadium@1640,480 149 St-Hostos@1720,560 138 St-Grand Concourse@1795,635 125 St@1900,740","4L"),
('6',GN,'r',14,"125 St@1900,740 116 St@1900,790 110 St@1900,832 103 St@1900,874 96 St@1900,916 86 St@1900,958 77 St@1900,1000 68 St-Hunter College@1900,1042 59 St@1900,1150 51 St@1900,1270 Grand Central-42 St@1900,1370 33 St@1900,1440 28 St@1900,1590 23 St-Baruch College@1900,1640 14 St-Union Sq@1900,1730 Astor Pl@1900,1810 Bleecker St@1900,1860 Spring St@1900,1908 Canal St@1900,1960 Brooklyn Bridge-City Hall@1900,2020","6L"),
('4',GN,'r',14,"Brooklyn Bridge-City Hall@1900,2020 Fulton St@1900,2080 Wall St@1900,2130 Bowling Green@1900,2175 Borough Hall@1900,2330 Nevins St@1900,2560","4L"),
('5',GN,'r',10,"1720,572 1850,572 1914,572 2012,474 E 180 St@2012,215 2062,165 Morris Park@2140,165 2180,165 2220,125 Pelham Pkwy@2220,115 * Eastchester-Dyre Av@2220,-45","5"),
('6',GN,'d',14,"125 St@1900,740 3 Av-138 St@1980,660 Brook Av@2060,660 * Hunts Point Av@2360,660 Whitlock Av@2420,600 * Pelham Bay Park@2840,180","6"),
('7',PU,'u',12,"34 St-Hudson Yards@790,1480 790,1450 840,1400 Times Sq-42 St@1280,1400 5 Av@1520,1400 Grand Central-42 St@1900,1400 Vernon Blvd-Jackson Av@2150,1400 Hunters Point Av@2215,1400 2250,1400 Court Sq@2290,1360 2330,1320 Queensboro Plaza@2330,1165 33 St-Rawson St@2400,1165 * 74 St-Broadway@2760,1165 * Flushing-Main St@3240,1165","7"),
('E',BL,'x',14,"Canal St@900,1922 World Trade Center@900,1980","E"),
('D',OR,'x',12,"Broadway-Lafayette St@1790,1860 1970,1860 2030,1920 Grand St@2030,2020","B"),
('J',BR,'x',12,"Cypress Hills@3040,2200 3070,2170 75 St-Elderts Ln@3070,2140","J"),
('F',OR,'x',12,"21 St-Queensbridge@2240,1080 2270,1080 2460,1270 2500,1278 Jackson Hts-Roosevelt Av@2760,1278","F"),
('F',OR,'x',12,"21 St-Queensbridge@2240,1080 2270,1080 2400,1210 36 St@2400,1278","F"),
('GS',LS,'x',7,"Times Sq-42 St@1440,1350 Grand Central-42 St@1900,1350",""),
('L',GR,'d',12,"8 Av@900,1770 6 Av@1400,1770 14 St-Union Sq@1900,1770 3 Av@1975,1770 1 Av@2045,1770 Bedford Av@2215,1770 Lorimer St@2290,1770 Graham Av@2355,1770 * DeKalb Av@2640,1770","L"),
('L',GR,'r',12,"DeKalb Av@2640,1770 2740,1870 Myrtle-Wyckoff Avs@2740,1890 * Broadway Junction@2740,2200 Atlantic Av@2740,2330 Sutter Av@2740,2450 Livonia Av@2740,2640 * Canarsie-Rockaway Pkwy@2740,2830","L"),
('G',LG,'r',12,"Court Sq@2290,1385 21 St@2290,1435 Greenpoint Av@2290,1490 Nassau Av@2290,1550 Metropolitan Av@2290,1755 Broadway@2290,1890 Flushing Av@2290,2010 * Fulton St@2290,2315 2290,2350 2206,2434 Hoyt-Schermerhorn Sts@1800,2434 1784,2434 1734,2484 Bergen St@1734,2630","G"),
('G',LG,'',8,"1734,2630 1734,2734 1776,2776 2071,2776 2154,2859 2154,2940",""),
('J',BR,'d',12,"Broad St@1800,2140 Fulton St@1800,2080 Chambers St@1800,2020 Canal St@1800,1980 1820,1960 Bowery@1965,1960 Delancey St-Essex St@2120,1960 Marcy Av@2350,1960 * Myrtle Av@2530,1960 * Broadway Junction@2740,2170 2770,2200 Alabama Av@2800,2200 * Cypress Hills@3040,2200 3070,2170","J"),
('J',BR,'l',12,"3070,2170 75 St-Elderts Ln@3070,2140 * 121 St@3070,1880 Sutphin Blvd-Archer Av-JFK Airport@3070,1736 Jamaica Center-York College@3140,1806","J"),
('M',OR,'d',10,"2120,1948 2350,1948 Myrtle Av@2530,1948 2598,1880 Central Av@2610,1880 Knickerbocker Av@2670,1880 Myrtle-Wyckoff Avs@2740,1880 Seneca Av@2830,1880 * Middle Village-Metropolitan Av@3000,1880","M"),
('FS',LS,'l',8,"Franklin Av@2270,2420 Park Pl@2270,2490 Botanic Garden@2270,2600 2270,2726 Prospect Park@2230,2766","FS"),
('SI',LS,'l',12,"St George@1000,2400 * Tottenville@1000,3300","SI"),
('PRED',PR,'d',16,"Newark Penn Station@80,2030 Harrison@210,2030 Journal Square@340,2030 Grove Street@450,2030 Exchange Place@610,2030 World Trade Center@780,2030","PR"),
('PYEL',PY,'x',12,"Journal Square@340,2016 Grove Street@450,2016 460,2016 546,1930 Newport@554,1920 614,1860 Christopher Street@1270,1860",""),
('PYEL',PY,'d',14,"Newport@540,1920 614,1860 Christopher Street@1270,1860 1340,1860 9th Street@1400,1800 14th Street@1400,1730 23rd Street@1400,1640 33rd Street@1400,1490","PY"),
('PBLU',PB,'x',10,"Hoboken@540,1770 540,1790 624,1874 Christopher Street@1280,1874 1346,1872 9th Street@1412,1806 14th Street@1412,1730 23rd Street@1412,1640 33rd Street@1412,1490",""),
('PGRE',PG,'l',12,"Hoboken@528,1770 Newport@528,1920 528,1956 588,2016 Exchange Place@610,2016 World Trade Center@780,2016","PG"),
]
used_leg={'AC':'C'}
def pattern(r,names):
  best=None
  for p in P:
    if p['r']!=r: continue
    for st in (p['s'],p['s'][::-1]):
      nm=[S[x]['n'] for x in st];i=0;ok=True
      for n in names:
        if n not in nm[i:]: ok=False;break
        i=nm.index(n,i)+1
      if ok and (best is None or len(st)>len(best)): best=st
  if not best: raise SystemExit(('no pattern',r,names))
  return best
import re
alt={'A':['C','A'],'D':['D','B'],'4':['4','6'],'R':['R'],'5':['5'],'N':['W','N'],'F':['F','M','R'],'2':['2'],'3':['3']}
# run times between stops (weekday, median)
hop=collections.defaultdict(list)
for p in P:
  t=p['t'].get('W') or p['t'].get('pW') or []
  w=collections.Counter(t[1::2])
  for ri,rel in enumerate(p['rel']):
    if not w[ri]: continue
    for i in range(len(rel)-1): hop[frozenset((p['s'][i],p['s'][i+1]))]+=[rel[i+1]-rel[i]]*w[ri]
def trav(zero):   # fastest usual direct run from a zero point (weekday)
  o=collections.defaultdict(list)
  for p in P:
    t=p['t'].get('W') or p['t'].get('pW') or []
    w=collections.Counter(t[1::2]);
    for z in zero:
      if z in p['s']:
        zi=p['s'].index(z)
        for ri,rel in enumerate(p['rel']):
          if w[ri]:
            for i,s in enumerate(p['s']): o[s,p['r']]+=[abs(rel[i]-rel[zi])]*w[ri]
  b={}
  for (s,r),v in o.items():
    if len(v)>=20: b[s]=min(b.get(s,1e9),statistics.median(v))
  return b
pos=collections.defaultdict(list);marks=[];svg=[];hops=[]
def dist(a,b): return math.hypot(a[0]-b[0],a[1]-b[1])
EDG=[]
def cut(poly,ln,a,b):
  o=[];t=0
  def pt(d):
    r=d
    for (p,q),l in zip(zip(poly,poly[1:]),ln):
      if r<=l+1e-6: return (p[0]+(q[0]-p[0])*r/l,p[1]+(q[1]-p[1])*r/l)
      r-=l
    return poly[-1]
  o=[pt(a)]
  for p,l in zip(poly[1:],ln):
    t+=l
    if a+.5<t<b-.5: o.append(p)
  return [round(v) for p in o+[pt(b)] for v in p]
def fill(route,names):
  for r in alt.get(route,[route])+[route]:
    try: return pattern(r,names)
    except SystemExit: pass
  raise SystemExit((route,names))
drawn=[]
for route,col,side,w,path,tag in L:
  toks=[m.group(1) for m in re.finditer(r'\s*(\*|-?\d+,-?\d+(?=\s|$)|[^@*]+?@-?\d+,-?\d+)',path)]
  it=[]
  for t in toks:
    t=t.strip()
    if '@' in t:
      n,c=t.rsplit('@',1);it.append((n.strip(),tuple(map(float,c.split(',')))))
    elif t=='*': it.append(('*',None))
    else: it.append((None,tuple(map(float,t.split(',')))))
  names=[n for n,_ in it if n and n!='*']
  pts=[c for _,c in it if c]
  drawn.append((col,w,pts))
  if not names: continue
  # stop ids per anchor, segment by segment
  st=[]  # (id,x,y)
  idx=[i for i,(n,c) in enumerate(it) if n and n!='*']
  def add(i,xy,d): 
    if not st or st[-1][0]!=i: st.append((i,xy,d))
  for a,b in zip(idx,idx[1:]):
    na,nb=it[a][0],it[b][0];mid=it[a+1:b];star=any(n=='*' for n,_ in mid)
    if star or route in('A','R','4','N','D','F'):
      seq=fill(route,[na,nb])
    else: seq=pattern(route,[na,nb])
    nm=[S[x]['n'] for x in seq]
    # closest pair of the two names
    c=min(((j-i,i,j) for i,x in enumerate(nm) if x==na for j,y in enumerate(nm) if y==nb and j>i))
    seg=seq[c[1]:c[2]+1]
    poly=[it[a][1]]+[c for n,c in mid if c]+[it[b][1]]
    ln=[dist(p,q) for p,q in zip(poly,poly[1:])];T=sum(ln)
    # a waypoint before/after "*" bounds where the stops may sit
    k=len(seg)-1
    if not star and k>1:
      skipped=[S[x]['n'] for x in seg[1:-1]]
      print('skip',route,na,nb,skipped)
      seg=[seg[0],seg[-1]];k=1
    for q in range(k+1):
      d=T*q/k;r=d
      for (p1,p2),l in zip(zip(poly,poly[1:]),ln):
        if r<=l+1e-6: break
        r-=l
      f=r/l if l else 0
      xy=(p1[0]+(p2[0]-p1[0])*f,p1[1]+(p2[1]-p1[1])*f)
      if q: EDG.append([seg[q-1],seg[q],col,[c for c in cut(poly,ln,T*(q-1)/k,d)]])
      add(seg[q],xy,math.degrees(math.atan2(p2[1]-p1[1],p2[0]-p1[0])))
  for (i,xy,d) in st:
    if side=='x': continue
    pos[i].append((xy,col,w,side,route,d))
  hops.append((st,poly))
  for (a,xa,_),(b,xb,_) in zip(st,st[1:]):
    h=hop.get(frozenset((a,b)))
    if h and dist(xa,xb)<260: marks.append((xa,xb,statistics.median(h),hav(S[a],S[b])))
miss=[ (i,S[i]['n']) for i in S if i not in pos]
for a,b in (('D13','A12'),('222','415'),('F15','M18'),('Q01','R23'),('D24','R31')):
  pa=next(e[3][:2] if e[0]==a else e[3][-2:] for e in EDG if a in e[:2]);pb=next(e[3][:2] if e[0]==b else e[3][-2:] for e in EDG if b in e[:2])
  assert dist(pa,pb)<40,(a,b,pa,pb,S[a]['n'],S[b]['n']);EDG.append([a,b,'',pa+pb])
json.dump([[a,b,c,p] for a,b,c,p in EDG],open('../docs/tracks.json','w'),separators=(',',':'))
print('missing',len(miss),miss)
WATER='#12407F';LAND='#FFFFFF'
def sm(p,closed=True):  # smooth closed blob
  d=f'M{(p[0][0]+p[-1][0])/2:.0f} {(p[0][1]+p[-1][1])/2:.0f}'
  for i in range(len(p)):
    q=p[(i+1)%len(p)];d+=f'Q{p[i][0]} {p[i][1]} {(p[i][0]+q[0])/2:.0f} {(p[i][1]+q[1])/2:.0f}'
  return d+'Z'
lands={
'nj':[(-200,-400),(700,-400),(720,300),(700,900),(690,1500),(690,1790),(660,1850),(690,1960),(660,2090),(560,2150),(480,2260),(420,2200),(330,2300),(300,2480),(120,2560),(-200,2600)],
'man':[(720+100,420),(850,300),(960,315),(1180,335),(1300,420),(1440,450),(1470,560),(1570,585),(1700,640),(1800,700),(1930,705),(2080,760),(2095,1000),(2070,1300),(2085,1700),(2110,1840),(2235,1900),(2250,2060),(2060,2110),(2000,2215),(1700,2222),(1400,2215),(1060,2225),(990,2180),(850,2120),(700,2110),(690,1995),(810,1950),(800,1700),(740,1500),(810,1300)],
'bx':[(850,-400),(3000,-400),(2990,0),(3010,240),(2900,360),(2720,500),(2660,640),(2480,720),(2300,745),(2100,735),(1960,695),(1860,672),(1740,610),(1590,560),(1490,545),(1500,440),(1330,400),(1210,312),(960,290),(870,250)],
'li':[(2215,760),(2320,720),(2460,730),(2620,900),(2900,960),(3200,950),(3800,900),(3800,2560),(3600,2620),(3400,2560),(3300,2530),(3190,2530),(3090,2490),(3010,2560),(3010,2760),(2900,2860),(2880,3060),(2780,3200),(2620,3200),(2560,3330),(2480,3480),(2300,3560),(1950,3570),(1880,3500),(1800,3440),(1640,3410),(1560,3300),(1590,3000),(1560,2800),(1640,2640),(1400,2520),(1220,2400),(1220,2250),(1420,2236),(1800,2238),(2040,2236),(2100,2180),(2240,2140),(2272,2000),(2262,1880),(2140,1800),(2150,1640),(2200,1500),(2110,1420),(2170,1200)],
'rock':[(3010,2740),(3110,2710),(3210,2620),(3255,2530),(3300,2530),(3340,2600),(3530,2770),(3800,2790),(3800,2910),(3420,2900),(3290,2760),(3190,2800),(3020,2820)],
'si':[(900,2370),(1040,2340),(1080,2420),(1110,2700),(1120,3000),(1080,3260),(1000,3390),(820,3380),(640,3240),(600,3000),(640,2760),(720,2520)],
'ri':[(2093,960),(2128,950),(2134,1100),(2126,1230),(2098,1220)],
}
VB=(-60,-330,3680,4190)
o=[f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{VB[0]} {VB[1]} {VB[2]} {VB[3]}" font-family="Inter Tight,Helvetica Neue,Arial,sans-serif" role="img" aria-label="New York rail network map">']
o.append(f'<rect x="{VB[0]}" y="{VB[1]}" width="{VB[2]}" height="{VB[3]}" fill="{WATER}"/>')
for k,p in lands.items(): o.append(f'<path d="{sm(p)}" fill="{LAND}"/>')
o.append('<rect x="932" y="905" width="168" height="332" rx="14" fill="#CDE8C6"/>')
for t,x,y,r,s in [('Hudson River',752,1625,-90,34),('East River',2132,1610,-90,22),('Upper Bay',600,2420,0,30),('Atlantic Ocean',2900,3420,0,44)]:
  o.append(f'<text x="{x}" y="{y}" transform="rotate({r} {x} {y})" fill="#fff" opacity=".85" font-size="{s}" font-style="italic" text-anchor="middle">{t}</text>')
for t,x,y,s in [('New Jersey',330,1500,54),('Manhattan',1290,1130,0),('The Bronx',2480,60,54),('Queens',2960,1010,54),('Brooklyn',2740,3080,50),('Staten Island',745,2660,32)]:
  if s:o.append(f'<text x="{x}" y="{y}" fill="#B9C3CE" font-size="{s}" font-weight="700" text-anchor="middle">{t}</text>')
o.append('<path d="M1120 2190C1110 2300 1060 2330 1005 2390" fill="none" stroke="#fff" stroke-width="4" stroke-dasharray="4 9" stroke-linecap="round"/><text x="1062" y="2275" font-size="15" fill="#fff" text-anchor="end">Ferry (free)</text>')
for col,w,pts in drawn:
  o.append(f'<path d="M'+'L'.join(f'{x:g} {y:g}' for x,y in pts)+f'" fill="none" stroke="{col}" stroke-width="{w}" stroke-linejoin="round" stroke-linecap="round"/>')
MARKAT=len(o)
grp=collections.Counter(v['c'] for v in S.values())
def inter(i): return grp[S[i]['c']]>1 or i in('PJSQ','PGRV','PNEW','PHOB','PEXP')
# interchange links
tr=next(x for x in D if x['k']=='transfers')['l']
cand=[];uf={}
def F(i):
  while uf.setdefault(i,i)!=i:i=uf[i]
  return i
for a,b,t,w in tr:
  if a>=b or a not in pos or b not in pos: continue
  pa,pb=min(((x[0],y[0]) for x in pos[a] for y in pos[b]),key=lambda q:dist(*q))
  cand.append((w,dist(pa,pb),a,b,pa,pb))
links=[]
for w,d,a,b,pa,pb in sorted(cand):
  if w:
    if d>200: continue
  elif F(a)==F(b): continue
  uf[F(a)]=F(b)
  if d<2 or d>560: continue
  links.append((pa,pb))
  c=f'x1="{pa[0]:.0f}" y1="{pa[1]:.0f}" x2="{pb[0]:.0f}" y2="{pb[1]:.0f}"'
  if w: o.append(f'<line {c} stroke="#111" stroke-width="3" stroke-dasharray="2 6" stroke-linecap="round"/>')
  else: o.append(f'<line {c} stroke="#111" stroke-width="17" stroke-linecap="round"/><line {c} stroke="#fff" stroke-width="9.5" stroke-linecap="round"/>')
# zero points and time boxes
Z={'1':['127'],'2':['127'],'3':['127'],'A':['A27'],'C':['A27'],'E':['A27'],'D':['D16'],'F':['D16'],'M':['D16'],'R':['R16'],'N':['R16'],'Q':['R16'],'4':['631'],'5':['631'],'6':['631'],'7':['725'],'L':['L03'],'J':['M22'],'G':['G22'],'SI':['S31'],'PRED':['PWTC'],'PGRE':['PWTC'],'PYEL':['P33S'],'H':['A27']}
TV={k:trav(v) for k,v in Z.items()}
MAJOR="""Van Cortlandt Park-242 St|Inwood-207 St|168 St|168 St-Washington Hts|125 St|96 St|Woodlawn|Norwood-205 St|Wakefield-241 St|Eastchester-Dyre Av|Pelham Bay Park|E 180 St|Hunts Point Av|161 St-Yankee Stadium|149 St-Hostos|Fordham Rd|Astoria-Ditmars Blvd|Queensboro Plaza|Flushing-Main St|74 St-Broadway|Jackson Hts-Roosevelt Av|Forest Hills-71 Av|Kew Gardens-Union Tpke|Jamaica-179 St|Jamaica Center-York College|Middle Village-Metropolitan Av|Broadway Junction|Canarsie-Rockaway Pkwy|Myrtle-Wyckoff Avs|Euclid Av|Howard Beach-JFK Airport|Far Rockaway-Mott Av|Ozone Park-Lefferts Blvd|New Lots Av|Crown Hts-Utica Av|Flatbush Av-Brooklyn College|Coney Island-Stillwell Av|Brighton Beach|Bay Ridge-95 St|36 St|Kings Hwy|Prospect Park|Atlantic Av-Barclays Ctr|Borough Hall|South Ferry|Chambers St|Church Av|Bedford Av|59 St-Columbus Circle|Newark Penn Station|Harrison|Journal Square|Hoboken|Grove Street|Exchange Place|Newport|Tottenville|Great Kills|New Dorp""".split('|')
CELL=4
occL=set();occT=set()
def cells(x0,y0,x1,y1,w):
  n=max(1,int(dist((x0,y0),(x1,y1))/3));r=[]
  L_=dist((x0,y0),(x1,y1)) or 1;ux,uy=-(y1-y0)/L_,(x1-x0)/L_;m=max(1,int(w/3))
  for i in range(n+1):
    for j in range(m+1):
      f=i/n;g=(j/m-.5)*w;r.append((int((x0+(x1-x0)*f+ux*g)//CELL),int((y0+(y1-y0)*f+uy*g)//CELL)))
  return set(r)
for col,w,pts in drawn:
  for p,q in zip(pts,pts[1:]): occL|=cells(*p,*q,w)
for p,q in links: occT|=cells(*p,*q,8)
PL=json.load(open('./places.json'))
for p in PL:
  hw=len(p['n'])*5.2;occT|=cells(p['x'],p['y']-22,p['x'],p['y']+24,44)|cells(p['x']-hw,p['y']+38,p['x']+hw,p['y']+38,20)
for i,ps in pos.items():
  for q in ps: occT|=cells(q[0][0]-11,q[0][1],q[0][0]+11,q[0][1],23)
WID=json.load(open('./wid.json'))
BUL=[(1120,112,'1'),(900,340,'A'),(1485,82,'BD'),(1640,24,'4'),(1984,-190,'25'),(2220,-85,'5'),(2870,152,'6'),(1384,572,'3'),(2010,866,'Q'),(2314,752,'NW'),(3278,1165,'7'),(3312,1812,'F'),(3178,1826,'EJZ'),(3036,1880,'M'),(3478,2330,'A'),(3528,2858,'A'),(3080,2792,'S'),(2968,2640,'3'),(2740,2868,'L'),(2444,3040,'25'),(1916,3540,'DFNQ'),(1686,3350,'R'),(866,1770,'L'),(752,1480,'7'),(1800,2178,'JZ')]
for x,y,l in BUL:
  for k in range(len(l)): occT|=cells(x+k*32-15,y,x+k*32+15,y,30)
def cand_labels(x,y,wd,fs,bw):
  h=bw/2+2 if bw else 10;k=.7071
  for nm_,(ax,ay,r,anch) in {'r':(x+h+8,y+5,0,'start'),'l':(x-h-8,y+5,0,'end'),'u':(x+4,y-15,-45,'start'),'d':(x+3,y+22,45,'start'),'t':(x,y-17,0,'middle'),'b':(x,y+27,0,'middle'),'U':(x-3,y-14,45,'end'),'D':(x-3,y+22,-45,'end'),'r1':(x+h+7,y-14,0,'start'),'r2':(x+h+7,y+25,0,'start'),'l1':(x-h-7,y-14,0,'end'),'l2':(x-h-7,y+25,0,'end'),'t1':(x+4,y-17,0,'start'),'t2':(x-4,y-17,0,'end'),'b1':(x+4,y+27,0,'start'),'b2':(x-4,y+27,0,'end'),'ux':(x+16,y-8,-45,'start'),'dx':(x+16,y+14,45,'start')}.items():
    a=math.radians(r);s0={'start':0,'end':-wd,'middle':-wd/2}[anch]
    up=fs*.33;cx,cy=ax+math.sin(a)*up,ay-math.cos(a)*up
    yield nm_,ax,ay,r,anch,cells(cx+math.cos(a)*s0,cy+math.sin(a)*s0,cx+math.cos(a)*(s0+wd),cy+math.sin(a)*(s0+wd),fs*.95)
rot={'u':-45,'d':45}
labels=set();boxed=set()
def esc(s): return html.escape(s,quote=True)
short={'42 St-Port Authority Bus Terminal':'42 St-Port Authority','President St-Medgar Evers College':'President St','Franklin Av-Medgar Evers College':'Franklin Av','Eastern Pkwy-Brooklyn Museum':'Eastern Pkwy','Sutphin Blvd-Archer Av-JFK Airport':'Sutphin Blvd-Archer Av (JFK)','Middle Village-Metropolitan Av':'Middle Village','Aqueduct-N Conduit Av':'N Conduit Av','110 St-Malcolm X Plaza':'110 St-Malcolm X','Hoyt-Schermerhorn Sts':'Hoyt-Schermerhorn'}
OVR=json.load(open('./ovr.json'))
LAB=[];TOP=[]
for i,ps in pos.items():
  s=S[i];n=s['n'];path=s['s']=='path'
  g=[f'<g class="st" data-id="{i}" tabindex="-1"><title>{esc(n)}</title>']
  uniq=[]
  for p in ps:
    if all(dist(p[0],q[0])>22 for q in uniq): uniq.append(p)
  if len(uniq)<len(ps) or len(ps)>1:
    pass
  boxw=0
  for (xy,col,w,side,route,d) in uniq:
    x,y=xy;tv=TV.get(route,{}).get(i)
    if i in sum(Z.values(),[]) or (n in MAJOR and tv is not None):
      zero=i in sum(Z.values(),[])
      if not zero and any(c==s['c'] and abs(x-X)<60 and abs(y-Y)<45 for c,X,Y in boxed): tv=None
      txt='0' if zero else f'{round(tv/60)} min' if tv is not None else None
      if txt:
        boxed.add((s['c'],x,y));occT|=cells(x-24,y,x+24,y,22)
        bw=30 if zero else 44;f='#111' if zero else col
        fg='#111' if f in(YL,PG,PY,PB) else '#fff'
        boxw=bw
        TOP.append(f'<rect x="{x-bw/2:.0f}" y="{y-10:.0f}" width="{bw}" height="20" rx="5" fill="{f}" stroke="{"#111" if inter(i) else "#fff"}" stroke-width="{4 if inter(i) else 2}"/><text x="{x:.0f}" y="{y+4.6:.0f}" font-size="13" font-weight="700" fill="{fg}" text-anchor="middle">{txt}</text>');continue
    if inter(i): g.append(f'<rect x="{x-10.5:.1f}" y="{y-10.5:.1f}" width="21" height="21" rx="6.5" fill="#fff" stroke="#111" stroke-width="4.5"/>')
    else: g.append(f'<rect x="{x-7:.0f}" y="{y-7:.0f}" width="14" height="14" rx="4" fill="#fff" stroke="{"#111" if col==YL else col}" stroke-width="3"/>')
  xy,col,w,side,route,d=next((p for p in ps if p[3]),ps[0])
  big=n in MAJOR or path or inter(i)
  LAB.append((i,n,xy,side,big,boxw,len(o)));o.append(''.join(g)+'</g>')
TOPAT=len(o);o.append('')
done=[]
for i,n,(x,y),side,big,bw,at in sorted(LAB,key=lambda q:(q[1]!='Harrison',not q[4],q[2][1])):
  if any(m==n and abs(x-X)<230 and abs(y-Y)<42 and S[i]['c']==c for m,X,Y,c in done): continue
  done.append((n,x,y,S[i]['c']))
  fs=24 if n=='Harrison' else 17 if big else 14
  t=short.get(n,n);wd=WID.get(f'{t}|{fs}',len(t)*fs*.56)
  ov=OVR.get(i)
  best=None
  for nm_,ax,ay,r,anch,cs in cand_labels(x,y,wd,fs,bw):
    if ov and nm_!=ov: continue
    cost=len(cs&occT)*4+len(cs&occL)+(0 if nm_==side else 6 if nm_ in ('r','l') else 9 if nm_ in ('u','d') else 14)
    if best is None or cost<best[0]: best=(cost,nm_,ax,ay,r,anch,cs)
  cost,nm_,ax,ay,r,anch,cs=best;occT|=cs
  if cost>60: print('tight',i,n,cost,nm_)
  o[at]=o[at].replace('</g>',f'<text x="{ax:.0f}" y="{ay:.0f}"'+(f' transform="rotate({r} {ax:.0f} {ay:.0f})"' if r else '')+f' text-anchor="{anch}" font-size="{fs}" font-weight="{700 if big else 500}" fill="{"#C2241B" if n=="Harrison" else "#16202B"}" stroke="#fff" stroke-width="4" paint-order="stroke" stroke-linejoin="round">{esc(t)}</text></g>')
o[TOPAT]='<g pointer-events="none">'+''.join(TOP)+'</g>'
# famous places
G={'star':'<path d="M0-11 3-3.6 11-3.4 4.8 1.6 7 9.5 0 5-7 9.5-4.8 1.6-11-3.4-3-3.6Z"/>',
'bridge':'<path d="M-12 7H12M-6 9V-8M6 9V-8M-12 4Q-8 3-6-7Q0 6 6-7Q8 3 12 4" fill="none" stroke="#fff" stroke-width="2.4"/>',
'statue':'<path d="M-5 12H5L3 6H-3ZM-3 5-2-4H3L4 5ZM-1-9H2V-5H-1ZM4-5 7-12" stroke="#fff" stroke-width="1.6"/>',
'tower':'<path d="M-1-13H1V-8H3V-3H6V11H-6V-3H-3V-8H-1Z"/>','twin':'<path d="M-8 11V-10L-1-8V11ZM1 11V-8L8-10V11Z"/>',
'tree':'<path d="M0-12 8 1H4L9 7H-9L-4 1H-8ZM-2 7H2V12H-2Z"/>',
'clock':'<circle r="10" fill="none" stroke="#fff" stroke-width="2.6"/><path d="M0-6V0L5 3" fill="none" stroke="#fff" stroke-width="2.4"/>',
'bank':'<path d="M0-11 11-4H-11ZM-9-2H-5V6H-9ZM-2-2H2V6H-2ZM5-2H9V6H5ZM-11 7H11V10H-11Z"/>',
'stadium':'<ellipse rx="11" ry="7.5" fill="none" stroke="#fff" stroke-width="3"/><ellipse rx="5" ry="2.6"/>',
'wheel':'<circle r="9" fill="none" stroke="#fff" stroke-width="2.4"/><path d="M-9 0H9M0-9V9M-6-6 6 6M6-6-6 6M0 0-5 13M0 0 5 13" stroke="#fff" stroke-width="1.6"/>',
'plane':'<path d="M0-12 2-8V-3L12 3V6L2 3V8L5 10V12L0 11-5 12V10L-2 8V3L-12 6V3L-2-3V-8Z"/>'}
for p in json.load(open('./places.json')):
  assert p['s'] in S,p
  c=p.get('c')
  o.append(f'<g class="pl" data-id="{p["s"]}" transform="translate({p["x"]} {p["y"]}) scale(1.25)"><title>{esc(p["n"])}: {esc(S[p["s"]]["n"])}</title><rect x="-17" y="-17" width="34" height="34" rx="9" fill="#B0125B" stroke="#fff" stroke-width="2"/><g fill="#fff">{G[p["i"]]}</g><text y="33" font-size="15" font-weight="800" text-anchor="middle" fill="{c or "#B0125B"}" '+('' if c else 'stroke="#fff" stroke-width="4" paint-order="stroke" stroke-linejoin="round"')+f'>{esc(p["n"])}</text></g>')
  print(p['n'],'<-',S[p['s']]['n'])
# minutes and miles between stops
MK=[];mkd=[]
for a,b,t,m in marks:
  l=dist(a,b)
  if l<34 or any(abs((a[0]+b[0])/2-X)<20 and abs((a[1]+b[1])/2-Y)<20 for X,Y in mkd): continue
  mkd.append(((a[0]+b[0])/2,(a[1]+b[1])/2))
  an=math.degrees(math.atan2(b[1]-a[1],b[0]-a[0]));
  if an>90 or an<=-90: an+=180
  if an>180: an-=360
  cx,cy=(a[0]+b[0])/2,(a[1]+b[1])/2
  a_=math.radians(an)
  if any(len(cells(cx-math.sin(a_)*q-math.cos(a_)*10,cy+math.cos(a_)*q-math.sin(a_)*10,cx-math.sin(a_)*q+math.cos(a_)*10,cy+math.cos(a_)*q+math.sin(a_)*10,11)&occT)>0 for q in(-14,15)): continue
  MK.append(f'<g transform="translate({cx:.0f} {cy:.0f}) rotate({an:.0f})" font-size="9.5" text-anchor="middle"><text y="-11" fill="#0B6FC2">{max(1,round(t/60))} min</text><text y="18" fill="#8A2B8F">{m:.1f} mi</text></g>')
o[MARKAT:MARKAT]=MK
# route bullets at line ends
def bul(x,y,ls,r=14):
  c={**dict.fromkeys('ACE',BL),**dict.fromkeys('BDFM',OR),**dict.fromkeys('NQRW',YL),**dict.fromkeys('123',RD),**dict.fromkeys('456',GN),'7':PU,'L':GR,'G':LG,'J':BR,'Z':BR,'S':LS}
  for k,ch in enumerate(ls):
    X=x+k*(2*r+4);o.append(f'<circle cx="{X}" cy="{y}" r="{r}" fill="{c[ch]}"/><text x="{X}" y="{y+r*.38:.1f}" font-size="{r*1.15:.0f}" font-weight="700" text-anchor="middle" fill="{"#111" if c[ch]==YL else "#fff"}">{ch}</text>')
for b in BUL: bul(*b)

o.append('<g transform="translate(20 1560)"><rect width="560" height="120" rx="18" fill="#FFF1EF" stroke="#D93A30" stroke-width="4"/><text x="24" y="48" font-size="32" font-weight="800" fill="#C2241B">Harrison to New York</text><text x="24" y="80" font-size="20" fill="#16202B">World Trade Center: direct on the red line, 23 min.</text><text x="24" y="106" font-size="20" fill="#16202B">33rd Street: change at Journal Square or Grove Street.</text></g>')
# legend and mark
o.append('<g transform="translate(0 -270)"><rect width="800" height="560" rx="26" fill="#fff" stroke="#9AA6B2" stroke-width="3"/><rect x="60" y="-30" width="680" height="66" rx="6" fill="#D93A30"/><text x="400" y="16" font-size="40" font-weight="800" fill="#fff" text-anchor="middle">New York Rail Network</text></g>')
leg=[(PR,'PATH Newark – World Trade Center'),(PY,'PATH Journal Sq – 33rd St'),(PB,'PATH Hoboken – 33rd St'),(PG,'PATH Hoboken – World Trade Center'),(RD,'1 2 3  Seventh Avenue'),(GN,'4 5 6  Lexington Avenue'),(BL,'A C E  Eighth Avenue')],[(OR,'B D F M  Sixth Avenue'),(YL,'N Q R W  Broadway'),(PU,'7  Flushing'),(BR,'J Z  Nassau Street'),(GR,'L  Canarsie'),(LG,'G  Crosstown'),(LS,'S  Shuttles, Staten Island')]
for c,L2 in enumerate(leg):
  for r,(col,t) in enumerate(L2):
    X=30+c*430;Y=-200+r*42
    o.append(f'<rect x="{X}" y="{Y}" width="46" height="20" fill="{col}"/><text x="{X+58}" y="{Y+17}" font-size="19" font-weight="600" fill="#33414F">{t}</text>')
for r,t in enumerate(['Black 0 boxes are the starting points. Coloured boxes show the usual weekday',"minutes from the 0 on that line: 42 St for most lines, World Trade Center or",'33rd Street for PATH, Union Sq (L), Fulton St (J Z), Court Sq (G).','Blue: minutes between stops. Purple: miles in a straight line.','White stations with a thick black edge: change lines here. Dotted: short walk outside.']):
  o.append(f'<text x="30" y="{128+r*32}" font-size="20" fill="#33414F">{t}</text>')
o.append('<g transform="translate(330 3560)"><rect x="-150" y="-150" width="300" height="300" rx="66" fill="#fff"/><g transform="translate(-148 -147) scale(.572)"><clipPath id="ln"><path d="M0 0H302V512H0Z"/></clipPath><path d="M134 390V158L344 390" fill="none" stroke="#12407F" stroke-width="62" stroke-linejoin="round" stroke-linecap="round" clip-path="url(#ln)"/><path d="M344 390V226" fill="none" stroke="#FF5A3C" stroke-width="62" stroke-linecap="round"/><path d="M344 88a70 70 0 1 0 0 140a70 70 0 1 0 0-140Zm0 43a27 27 0 1 1 0 54a27 27 0 1 1 0-54Z" fill="#FF5A3C" stroke="none" fill-rule="evenodd"/></g><text x="190" y="22" font-size="112" font-weight="800" fill="#fff">N-Indicator</text><text x="194" y="76" font-size="32" fill="#fff">Times from the MTA and PATH timetables, 2026</text></g>')
o.append('</svg>')
open('../docs/map.svg','w').write('\n'.join(o));print(len('\n'.join(o)))
