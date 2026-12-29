// Log in on the front page, and the page that describes each feature. node serve.js first, then node ui20.js : every language and width in one go
const { chromium } = require('playwright'), fs = require('fs'), Lang = require('../docs/i18n.js'); fs.mkdirSync('./K', { recursive: true });
(async () => {
  let bad = 0; const ok = (n, v, x = '') => { if (!v) { bad++; console.log('FAIL', n, x); } }, b = await chromium.launch({ channel: 'chrome', args: ['--no-sandbox'] });
  const one = async (lang, W, dark) => {
    const c = await b.newContext({ viewport: { width: W, height: 844 }, deviceScaleFactor: 1.5, colorScheme: dark ? 'dark' : 'light', timezoneId: 'America/New_York' }), t = lang + ' ' + W + ': ';
    let conf = { url: 'https://n-indicator.crunckcode.workers.dev', accounts: true, feedback: true, trips: true };
    await c.addInitScript(l => localStorage.setItem('ni-lang', JSON.stringify(l)), lang);
    await c.route('**/server.json', r => r.fulfill({ contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify(conf) }));
    await c.route(/api-endpoint|gbfs|panynj|connexionz|workers\.dev/, r => r.abort());
    const p = await c.newPage(); p.setDefaultTimeout(9000); p.on('pageerror', e => ok(t + 'page error', 0, e.stack));
    const go = async () => { await p.goto('http://localhost:8124/index.html'); await p.waitForSelector('.hero,.tr', { timeout: 20000 }); await p.waitForTimeout(900); };
    const see = async (n, sel) => {
      const o = await p.evaluate(sel => {
        const o = []; if (document.documentElement.scrollWidth > innerWidth) o.push('page');
        for (const e of document.querySelectorAll(sel)) { if (!e.offsetWidth) continue; const r = e.getBoundingClientRect(); if (r.right > innerWidth + 1 || r.left < -1 || e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).display !== 'inline') o.push(e.textContent.slice(0, 40)); }
        return o;
      }, sel);
      ok(t + 'fits: ' + n, !o.length, o.join('; '));
    };
    // Every text must have a row in i18n.js. In Hindi each must then hold a Hindi letter
    const english = async sel => {
      if (lang === 'en') return; Lang.now = lang; Lang.build(); const same = x => lang === 'hi' ? !/[\u0900-\u097f]/.test(x) : Lang.exact.has(x) && Lang.exact.get(x) !== x;
      const l = await p.$$eval(sel, l => l.flatMap(e => { const o = [], w = document.createTreeWalker(e, NodeFilter.SHOW_TEXT); while (w.nextNode()) if (!w.currentNode.parentElement.closest('[data-raw],script,style')) o.push(w.currentNode.data.trim()); return o; }));
      const left = l.filter(x => x && same(x)); ok(t + 'left in English', !left.length, left.join(' / '));
    };
    await go(); await p.waitForSelector('#hello [data-ac=open]').catch(() => {}); ok(t + 'offered on the front page', await p.isVisible('#hello [data-ac=open]')); ok(t + 'trains show without an account', await p.isVisible('.hero')); await see('front', 'header *,#hello *'); await english('#hello'); await p.screenshot({ path: './K/f_' + lang + W + '.png' });
    await p.click('[data-ac=later]'); ok(t + 'not now hides it', !(await p.isVisible('.hi'))); await go(); ok(t + 'and it stays hidden', !(await p.isVisible('.hi')) && await p.isVisible('#me'));
    await p.click('#me'); await p.waitForTimeout(500); ok(t + 'the round button leads to the log in page', await p.isVisible('#lg-g')); await p.click('#lg-x'); await p.evaluate(() => { location.hash = 'more'; }); await p.waitForTimeout(400);
    await see('more', '.tour *'); await english('.tour'); await p.click('.tour a'); await p.waitForURL('**/features.html'); await p.waitForTimeout(400); await see('features', 'main *,header *'); await english('main');
    const n = await p.locator('li:visible').count(); ok(t + 'features', n === 33, n); await p.screenshot({ path: './K/g_' + lang + W + '.png', fullPage: true });
    await p.goBack(); await p.waitForSelector('#v-more:not([hidden])', { timeout: 20000 });
    await p.evaluate(() => localStorage.setItem('ni-acct', JSON.stringify({ token: 'x', id: 1, name: 'Émile Rider', email: 'a@example.com', rev: 1 }))); await go();
    ok(t + 'signed in: a letter, no offer', !(await p.isVisible('.hi')) && await p.$eval('#me', e => e.innerText) === 'É'); await see('signed in', 'header *');
    conf = { url: '' }; await go(); ok(t + 'all off without a server', !(await p.isVisible('#me')) && !(await p.isVisible('.hi')));
    await p.goto('http://localhost:8124/features.html'); await p.waitForTimeout(400); ok(t + 'features not offered while off', await p.locator('li:visible').count() === 29); await c.close();
  };
  await Promise.all([['en', 390], ['es', 320], ['hi', 360, true], ['es', 1280], ['zh', 390]].map(x => one(...x).catch(e => ok(x + ' stopped', 0, e.stack))));
  console.log('bad', bad); await b.close(); process.exit(bad ? 1 : 0);
})();
