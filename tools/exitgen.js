// exits.json: every subway entrance and exit, with the street corner it is at.
// Source: data.ny.gov 'MTA Subway Entrances and Exits' (i9wp-a4ja). Corner names come from the app's own street list.
const fs=require('fs'),R=require('../docs/router.js'),Ad=require('../docs/addr.js'),T=new R(JSON.parse(fs.readFileSync('../docs/timetable.json'))),A=new Ad(JSON.parse(fs.readFileSync('../docs/addresses.json')),T);
const kind={Stair:'s',Elevator:'e',Escalator:'c','Stair/Escalator':'c',Ramp:'r','Stair/Ramp':'r','Stair/Ramp/Walkway':'r',Walkway:'r'},out={};let named=0,n=0;
const B={M:/Manhattan|Roosevelt/,B:/Brooklyn/,Q:/Queens/,Bx:/Bronx/,SI:/Staten/};
for(const e of JSON.parse(fs.readFileSync(process.argv[2]))){for(const s of e.gtfs_stop_id.split(/; */)){if(!T.stops[s]){console.log('no stop',s);continue}const y=+e.entrance_latitude,x=+e.entrance_longitude;if(Ad.metres(y,x,T.stops[s].y,T.stops[s].x)>900){console.log('far',s,e.stop_name);continue}
 const best=new Map();for(const st of A.s){if(B[e.borough]&&!B[e.borough].test(A.areas[st.area]))continue;const p=A.points(st);for(let i=0;i<p.length;i++){const a=p[i],c=p[i+1]||a;if(Math.abs(a[1]-y)>.02&&Math.abs(c[1]-y)>.02)continue;const ux=(c[2]-a[2])*84370,uy=(c[1]-a[1])*110950,vx=(x-a[2])*84370,vy=(y-a[1])*110950,l=ux*ux+uy*uy,far=l>250000,f=far||!l?0:Math.max(0,Math.min(1,(vx*ux+vy*uy)/l)),m=Math.hypot(vx-f*ux,vy-f*uy);if(m<(best.get(st.name)??90))best.set(st.name,m)}}
 const l=[...best].sort((a,b)=>a[1]-b[1]).slice(0,2);n++;if(l.length)named++;
 (out[s]||=[]).push([+y.toFixed(5),+x.toFixed(5),(kind[e.entrance_type]||'o')+(e.entry_allowed==='NO'?'x':'')+(e.exit_allowed==='NO'?'n':''),l.map(q=>q[0]).join(' and ')])}}
fs.writeFileSync('../docs/exits.json',JSON.stringify(out));console.log({n,named,stops:Object.keys(out).length});for(const s of ['127','R16','725','D17','418','423','640','R20'])console.log(s,T.stops[s].n,(out[s]||[]).map(q=>q[2]+' '+q[3]).join(' | '));
