// Armory: list, detail, 3D preview, equip + attachments (locked / unlocked), screenshots.
import puppeteer from 'puppeteer-core';
const b = await puppeteer.launch({executablePath:'/usr/bin/google-chrome',headless:'new',protocolTimeout:600000,args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const p = await b.newPage(); await p.setViewport({width:1366,height:860});
const errs = []; p.on('pageerror', e => errs.push(e.message + ' ' + (e.stack || '').split('\n')[1])); p.on('console', m => { if (m.type() === 'error') errs.push('console: ' + m.text()); });
await p.goto('http://localhost:8123/index.html?test&nopreview', {waitUntil:'load'});
await p.evaluate(() => { localStorage.removeItem('hoptown.profile'); });
await p.reload({ waitUntil: 'load' });
await p.evaluate(() => { const d = JSON.parse(localStorage.getItem('hoptown.profile')); d.xp = 14000; d.gunKills = { burst: 42, rifle: 8 }; localStorage.setItem('hoptown.profile', JSON.stringify(d)); });
await p.reload({ waitUntil: 'load' });
const wait = (ms) => new Promise(r => setTimeout(r, ms));
await p.evaluate(() => document.querySelector('.navb[data-screen="armory"]').click());
await wait(900);
await p.screenshot({ path: 'test/shots/armory1.png' });
const r = await p.evaluate(async () => {
  const w = (ms) => new Promise(r => setTimeout(r, ms));
  const out = {};
  out.rows = document.querySelectorAll('.ar-row').length; out.locked = document.querySelectorAll('.ar-row.locked').length;
  document.querySelector('[data-arm-sel="burst"]').click(); await w(400);
  out.title = document.querySelector('.ad-top h2').textContent;
  out.attUnlocked = document.querySelectorAll('.att[data-att]').length; out.attLocked = document.querySelectorAll('.att.locked').length;
  document.querySelector('[data-arm-equip="burst"]').click(); await w(200);
  out.loSum = document.getElementById('lo-sum').textContent;
  for (const id of ['supp', 'ext']) { const b = document.querySelector(`.att[data-att="${id}"]`); if (b) { b.click(); await w(250); } }
  out.att = JSON.parse(localStorage.getItem('hoptown.profile')).equip.att;
  out.onCount = document.querySelectorAll('.att.on').length;
  out.canvas = !!document.querySelector('#ar-prev-slot canvas');
  // locked attachment can't be equipped
  const lk = document.querySelector('.att.locked'); if (lk) lk.click(); await w(100);
  out.attAfterLocked = JSON.parse(localStorage.getItem('hoptown.profile')).equip.att;
  return out;
});
await wait(500);
await p.screenshot({ path: 'test/shots/armory2.png' });
// the game sees the attachments
const g = await p.evaluate(async () => {
  document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
  document.getElementById('bots').value = 0;
  await window.__start('offline');
  const g = window.__hoptown.game; const L = g.local;
  while (g.match.phase !== 'play') await new Promise(r => setTimeout(r, 50));
  return { weapon: L.weapon, mag: L.mag[L.weapon], W: { mag: g.W(L).mag, supp: !!g.W(L).suppressed, att: g.W(L).att } };
});
console.log(JSON.stringify(r)); console.log(JSON.stringify(g));
console.log('ERR', errs.slice(0, 6));
await b.close();
