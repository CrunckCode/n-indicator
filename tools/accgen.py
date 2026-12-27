# acc.json: which stations are step-free, and every MTA station elevator.
# Sources: MTA elevator list (nyct_ene_equipments.json, no key), MTA accessible stations page (mta.info/accessibility/stations),
# checked against data.ny.gov 'MTA Subway Stations' (39hk-dx4f, all 496 stations agree on 2026-12-27);
# wheelchair_boarding in the LIRR, Metro-North and NYC Ferry timetables, and the NJ Transit rail map of May 2026 (it marks PATH and light rail too).
import csv,json,re,sys
g=sys.argv[1]; T=json.load(open('../docs/timetable.json')); S={r['id']:r for r in T if r['k']=='stop'}
ok={}; lift={}
for e in json.load(open(g+'/acc/nyct_ene_equipments.json')):
    if e['equipmenttype']!='EL' or e['isactive']!='Y': continue
    ids=[s for s in re.split(r'[/, ]+',e['elevatorsgtfsstopid'] or '') if s in S]
    if not ids: continue
    lift[e['equipmentno']]=[ids,re.sub(r'\s+',' ',e['serving'] or e['shortdescription']).strip(' .'),1 if e['ADA']=='Y' else 0]
    if e['ADA']=='Y':
        for s in ids: ok[s]=1
# Shares an elevator with a neighbour, but its own platforms are not step-free
for s in ('112','R28','R27','228'): ok.pop(s,None)
# Level or ramp stations, from the MTA page
for s in 'R09 301 D32 L29 M01 H15 S03 S09 S11 S19 S25 S31'.split(): ok[s]=1
# One direction only. N is uptown, the Bronx or Queens; S is downtown or Brooklyn
ok.update({'633':'S','R15':'N','A25':'S','626':'N','A33':'S','233':'S','L20':'N','F09':'S'})
for n,pre in (('lirr','lr'),('mnr','mn'),('ferry','fy')):
    for r in csv.DictReader(open(f'{g}/{n}/stops.txt',encoding='utf-8-sig')):
        if pre+r['stop_id'] in S and r['wheelchair_boarding']=='1': ok[pre+r['stop_id']]=1
for s in S:
    if S[s]['s']=='path' and S[s]['n'] not in ('Christopher Street','9th Street','14th Street','23rd Street','Christopher St','9 St','14 St','23 St'): ok[s]=1
NJ='''Hackettstown|Mount Olive|Mount Arlington|Dover|Denville|Boonton|Towaco|Mountain View|Wayne-Route 23|Montclair State University|Montclair Heights|Bay Street|Morristown|Madison|Summit|South Orange|East Orange|Newark Broad Street|Gladstone|Lyons|Ramsey Route 17|Ramsey|Ridgewood|Glen Rock Boro Hall|Paterson|Plauderville|Wesmont|Rutherford|Lyndhurst|Spring Valley|Nanuet|Montvale|Westwood|Essex Street|Secaucus Junction|Hoboken|New York Penn Station|Newark Penn Station|Newark Airport|Union|Westfield|Cranford|Plainfield|Somerville|North Elizabeth|Elizabeth|Linden|Rahway|Metropark|Metuchen|Edison|New Brunswick|Princeton Junction|Princeton|Hamilton|Trenton|Woodbridge|South Amboy|Aberdeen-Matawan|Hazlet|Middletown NJ|Red Bank|Long Branch|Elberon|Asbury Park|Point Pleasant|Port Jervis|Middletown NY|Campbell Hall|Salisbury Mills-Cornwall|Harriman'''.split('|')
names={S[s]['n'] for s in S if S[s]['s']=='njt'}; assert not set(NJ)-names,set(NJ)-names
for s in S:
    if S[s]['s']=='njt' and S[s]['n'] in NJ: ok[s]=1
    if S[s]['s']=='lrt' and S[s]['n'] not in ('Park Avenue','Norfolk Street','Warren Street','Military Park'): ok[s]=1
json.dump({'ok':ok,'lift':lift},open('../docs/acc.json','w'),separators=(',',':'),ensure_ascii=False)
from collections import Counter
print(Counter((S[s]['s'],s in ok) for s in S),len(lift)); print([S[s]['n'] for s in S if S[s]['s'] in('path','lrt','fry') and s not in ok]); print({s:S[s]['n']+' '+v for s,v in ok.items() if v!=1})
