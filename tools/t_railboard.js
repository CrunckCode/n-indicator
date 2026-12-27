const fs=require('fs'),R0=require('../docs/router.js'),T=new R0(JSON.parse(fs.readFileSync('../docs/timetable.json'))),R=JSON.parse(fs.readFileSync('railraw.json'));
let n=0,g0=0,bad=[],miss=new Set;const lo=5*3600,hi=86400;for(const d in R){const day=d.replace(/(....)(..)(..)/,'$1-$2-$3');for(const s of Object.values(T.stops)){if(['sub','path'].includes(s.s))continue;
const w=(R[d][s.id]||[]).filter(x=>x>=lo&&x<hi).sort((a,b)=>a-b),g=T.board(day,s.c,lo,hi-lo).filter(x=>x.from===s.id&&x.dep<86400).map(x=>x.dep).sort((a,b)=>a-b);n+=w.length;g0+=g.length;if(w.join()!==g.join())bad.push([day,s.id,s.n,s.s,w.length,g.length])}
for(const k in R[d])if(!T.stops[k])miss.add(k)}
const by={};bad.forEach(b=>by[b[0]+' '+b[3]]=(by[b[0]+' '+b[3]]||0)+1);console.log('compared',n,'app',g0,'bad',bad.length,by,bad.slice(0,14),'unknown stops',[...miss].join());
