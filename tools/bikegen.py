# Makes ../docs/bikes.json from Citi Bike's station list: [name, latitude, longitude, docks, id]
# usage: python3 -I bikegen.py <station_information.json> <bikes.json>
import json,sys,re
b=json.load(open(sys.argv[1]))['data']['stations']; cut=lambda i:i[:8]+i[-4:]
assert len({cut(s['station_id']) for s in b})==len(b)
json.dump([[s['name'].strip(),round(s['lat'],5),round(s['lon'],5),s.get('capacity',0),cut(s['station_id'])] for s in b if s['lat']>40],open(sys.argv[2],'w'),separators=(',',':'),ensure_ascii=False)
