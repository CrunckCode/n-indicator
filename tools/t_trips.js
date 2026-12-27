// Checks journeys: node t_trips.js <part 0-3>
const fs=require('fs'),T_=require('../docs/router.js');const T=new T_(JSON.parse(fs.readFileSync('../docs/timetable.json')));const part=+process.argv[2],P=Object.keys(T.places),H='PHAR';
let seed=part*7919+1;const rnd=n=>(seed=(seed*48271)%2147483647)%n;const jobs=[];const days=[['2026-12-28',8],['2026-12-28',13],['2027-01-02',11],['2027-01-03',20],['2026-12-29',2]];
P.forEach((p,i)=>{if(p!==T.stops[H].c)for(const [d,h] of days)jobs.push([d,h,T.stops[H].c,p],[d,h,p,T.stops[H].c])});const mine=jobs.filter((_,i)=>i%4===part);for(let i=0;i<1300;i++){const a=P[rnd(P.length)],b=P[rnd(P.length)];if(a!==b){const [d,h]=days[rnd(5)];mine.push([d,h,a,b])}}
const bad=[];let ok=0,slow=[],trains={};const t0=Date.now();
for(const [d,h,a,b] of mine){const n=`${d} ${h}h ${T.places[a].name} > ${T.places[b].name}`,j=T.plan(d,a,b,h*3600);if(!j){bad.push('none '+n);continue}const e=m=>bad.push(m+' '+n);
let t=h*3600,at=null;if(!T.places[a].stops.includes(j.legs[0].from))e('start');if(!T.places[b].stops.includes(j.legs.at(-1).to))e('end');
j.legs.forEach((l,i)=>{if(at&&l.from!==at)e('gap');if(l.trip){const L=l.L,net=T.net(d)[T.lines.indexOf(L)];if(!net.includes(l.trip))e('not running');if(L.s[l.i]!==l.from||L.s[l.j]!==l.to||l.j<=l.i)e('stops');if(l.dep!==l.trip.b+l.trip.rel[l.i]||l.arr<l.dep)e('times');const need=i&&j.legs[i-1].trip?T.changeTime(l.from):0;if(l.dep<t+need)e('missed connection');t=l.arr}else{const k=(T.links[l.from]||[]).find(x=>x.to===l.to&&x.t===l.walk);if(!k)e('no such link');t=(i?t:Math.max(t,0))+l.walk}at=l.to});
if(j.arr!==t&&j.legs.some(l=>l.trip))e('arrival '+j.arr+' '+t);const tot=(j.arr-h*3600)/60;if(tot>200)slow.push(Math.round(tot)+' '+n);trains[j.trains]=(trains[j.trains]||0)+1;if(!bad.length||!bad.at(-1).endsWith(n))ok++}
console.log('ok',ok,'of',mine.length,Date.now()-t0+'ms','bad',bad.length,bad.slice(0,6),'over 200 min',slow.length,slow.slice(0,5),trains);
