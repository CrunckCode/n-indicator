const T_=require('../docs/router.js'),A_=require('../docs/addr.js'),fs=require('fs');
const T=new T_(JSON.parse(fs.readFileSync('../docs/timetable.json'))),A=new A_(JSON.parse(fs.readFileSync('../docs/addresses.json')),T);
if(process.argv[2]==='q'){for(const q of process.argv.slice(3)){const t=Date.now(),r=A.search(q,6);console.log('\n'+q,Date.now()-t+'ms');for(const h of r)console.log('  ',h.label,'|',h.area,h.at.ok?'':'?'+h.at.close,'|',A.near(h.at,h.area).slice(0,2).map(n=>T.stops[n.stop].n+' '+n.walk/60).join(', '),'|',h.v,Math.round(A.length(h.s)))}process.exit()}
const s=JSON.parse(fs.readFileSync('addresses/sample.json')),err=[],bad=[],miss=[];let t=Date.now(),k=0;
const part=+process.argv[2]||0;
for(const [n,st,z,y,x,a] of s.filter((_,i)=>i%4===part)){const h=A.search(`${n} ${st}, ${a} ${z||''}`,3)[0];k++;if(!h){miss.push([n,st,z,a].join(' '));continue}const e=A_.metres(h.at.y,h.at.x,y,x);err.push(e);if(e>150)bad.push(Math.round(e)+' '+[n,st,z,a].join(' ')+' -> '+h.label+' '+h.area)}
err.sort((a,b)=>a-b);console.log(k,'tested',Date.now()-t,'ms; missing',miss.length,'median',err[err.length>>1]|0,'95%',err[err.length*.95|0]|0,'99%',err[err.length*.99|0]|0,'over150',bad.length);console.log(miss.slice(0,12),bad.slice(0,14));
