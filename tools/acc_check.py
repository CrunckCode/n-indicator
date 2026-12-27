import json
from collections import Counter
e=json.load(open('../raw/ny/e.json'));s=json.load(open('../raw/ny/s.json'));print(len(e),len(s));print(e[0]);print(s[0]);print(Counter(x.get('entrance_type') for x in e),Counter((x.get('entry_allowed'),x.get('exit_allowed')) for x in e))
ok=json.load(open('../docs/acc.json'))['ok'];S={r['id']:r for r in json.load(open('../docs/timetable.json')) if r['k']=='stop'}
for x in s:
    i=x['gtfs_stop_id'];a=x.get('ada');n,t=x.get('ada_northbound'),x.get('ada_southbound');off={'0':None,'1':1}.get(a) if a!='2' else ('N' if n=='1' else 'S')
    if ok.get(i)!=off: print('DIFF',i,x['stop_name'],x.get('daytime_routes'),'official',a,n,t,x.get('ada_notes'),'mine',ok.get(i))
print([S[i]['n'] for i in S if S[i]['s']=='sub' and i not in {x['gtfs_stop_id'] for x in s}])
