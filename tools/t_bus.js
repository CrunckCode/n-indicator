// Bus boards against the official files: node t_bus.js <raw.json from bus_raw.py>
global.Timetable=require('../docs/router.js');const B=require('../docs/bus.js'),fs=require('fs');let t0=Date.now();const b=new B(JSON.parse(fs.readFileSync('../docs/bus.json')));console.log('load',Date.now()-t0,'ms');
const R=JSON.parse(fs.readFileSync('busraw.json')),hol={'2027-01-01':'U'};let n=0,bad=[];const by=new Map();JSON.parse(fs.readFileSync('busids.json')).forEach((k,i)=>by.set(k,[i]));
for(const day in R)for(const k in R[day]){const ids=by.get(k);if(!ids){bad.push(['missing',k]);continue}const w=R[day][k].sort(),g=ids.flatMap(i=>b.board(i,day,300,1140,hol)).map(x=>x.dep+' '+x.p.r.b).sort();n+=w.length;if(w.join()!==g.join())bad.push([day,b.stops[ids[0]].n,w.length,g.length,w.filter(x=>!g.includes(x)).slice(0,3)])}
console.log('departures',n,'bad',bad.length,bad.slice(0,8));
const show=(n,a,z,day,t)=>{t0=Date.now();const l=b.direct(a,z,day,t,hol);console.log(n,Date.now()-t0+'ms',l.map(o=>`${o.p.r.b} to ${o.p.head}: walk ${o.w0}, ${b.stops[o.p.s[o.i]].n} ${o.dep/60|0}:${o.dep%60} > ${b.stops[o.p.s[o.j]].n} ${o.arr/60|0}:${o.arr%60} walk ${o.w1}`))};
const H={y:40.7393,x:-74.1557},NK={y:40.7347,x:-74.1642},PA={y:40.7569,x:-73.9903},WI={y:40.6943,x:-73.9865},UES={y:40.7794,x:-73.9632},US={y:40.7359,x:-73.9906};
show('Harrison-Port Authority',H,PA,'2026-12-29',540);show('Harrison-Newark Penn',H,NK,'2026-12-29',540);show('Union Sq-Met Museum',US,UES,'2026-12-29',540);
t0=Date.now();const a=b.around(H,500,'2026-12-29',540,90,hol);console.log('near Harrison',Date.now()-t0,a.map(x=>x.list[0].p.r.b+' '+x.list[0].p.head+' | '+x.s.n+' '+Math.round(x.m)+' '+x.list.slice(0,3).map(y=>y.dep)));
if(process.argv[2]){const [d,n,,,m]=bad[0];console.log(bad.map(x=>x[1]+' '+x[2]+' '+x[3]+' '+x[4]).slice(0,40));const s=b.stops.filter(s=>s.n===n);for(const q of s)console.log(q.i,b.at[q.i].map(([p,j])=>[p.r.b,p.head,j,p.s.length,p.flags]))}
