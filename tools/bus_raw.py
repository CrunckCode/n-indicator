# Independent reading of the bus timetables for a sample of stops: python3 -I bus_raw.py <folder>
import csv,json,sys,datetime
G=sys.argv[1];D={};C={}
KE=json.load(open('../docs/bus.json'));njr={r[0] for r in KE['routes'] if r[4]}
for d in ('m','bx','b','q','si','busco','njt'):
    rd=lambda f:csv.DictReader(open(f'{G}/{d}/{f}.txt',encoding='utf-8-sig')); st=list(rd('stops')); stp={r['stop_id']:('N' if d=='njt' else 'M')+r['stop_id'] for i,r in enumerate(st)}
    names={r['route_id']:r['route_short_name'] for r in rd('routes')}
    for day in ('20261229','20270101','20270102'):
        w=datetime.datetime.strptime(day,'%Y%m%d').strftime('%A').lower(); a=set()
        if d!='njt': a={r['service_id'] for r in rd('calendar') if r['start_date']<=day<=r['end_date'] and r[w]=='1'}
        for r in rd('calendar_dates'):
            if r['date']==day: (a.add if r['exception_type']=='1' else a.discard)(r['service_id'])
        tr={r['trip_id']:names[r['route_id']] for r in rd('trips') if r['service_id'] in a and (d!='njt' or names[r['route_id']] in njr)}; last={}; rows=[]
        for r in rd('stop_times'):
            if r['trip_id'] in tr:
                k=int(r['stop_sequence']); rows.append((r['trip_id'],k,r['stop_id'],r['departure_time'],r['pickup_type'])); last[r['trip_id']]=max(last.get(r['trip_id'],0),k)
        for t,k,s,tm,pu in rows:
            if k==last[t] or pu=='1' or hash(stp[s])%7: continue
            h,m,_=map(int,tm.split(':')); m+=h*60
            if 300<=m<1440: D.setdefault(f'{day[:4]}-{day[4:6]}-{day[6:]}',{}).setdefault(stp[s],[]).append(f'{m} {tr[t]}')
json.dump(D,open('./busraw.json','w'))
