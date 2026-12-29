// Pictures of every main screen: node look.js <folder> [light|dark] [width] [lang] [text size]
const {chromium}=require('playwright'),fs=require('fs');(async()=>{const [dir='L',mode='light',w=390,lang='en',size='']=process.argv.slice(2);fs.mkdirSync(dir,{recursive:true});
const b=await chromium.launch({channel:'chrome',args:['--no-sandbox']}),er=[];
const open=async(n,go,o={})=>{o.keep={later:true,...o.keep};const c=await b.newContext({viewport:{width:+w,height:+w>700?900:844},deviceScaleFactor:1,hasTouch:true,isMobile:+w<700,colorScheme:mode,timezoneId:'America/New_York',geolocation:{latitude:40.7527,longitude:-73.9772},permissions:['geolocation'],userAgent:o.web?undefined:'Mozilla/5.0 (Linux; Android 14) NIndicatorApp/1.0'}),p=await c.newPage();
p.on('pageerror',e=>er.push(n+' '+e.message));await p.addInitScript(([l,s,k])=>{const k_=(a,v)=>localStorage.getItem('ni-'+a)??localStorage.setItem('ni-'+a,JSON.stringify(v));k_('lang',l);if(s)k_('size',s);for(const a in k)k_(a,k[a])},[lang,size,o.keep||{}]);
await p.clock.install({time:new Date('2026-12-28T17:10:00Z')});await p.route('**workers.dev**',r=>r.fulfill({json:{list:[]}}));await p.route('**/server.json',r=>r.fulfill({json:{url:'https://n-indicator.crunckcode.workers.dev',accounts:true,feedback:true,trips:true}}));await p.route('**/live/**',r=>r.abort());
try{await p.goto('http://localhost:8124/index.html');await p.waitForSelector('.hero');await p.waitForTimeout(700);const s=async(t,full)=>{await p.waitForTimeout(350);await p.screenshot({path:`${dir}/${t}.png`})};await go(p,s)}catch(e){er.push(n+' '+e.message.split('\n')[0])}await c.close()};
const trip={trip:['PHAR','127','PHAR','','Times Square',null,null,null,'rail']};
await Promise.all([
open('home',async(p,s)=>{await s('01-first');await p.evaluate(()=>document.querySelector('main').scrollTo(0,700));await s('02-first-low')}),
open('find',async(p,s)=>{await p.click('#to');await s('03-pick');await p.fill('#q','times squ');await s('04-find');await p.click('#sb .res[data-p]');await s('05-trip');await p.click('.hero');await s('06-steps');await p.evaluate(()=>document.querySelector('#sb').scrollTo(0,600));await s('07-steps-low');await p.click('[data-map]');await p.waitForSelector('#hl');await s('08-route-map')}),
open('board',async(p,s)=>{await p.click('#nav a[href="#stations"]');await s('09-board');await p.click('[data-seg=bus]');await p.waitForTimeout(900);await s('10-bus');await p.click('[data-seg=bike]');await p.waitForTimeout(900);await s('11-bike')}),
open('map',async(p,s)=>{await p.click('#nav a[href="#map"]');await p.waitForTimeout(700);await s('12-map')}),
open('more',async(p,s)=>{await p.click('#nav a[href="#more"]');await p.evaluate(()=>document.querySelectorAll('#hub details').forEach(d=>{d.removeAttribute('name');d.open=true}));for(let i=0;i<2;i++){await p.evaluate(i=>document.querySelector('main').scrollTo(0,i*680),i);await s('13-more-'+i)}}),
...['set','pl','fare','taxi','help','about'].map(k=>open(k,async(p,s)=>{await p.click('#nav a[href="#more"]');await p.evaluate(()=>document.querySelectorAll('#hub details').forEach(d=>{d.removeAttribute('name');d.open=true}));await p.click(`[data-to=h-${k}]`);await s('17-'+k)})),
open('alerts',async(p,s)=>{await p.click('[data-act=alerts]');await s('14-alerts')}),
open('lost',async(p,s)=>{await p.click('#lost');await p.waitForTimeout(1500);await s('15-lost')}),
open('login',async(p,s)=>{await p.click('#me');await s('18-login')}),
open('offer',async(p,s)=>{await s('00-offer')},{keep:{later:false}}),
open('later',async(p,s)=>{await p.click('#later');await s('16-later')}),
...['new','usual','works','air','night','meet','wc','week','under','onway','feedback'].map(k=>open(k,async(p,s)=>{await p.click('#nav a[href="#more"]');await p.evaluate(()=>document.querySelectorAll('#hub details').forEach(d=>{d.removeAttribute('name');d.open=true}));await p.click(`[data-pa=${k}]`);await p.waitForTimeout(700);await s('20-'+k)})),
]);console.log('errors',er);await b.close()})();
