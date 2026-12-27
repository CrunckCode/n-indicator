# Departures straight from the two official files, without the app's own build step
import csv,json,collections
out={}
sec=lambda t:sum(int(a)*b for a,b in zip(t.strip().split(':'),(3600,60,1)))
for d in('../raw/sub/','../raw/path/'):
    path='path' in d
    T={r['trip_id']:(r['service_id'],r['route_id']) for r in csv.DictReader(open(d+'trips.txt',encoding='utf-8-sig'))}
    N={r['stop_id']:r['stop_name'] for r in csv.DictReader(open(d+'stops.txt',encoding='utf-8-sig'))}
    st=collections.defaultdict(list)
    for r in csv.DictReader(open(d+'stop_times.txt',encoding='utf-8-sig')):
        if r.get('pickup_type')=='1' and r.get('drop_off_type')=='1': continue  # passes without stopping
        st[r['trip_id']].append((int(r['stop_sequence']),sec(r['departure_time']),r['stop_id']))
    for t,v in st.items():
        s,rt=T[t]
        if path and 'NoLine' in s: continue
        if path:
            for q_,ds in {'26D-AllLines-Weekday-17':'20261229','26D-AllLines-Weekday-10':'20261231','26D-AllLines-Friday-06':'20270101','26D-AllLines-Saturday-05':'20270102','26D-AllLines-Sunday-06':'20270103','26D-AllLines-Weekday-16':'20270112','26D-AllLines-Saturday-01':'20270116','26D-AllLines-Sunday-04':'20270117','26D-AllLines-Weekday-07':'20270118'}.items():
                if q_==s: s=ds
            if len(s)!=8: continue
        day=s if path else 'W' if 'Weekday' in s else 'S' if 'Saturday' in s else 'U' if 'Sunday' in s else None
        if not day: continue
        v.sort(); p=-1; add=0
        for q,x,i in v[:-1]:
            if x+add<p: add+=86400
            p=x+add
            k=('P:'+N[i]) if path else i[:-1]
            out.setdefault(day,{}).setdefault(k,[]).append([p,rt])
json.dump(out,open('raw.json','w'))
