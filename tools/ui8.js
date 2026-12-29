const {chromium}=require('playwright');(async()=>{const b=await chromium.launch({channel:'chrome',args:['--no-sandbox']});
const c=await b.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:true}),p=await c.newPage(),er=[];p.on('pageerror',e=>er.push(e.message));const U='http://localhost:8124/index.html',ok=(n,v)=>console.log(v?'ok  ':'FAIL',n),txt=s=>p.$eval(s,e=>e.innerText);
await p.clock.install({time:new Date('2026-12-29T14:00:00Z')});await p.goto(U);await p.waitForSelector('.hero');
const go=async(e,q,i=0)=>{await p.click('#'+e);await p.fill('#q',q);await p.waitForSelector('[data-at]');await p.click(`[data-at="${i}"]`);await p.waitForTimeout(200)};
await go('to','wall street');ok('street only',/Wall Street/.test(await txt('#to'))&&/Get off at/.test(await txt('.door')));
await p.click('.door summary');await p.click('.near:nth-of-type(2)');await p.waitForTimeout(150);ok('pick other station, list stays open',await p.$eval('.door details',d=>d.open));console.log('    ',(await txt('.door p')),'|',(await txt('.hero')).replace(/\n/g,' '));
await p.click('.hero');console.log('    ',(await txt('#sb')).replace(/\n+/g,' / '));await p.click('#close');
await p.click('#save');await p.reload();await p.waitForSelector('.door');ok('address kept after reopening',/Wall Street/.test(await txt('#to')));ok('saved trip chip',/Wall Street/.test(await txt('#trips')));
await p.click('#trips button:nth-child(2)');await p.waitForTimeout(150);ok('address card gone on a station trip',!(await p.$('.door')));await p.click('#trips button:nth-child(1)');await p.waitForSelector('.door');ok('saved address trip opens',1);
await p.click('#to');ok('used address offered',/Addresses you used/.test(await txt('#sb')));await p.click('#close');
await p.click('#later');await p.fill('#time','02:30');await p.waitForTimeout(200);console.log('     2:30 am:',(await txt('.hero')).replace(/\n/g,' '));
await p.fill('#day','2027-01-01');await p.waitForTimeout(200);ok('holiday note',/Public holiday/.test(await txt('#note')));await p.fill('#day','2027-05-15');await p.fill('#time','23:50');await p.waitForTimeout(200);console.log('     last day:',(await txt('#list')).slice(0,120).replace(/\n/g,' '));
await p.click('#now');for(const q of ['asdfghjk','<b>x</b>','   ','-','1','#','999999 broadway','11 wall street new york ny 10005 usa','😀',"o'hara",'5th avenue & 34th street']){await p.click('#to');await p.fill('#q',q);await p.waitForTimeout(60);console.log('     search',JSON.stringify(q),'->',(await txt('#sb')).slice(0,90).replace(/\n/g,' / '));await p.click('#close')}
await go('from','20 wall street');await go('to','30 broad street');console.log('     near each other:',(await txt('#list')).slice(0,200).replace(/\n+/g,' '));await p.click('#nav a[href="#map"]');await p.waitForTimeout(400);await p.click('#nav a[href="#trains"]');
await go('from','500 grand street manhattan');await go('to','250 grand street manhattan');console.log('     walkable:',(await txt('.door')).slice(0,160).replace(/\n+/g,' '));
await p.click('#nav a[href="#more"]');await p.evaluate(()=>document.querySelectorAll('#hub details').forEach(d=>{d.removeAttribute('name');d.open=true}));await p.click('[data-to=h-pl]');await p.click('#places button');await p.waitForSelector('.hero');ok('famous place clears address',!/Grand Street/.test(await txt('#to')));
console.log('errors',er);
// offline, first visit then no network
const o=await (await b.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:true,serviceWorkers:'allow'})).newPage();
await b.close()})().catch(e=>{console.log(e.message);process.exit(1)})
