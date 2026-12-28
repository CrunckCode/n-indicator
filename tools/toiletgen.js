// Makes docs/toilets.json: { stop: [where to go in, hours] }. Hours: 'sub' = 7 am to 7 pm, cleaned noon to 1 pm; [open, close] in minutes for a whole building; 0 = not published.
// Sources, read on 28 December 2026. Subway: https://www.mta.info/agency/new-york-city-transit/bathrooms (copy the list again when it changes).
// Grand Central: mta.info/stations/grand-central-terminal and the Grand Central Madison guide. Moynihan: moynihantrainhall.nyc/about/faq. NJ Transit: njtransit.com/newark and its notice on the Penn Station restrooms.
const fs = require('fs'), S = {}; for (const l of fs.readFileSync('../docs/timetable.json', 'utf8').split('\n')) if (l.includes('"k":"stop"')) { const s = JSON.parse(l.replace(/^\[|,\s*$|\]$/g, '')); S[s.id] = s; }
const SUB = `A15|125 St|125 St and St Nicholas Av
621|125 St|125 St and Lexington Av
A31|14 St|16 St and 8 Av
635|14 St-Union Sq|14 St and Union Sq East
A09|168 St|168 St and St Nicholas Av
D17|34 St-Herald Sq|34 St and Broadway
726|34 St-Hudson Yards|34 St and Hudson Blvd East
D16|42 St-Bryant Pk|42 St and 6 Av
F12|5 Av/53 St|53 St and 5 Av
R14|57 St-7 Av|57 St and 7 Av
Q03|72 St|E 72 St and 2 Av
Q04|86 St|E 86 St and 2 Av
Q05|96 St|E 96 St and 2 Av
640|Brooklyn Bridge-City Hall|Centre St and City Hall Park
A36|Chambers St|Park Place and Church St
137|Chambers St|Hudson St and Chambers St
F15|Delancey St-Essex St|Essex St and Delancey St
A02|Inwood-207 St|207 St and Broadway
A38|Fulton St|Fulton St and Broadway
B08|Lexington Av/63 St|3 Av and 63 St
142|South Ferry|South St and Whitehall St
127|Times Sq-42 St|42 St and Broadway
H11|Far Rockaway-Mott Av|Mott Av and Beach 22 St
701|Flushing-Main St|Roosevelt Av and Main St
G08|Forest Hills-71 Av|71 Av and Queens Blvd
G14|Jackson Hts-Roosevelt Av|74 St and Roosevelt Av
F01|Jamaica-179 St|179 St and Hillside Av
G05|Jamaica Center-Parsons/Archer|Parsons Blvd and Archer Av
F06|Kew Gardens-Union Tpke|Queens Blvd and Union Turnpike
702|Mets-Willets Point|Roosevelt Av between Shell Road and Seaver Way
H15|Rockaway Park-Beach 116 St|Beach 116 St and Rockaway Beach Blvd
718|Queensboro Plaza|Queensboro Bridge Plaza and 27 St
F30|18 Av|18 Av and McDonald Av
R36|36 St|4 Av and 36 St
R41|59 St|4 Av and 59 St
R31|Atlantic Av-Barclays Ctr|4 Av and Pacific St
R45|Bay Ridge-95 St|95 St and 4 Av
D40|Brighton Beach|Brighton Beach Av and Brighton 7 St
D28|Church Av|Church Av and East 18 St
F27|Church Av|Church Av and McDonald Av
D43|Coney Island-Stillwell Av|Stillwell Av and Surf Av
250|Crown Hts-Utica Av|Utica Av and Eastern Parkway
R30|DeKalb Av|DeKalb Av and Flatbush Av
A55|Euclid Av|Pitkin Av and Euclid Av
247|Flatbush Av-Brooklyn College|Flatbush Av and Hillel Place
239|Franklin Av|Franklin Av and Eastern Parkway
D35|Kings Hwy|Kings Highway and East 16 St
A41|Jay St-MetroTech|Jay St and Willoughby St
M11|Myrtle Av|Myrtle Av and Broadway
L17|Myrtle-Wyckoff Avs|Myrtle Av and Wyckoff Av
N04|New Utrecht Av|62 St and New Utrecht Av
D31|Newkirk Plaza|Foster Av and East 16 St (street plaza)
D26|Prospect Park|Flatbush Av and Ocean Av
D39|Sheepshead Bay|Sheepshead Bay Rd and East 15 St
414|161 St-Yankee Stadium|161 St and River Av
213|E 180 St|E 180 St and Morris Park Av
501|Eastchester-Dyre Av|Dyre Av and Light St
613|Hunts Point Av|Hunts Point Av and Bruckner Blvd
D01|Norwood-205 St|East 206 St and Bainbridge Av
601|Pelham Bay Park|Amendola Plaza and Westchester Av
401|Woodlawn|Jerome Av and Bainbridge Av`;
const out = {}, bad = [], flat = s => s.toLowerCase().replace(/[^a-z0-9]/g, '');
for (const l of SUB.split('\n')) { const [id, name, at] = l.split('|'), s = S[id]; if (!s || flat(s.n).slice(0, 5) !== flat(name).slice(0, 5)) bad.push(`${id}: ${name} is ${s?.n}. Stops with that name: ${Object.values(S).filter(x => x.s === 'sub' && flat(x.n).startsWith(flat(name).slice(0, 6))).map(x => x.id + ' ' + x.n)}`); out[id] = [at, 'sub']; }
Object.assign(out, { mn1: ['Lower level, Dining Concourse', 0], lr349: ['On the concourse, not at the platforms', [330, 1560]], lr237: ['Moynihan Train Hall: concourse and first floor', [300, 1500]], nj105: ['NJ Transit concourse. At night also the 8th Avenue side', 0], nj107: ['In the station building', 0] });
if (bad.length) { console.log(bad.join('\n')); process.exit(1); } fs.writeFileSync('../docs/toilets.json', JSON.stringify(out)); console.log(Object.keys(out).length, 'stations with a toilet');
