// Checks the shortest and fastest routes: node t_short.js [pairs]
const fs=require('fs'),R=require('../docs/router.js'),T=new R(JSON.parse(fs.readFileSync('../docs/timetable.json')));const P=Object.keys(T.places);let seed=7;const rnd=n=>(seed=(seed*48271)%2147483647)%n;
const n=+process.argv[2]||600,bad=[];let none=0,shorter=0,quick=0,ms=0,mx=0,late=[];const D=[['2026-12-28',8.3],['2027-01-02',14],['2027-01-05',18],['2026-12-29',2]];
for(let k=0;k<n;k++){const a=k%5?P[rnd(P.length)]:'PHAR',b=P[rnd(P.length)];if(a===b)continue;const [d,h]=D[rnd(4)],t0=h*3600,nm=`${d} ${h} ${T.places[a].name} > ${T.places[b].name}`,e=m=>bad.push(m+' '+nm);
const j=T.plan(d,a,b,t0),q=T.plan(d,a,b,t0,null,4,0),t1=Date.now(),s=T.shortest(d,a,b,t0),w=Date.now()-t1;ms+=w;mx=Math.max(mx,w);if(!j){none++;continue}if(q.arr>j.arr)e('fast slower');if(q.arr<j.arr-60)quick++;if(!s||!j){none++;continue}
if(!T.places[a].stops.includes(s.legs[0].from)||!T.places[b].stops.includes(s.legs.at(-1).to))e('ends');let t=t0,at=null;s.legs.forEach((l,i)=>{if(at&&at!==l.from)e('gap');at=l.to;if(l.trip){const need=i&&s.legs[i-1].trip?T.changeTime(l.from):0;if(l.dep<t+need)e('missed');if(l.arr<l.dep)e('time');t=l.arr}else{t+=l.walk}});if(t!==s.arr)e('arr');
const ds=T.distance(s)+300*s.trains,dj=T.distance(j)+300*j.trains;if(ds>dj+60)e(`longer than plan ${Math.round(ds)} ${Math.round(dj)}`);if(T.distance(s)<T.distance(j)-80){shorter++;late.push((s.arr-j.arr)/60)}
const A=T.stops[s.legs[0].from],B=T.stops[s.legs.at(-1).to];if(T.distance(s)<.9*Math.hypot((A.y-B.y)*110950,(A.x-B.x)*84370))e('shorter than a straight line')}
late.sort((x,y)=>x-y);console.log({n,bad:bad.length,none,shorter,quick,avg:ms/n,mx,lateMedian:late[late.length>>1],lateMax:late.at(-1)},bad.slice(0,6));
