// Step-free routing: no trip may board, change or leave at a platform that is not step-free
const fs=require('fs'),R=require('../docs/router.js'),T=new R(JSON.parse(fs.readFileSync('../docs/timetable.json'))),A=JSON.parse(fs.readFileSync('../docs/acc.json')).ok;let seed=+process.argv[2]||7;const rnd=n=>(seed=(seed*1103515245+12345)&0x7fffffff)%n;
const all=Object.values(T.places),ok=all.filter(p=>p.sys!=='fry'&&p.stops.some(s=>A[s]));let n=0,none=[],bad=0,longer=0;
const good=(s,L)=>A[s]===1||A[s]===(L.d===0?'N':'S');
for(let i=0;i<700;i++){const city=i<450,pool=city?ok.filter(p=>p.sys==='sub'||p.sys==='path'):ok,a=pool[rnd(pool.length)],b=pool[rnd(pool.length)];if(a===b)continue;const t=[28800,43200,64800,79200][rnd(4)],d=['2026-12-29','2027-01-02','2027-01-03'][rnd(3)];
 R.step=null;const free=T.plan(d,a.id,b.id,t);R.step=A;const j=T.plan(d,a.id,b.id,t),q=T.shortest(d,a.id,b.id,t),l=T.journeys(d,a.id,b.id,t,4);n++;
 if(!j){none.push(a.name+'>'+b.name);continue}if(free&&j.arr<free.arr-1&&j.trains>=free.trains){}if(free&&j.arr>free.arr+60)longer++;
 for(const x of [j,q,...l])if(x)for(const g of x.legs)if(g.trip&&(!good(g.from,g.L)||!good(g.to,g.L))){bad++;console.log('BAD',a.name,b.name,g.from,g.to)}}
console.log({trips:n,bad,longer,none:none.length},none.slice(0,30));
