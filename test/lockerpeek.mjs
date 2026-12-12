import puppeteer from 'puppeteer-core';
const b = await puppeteer.launch({executablePath:'/usr/bin/google-chrome',headless:'new',args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const p = await b.newPage(); await p.setViewport({width:1366,height:820});
const errs=[]; p.on('pageerror', e => errs.push(e.message));
await p.goto('http://localhost:8123/index.html?test&nopreview', {waitUntil:'load'});
await p.evaluate(() => localStorage.removeItem('hoptown.profile')); await p.reload({waitUntil:'load'});
const r = await p.evaluate(async () => {
  const w = (ms) => new Promise(r => setTimeout(r, ms));
  document.querySelector('.navb[data-screen="locker"]').click(); await w(600);
  const free = [...document.querySelectorAll('.lk-card[data-eq="skin"]:not(.locked)')].map(c => c.dataset.id);
  document.querySelector('.lk-card[data-id="inferno"]').click(); await w(600);
  const cap = document.querySelector('.lk-cap').innerText.replace(/\s+/g, ' ');
  const eq = JSON.parse(localStorage.getItem('hoptown.profile')).equip.skin;
  return { free, cap, eq };
});
await p.screenshot({ path: 'test/shots/locker_peek.png', clip: { x: 0, y: 0, width: 900, height: 700 } });
console.log(JSON.stringify(r), errs);
await b.close();
