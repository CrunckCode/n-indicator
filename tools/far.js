const T_=require('../docs/router.js'),A_=require('../docs/addr.js'),fs=require('fs');
const T=new T_(JSON.parse(fs.readFileSync('../docs/timetable.json'))),A=new A_(JSON.parse(fs.readFileSync('../docs/addresses.json')),T);
const c={};let bad=0;JSON.parse(fs.readFileSync('addr/sample.json')).filter((_,i)=>i%8===0).forEach(([n,st,z,y,x,a])=>{const h=A.search(`${n} ${st}, ${a} ${z||''}`,1)[0];if(!h)return;const near=A.near(h.at,h.area),w=near[0].walk/60;const b=Math.min(...Object.values(T.stops).map(s=>A_.metres(y,x,s.y,s.x)));if(near[0].m-b>250)bad++;const k=h.area;(c[k]||=[0,0,0,0]);c[k][w<=10?0:w<=20?1:w<=40?2:3]++});
console.log('area: <=10 <=20 <=40 more');console.log(c,'nearest differs (water between)',bad);
