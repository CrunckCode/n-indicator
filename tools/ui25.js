// The search in the header and the Menu: every feature opens from it, words in each language, stations, addresses, mistakes. node serve.js first, then node ui25.js
const { chromium } = require('playwright'), F = require('../docs/find.js');
(async () => {
  let bad = 0; const ok = (n, v, x = '') => { if (!v) { bad++; console.log('FAIL', n, x); } }, b = await chromium.launch({ channel: 'chrome', args: ['--no-sandbox'] });
  const mk = async (lang, W, size, dark, app = true) => {
    const c = await b.newContext({ viewport: { width: W, height: 800 }, hasTouch: true, isMobile: W < 700, colorScheme: dark ? 'dark' : 'light', timezoneId: 'America/New_York', geolocation: { latitude: 40.7527, longitude: -73.9772 }, permissions: ['geolocation'], userAgent: app ? 'Mozilla/5.0 (Linux; Android 14) NIndicatorApp/1.0' : undefined }), t = `${lang} ${W} ${size}: `;
    await c.addInitScript(([l, s]) => { if (location.protocol !== 'http:') return; localStorage.setItem('ni-lang', JSON.stringify(l)); if (s) localStorage.setItem('ni-size', JSON.stringify(s)); }, [lang, size]);
    await c.route('**/server.json', r => r.fulfill({ headers: { 'access-control-allow-origin': '*' }, json: { url: 'https://n-indicator.crunckcode.workers.dev', accounts: true, feedback: true, trips: true } })); await c.route(/api-endpoint|gbfs|panynj|connexionz|workers\.dev|\/live\/|raw\.github/, r => r.abort());
    const p = await c.newPage(); p.setDefaultTimeout(8000); p.on('pageerror', e => ok(t + 'page error', 0, e.stack)); await p.clock.install({ time: new Date('2026-12-28T17:10:00Z') });
    p.go = async (h = '') => { await p.goto('about:blank'); await p.goto('http://localhost:8124/index.html' + h); await p.waitForFunction(() => document.querySelector('.hero') || document.querySelector('.menu')?.offsetWidth); await p.waitForTimeout(700); };
    p.fits = async n => { const o = await p.evaluate(() => { const o = []; if (document.documentElement.scrollWidth > innerWidth) o.push('page'); for (const e of document.querySelectorAll('header>*,#hub *,#sheet[open] *')) { if (!e.offsetWidth || e.closest('svg,.vh')) continue; const r = e.getBoundingClientRect(); if (r.right > innerWidth + 1 || r.left < -1 || (/^(BUTTON|B|A)$/.test(e.tagName) && getComputedStyle(e).display !== 'inline' && e.scrollWidth > e.clientWidth + 1)) o.push(e.tagName + ' ' + e.textContent.slice(0, 30)); } return o; }); ok(t + 'fits: ' + n, !o.length, o.join('; ')); };
    return p;
  };
  // Each language, width, look and text size
  const look = async (lang, W, size, dark) => {
    const p = await mk(lang, W, size, dark), t = `${lang} ${W} ${size}: `, first = async q => { await p.fill('#q', q); await p.waitForTimeout(250); return p.$eval('#sb .res,#sb .msg', e => e.dataset.f || e.dataset.p || (e.dataset.at ? 'at' : 'none')); };
    await p.go(); await p.fits('front'); await p.click('#seek'); await p.fits('empty search'); ok(t + 'the box is ready', await p.evaluate(() => document.activeElement.id === 'q'));
    for (const [n, k] of [[0, 'wc'], [1, 'air'], [2, 'step'], [3, 'last'], [4, 'fare'], [5, 'look']]) { await p.fill('#q', ''); await p.locator('[data-try]').nth(n).click(); ok(t + 'example ' + n, await p.$eval('#sb .res', e => e.dataset.f) === k); }
    for (const [q, k] of [['washroom', 'wc'], ['baño', 'wc'], ['shauchalay', 'wc'], ['शौचालय', 'wc'], ['厕所在哪', 'wc'], ['airprot', 'air'], ['times square', '127'], ['11 wall street', 'at'], ['zzqqx', 'none']]) { const g = await first(q); ok(t + q, k === '127' ? /^\w+$/.test(g) && !F.list.some(f => f.k === g) : g === k, g); await p.fits(q); }
    if (lang !== 'en') { await p.fill('#q', 'account'); const l = await p.$$eval('#sb .ft b,#sb .ft small,#sb .grp', l => l.map(e => e.textContent)); ok(t + 'left in English', !l.some(x => /\b(the|your|and|this|home|log)\b/i.test(x)), l.join(' / ')); }
    await p.click('#close'); await p.click('#nav a[href="#more"]'); await p.fits('menu'); for (const s of await p.$$('#hub summary')) { await s.click(); await p.waitForTimeout(80); await p.fits('group'); } ok(t + 'one group open at a time', await p.locator('#hub details[open]').count() === 1); await p.context().close();
  };
  // Every feature: type its name, tap it, and something of its own must be on the screen
  const every = async (app, part) => {
    const p = await mk('en', 390, '', false, app), t = app ? 'app ' : 'web ', got = {};
    const want = { wc: '#sheet[open]', lost: '#lo', wrong: '#wr', stop: '#sh', guide: '#gd', air: '#sheet[open]', usual: '.dys', works: '#sheet[open]', night: '#sheet[open]', meet: '.mt', pl: '#places button', onway: '#sheet[open]', under: '#ug', fare: '#fares div', week: '#sheet[open]', taxi: '#taxi', new: '#newon', alerts: '#atrain', last: '#atrain', step: '#step.flash', save: '#save.flash', share: '#v-trains', time: '#time.flash', late: '.step', stn: '#board .tr', bus: '[data-seg=bus][aria-pressed=true]', bike: '[data-seg=bike][aria-pressed=true]', ferry: '#sb .res[data-p]', map: '#map svg', addr: '#q', report: '#board .rep[open]', homeset: '#q', workset: '#q', lang: '#lang.flash', look: '#theme.flash', size: '#size.flash', voice: '#voice.flash', set: '#theme', acct: '#lg-g', help: '#help a', widget: '#sheet[open]', install: '#install', feedback: '#ftext', all: 'h1', about: '#about' };
    for (const f of F.list.filter((_, i) => i % 4 === part)) {
      if (f.k === (app ? 'install' : 'widget')) continue; await p.go(F.list.indexOf(f) % 2 ? '#more' : ''); await p.click(F.list.indexOf(f) % 2 ? '#seek2' : '#seek'); await p.fill('#q', f.t);
      const r = p.locator(`#sb [data-f="${f.k}"]`); if (!await r.count()) { ok(t + f.k + ' is found by its name', 0); continue; } await r.first().click();
      ok(t + f.k + ' opens', await p.waitForSelector(want[f.k], { state: ['about'].includes(f.k) ? 'attached' : 'visible' }).then(() => true, () => false));
    }
    if (!part) {
      await p.go('#more'); await p.click('#seek2'); await p.fill('#q', 'grand central'); await p.click('#sb .res[data-p]'); await p.click('[data-h=to]'); await p.waitForSelector('.hero'); ok(t + 'a station: trains to it', /Grand Central/.test(await p.innerText('#to')));
      await p.click('#seek'); await p.fill('#q', 'canal st'); await p.click('#sb .res[data-p]'); await p.click('[data-h=stn]'); await p.waitForSelector('#board .tr'); ok(t + 'a station: its next trains', /Canal/.test(await p.innerText('#stn')));
      await p.click('#seek'); await p.fill('#q', '11 wall street'); await p.click('#sb .res[data-at]'); await p.waitForSelector('.hero'); ok(t + 'an address', /Wall/.test(await p.innerText('#to')));
      await p.click('#seek'); await p.fill('#q', 'zzqqx'); await p.click('[data-ask]'); ok(t + 'asking for it', await p.inputValue('#ftext') === 'zzqqx'); await p.click('#close'); await p.click('#from'); ok(t + 'the station box is the old one', /Station/.test(await p.getAttribute('#q', 'placeholder'))); await p.click('#close');
      await p.go(); await p.click('#seek'); ok(t + 'used lately', await p.locator('#sb .ft').count() > 0);
    }
    await p.context().close();
  };
  await Promise.all([...[['en', 390, ''], ['es', 320, '2'], ['hi', 360, '1', true], ['zh', 412, '', true], ['es', 1100, '']].map(x => look(...x)), ...[0, 1, 2, 3].map(n => every(n % 2 === 0, n)), ...[0, 1, 2, 3].map(n => every(n % 2 === 1, n))].map(x => x.catch(e => ok('stopped', 0, e.stack))));
  console.log('bad', bad); await b.close(); process.exit(bad ? 1 : 0);
})();
