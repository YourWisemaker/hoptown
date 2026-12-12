// Home settings card keeps one height across tabs; the pause menu opens the same settings & controls.
import puppeteer from 'puppeteer-core';
const b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', protocolTimeout: 600000, args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const p = await b.newPage(); await p.setViewport({ width: 1366, height: 768 });
const errs = []; p.on('pageerror', e => errs.push(e.message));
await p.goto('http://localhost:8123/index.html?test&nopreview', { waitUntil: 'load' });
const c = {};
const home = await p.evaluate(async () => {
  const m = document.getElementById('menu'), sec = document.getElementById('settings-home');
  m.scrollTop = m.scrollHeight;
  const r = { s0: m.scrollHeight, top0: m.scrollTop, h0: sec.offsetHeight };
  document.querySelector('.tab[data-tab="settings"]').click(); await new Promise(r => setTimeout(r, 50));
  r.s1 = m.scrollHeight; r.top1 = m.scrollTop; r.h1 = sec.offsetHeight;
  document.querySelector('.tab[data-tab="controls"]').click(); await new Promise(r => setTimeout(r, 50));
  r.h2 = sec.offsetHeight;
  // hidden tab can't be clicked
  r.hiddenTabInert = document.elementFromPoint(...(() => { const e = document.getElementById('sens'); const q = e.getBoundingClientRect(); return [q.x + 5, q.y + 5]; })()) !== document.getElementById('sens');
  return r;
});
await p.evaluate(() => { const m = document.getElementById('menu'); m.scrollTop = m.scrollHeight; });
await p.screenshot({ path: 'test/shots/home-settings.png' });
c.sameHeight = home.h0 === home.h1 && home.h1 === home.h2;
c.noScrollJump = home.s0 === home.s1 && home.top0 === home.top1;
c.hiddenTabInert = home.hiddenTabInert;
// in a match: pause -> settings & controls
await p.evaluate(async () => {
  HTMLCanvasElement.prototype.requestPointerLock = function () { return Promise.resolve(); };   // headless would grant it mid-test and close the pause menu
  await window.__start('offline');
  const g = window.__hoptown.game; g.helpShown = false; g.helpUntil = Infinity;
  document.getElementById('pause').style.display = 'flex';
  document.getElementById('pause-settings').click();
});
await new Promise(r => setTimeout(r, 400));
const ps = await p.evaluate(async () => {
  const g = window.__hoptown.game, r = {};
  r.moved = document.getElementById('pause-settings-slot').contains(document.getElementById('settings-wrap'));
  r.colsHidden = document.querySelector('.pause-cols').hidden;
  r.settingsTab = document.getElementById('tab-settings').classList.contains('on');
  const s = document.getElementById('sens'); s.value = 2.5; s.dispatchEvent(new Event('input'));
  r.sensLive = g.settings.sens === 2.5 && document.getElementById('sens-val').textContent === '2.50';
  const f = document.getElementById('showfps'); f.click(); r.fpsShown = document.getElementById('fps').style.display === '';
  const fov = document.getElementById('fov'); fov.value = 95; fov.dispatchEvent(new Event('input')); r.fovLive = g.settings.fov === 95;
  return r;
});
await p.screenshot({ path: 'test/shots/pause-settings.png' });
const pc = await p.evaluate(async () => {
  const r = {};
  document.querySelector('.tab[data-tab="controls"]').click();
  document.querySelector('#binds .kb[data-id]').click();
  r.waiting = !!document.querySelector('#binds .kb.wait');
  document.body.dispatchEvent(new KeyboardEvent('keydown', { code: 'Escape', key: 'Escape', bubbles: true, cancelable: true }));
  r.escCancelsBindOnly = !document.querySelector('#binds .kb.wait') && !document.getElementById('pause-sub').hidden;
  document.body.dispatchEvent(new KeyboardEvent('keydown', { code: 'Escape', key: 'Escape', bubbles: true, cancelable: true }));
  r.escBack = document.getElementById('pause-sub').hidden && !document.querySelector('.pause-cols').hidden;
  r.returnedHome = document.getElementById('settings-home').contains(document.getElementById('settings-wrap'));
  document.getElementById('pause-settings').click();
  document.getElementById('resume').click();
  r.resumeRestores = document.getElementById('settings-home').contains(document.getElementById('settings-wrap')) && document.getElementById('pause-sub').hidden;
  return r;
});
await p.evaluate(() => { document.getElementById('pause').style.display = 'flex'; document.getElementById('pause-settings').click(); document.querySelector('.tab[data-tab="controls"]').click(); });
await new Promise(r => setTimeout(r, 300));
await p.screenshot({ path: 'test/shots/pause-controls.png' });
Object.assign(c, ps, pc);
// reset the test's setting changes
await p.evaluate(() => { localStorage.removeItem('hoptown.sens'); });
console.log(JSON.stringify(home)); console.log(JSON.stringify(c), Object.values(c).every(Boolean) ? 'PASS' : 'FAIL');
console.log('ERR', errs.slice(0, 5));
await b.close();
