const {chromium}=require('playwright');(async()=>{const b=await chromium.launch({channel:'chrome',args:['--no-sandbox']});let bad=0;
for(const [w,h,d] of [[384,832,3.75],[412,891,3.5]])for(const dark of [false,true]){const c=await b.newContext({viewport:{width:w,height:h-72},deviceScaleFactor:1.5,hasTouch:true,isMobile:true,colorScheme:dark?'dark':'light',timezoneId:'America/New_York'});
await c.addInitScript(()=>{window.L=[];window.Phone={samsung:()=>true,canNotify:()=>true,look:v=>L.push(v),alarm(){},cancel(){},settings:()=>L.push('settings'),share(){}}});
const p=await c.newPage();p.on('pageerror',e=>{bad++;console.log('ERR',e.message)});const ok=(n,v)=>{if(!v){bad++;console.log('BAD',w,dark,n)}};
await p.goto('http://localhost:8124/index.html');await p.waitForSelector('.hero');ok('look at start',await p.evaluate(()=>L[0]===''));ok('nothing to close',await p.evaluate(()=>closePanel()===false));
await p.click('[data-act=alerts]');await p.waitForTimeout(300);ok('note',(await p.textContent('#sheet')).includes('Unrestricted'));if(w===384)await p.screenshot({path:`./P_${dark?'d':'l'}_alerts.png`});
await p.click('#sheet .fine [data-al=settings]');ok('settings',await p.evaluate(()=>L.includes('settings')));
ok('closes',await p.evaluate(()=>closePanel()===true&&!document.querySelector('#sheet').open));await p.click('.hero');await p.waitForTimeout(200);ok('steps close',await p.evaluate(()=>closePanel()));
await p.click('#nav a[href="#map"]');await p.waitForTimeout(500);if(w===384)await p.screenshot({path:`./P_${dark?'d':'l'}_map.png`});
await p.click('#nav a[href="#more"]');await p.evaluate(()=>document.querySelectorAll('#hub details').forEach(d=>{d.removeAttribute('name');d.open=true}));await p.click('[data-to=h-set]');await p.selectOption('#theme','dark');ok('look',await p.evaluate(()=>L[L.length-1]==='dark'));
ok('width',await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));await c.close();}
console.log('bad',bad);await b.close()})()
