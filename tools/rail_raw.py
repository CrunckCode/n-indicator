# Independent reading of the rail timetables, straight from the official files
import csv,json,sys
G=sys.argv[1];D=['20261229','20261231','20270101','20270102','20270103','20270112','20270116','20270214'];out={}
for s,pre in (('lirr','lr'),('mnr','mn'),('njt','nj'),('ferry','fy')):
    rd=lambda f:csv.DictReader(open(f'{G}/{s}/{f}',encoding='utf-8-sig'),skipinitialspace=True)
    on={}
    for r in rd('calendar_dates.txt'):
        if r['date'] in D and r['exception_type'].strip()=='1': on.setdefault(r['service_id'],set()).add(r['date'])
    try:
        import datetime as t
        for r in rd('calendar.txt'):
            for d in D:
                w=t.date(int(d[:4]),int(d[4:6]),int(d[6:])).strftime('%A').lower()
                if r['start_date']<=d<=r['end_date'] and r[w]=='1': on.setdefault(r['service_id'],set()).add(d)
        for r in rd('calendar_dates.txt'):
            if r['exception_type'].strip()=='2': on.get(r['service_id'],set()).discard(r['date'])
    except FileNotFoundError: pass
    tr={r['trip_id']:on[r['service_id']] for r in rd('trips.txt') if r['service_id'] in on and (s!='ferry' or r['route_id'] not in('RES','RWS'))}
    rows={}
    for r in rd('stop_times.txt'):
        if r['trip_id'] in tr: rows.setdefault(r['trip_id'],[]).append(r)
    for t_,R in rows.items():
        R.sort(key=lambda r:int(r['stop_sequence']))
        for r in R[:-1]:
            if r.get('pickup_type','0')=='1': continue
            h,m,x=map(int,r['departure_time'].split(':'))
            for d in tr[t_]: out.setdefault(d,{}).setdefault(pre+r['stop_id'],[]).append(h*3600+m*60+x)
json.dump(out,open('railraw.json','w'))
