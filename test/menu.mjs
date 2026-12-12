// menu pages: locker (3D preview), armory, profile; screenshots + no errors
import puppeteer from 'puppeteer-core';
const b = await puppeteer.launch({executablePath:'/usr/bin/google-chrome',headless:'new',protocolTimeout:600000,args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const p = await b.newPage(); await p.setViewport({width:1366,height:820});
const errs = []; p.on('pageerror', e => errs.push(e.message + ' ' + (e.stack || '').split('\n')[1])); p.on('console', m => { if (m.type() === 'error') errs.push('console: ' + m.text()); });
await p.goto('http://localhost:8123/index.html?test&nopreview', {waitUntil:'load'});
const seed = process.argv[2] === 'rich';
if (seed) await p.evaluate(() => { const d = JSON.parse(localStorage.getItem('hoptown.profile')); d.xp = 26000; d.stats.kills = 140; d.stats.headshots = 60; d.stats.airKills = 30; d.stats.bestStreak = 8; d.ach = { first_blood: 1, headhunter: 1, air_ace: 1, untouchable: 1 }; localStorage.setItem('hoptown.profile', JSON.stringify(d)); location.reload(); });
if (seed) await p.waitForNavigation({ waitUntil: 'load' });
await p.screenshot({ path: 'test/shots/menu_main.png' });
for (const s of ['locker', 'armory', 'profile']) {
  await p.evaluate((s) => document.querySelector(`.navb[data-screen="${s}"]`).click(), s);
  await new Promise(r => setTimeout(r, 900));
  await p.screenshot({ path: `test/shots/menu_${s}.png` });
  await p.keyboard.press('Escape');
}
// equip a skin via the locker
const eq = await p.evaluate(async () => { document.querySelector('.navb[data-screen="locker"]').click(); await new Promise(r => setTimeout(r, 300)); const c = [...document.querySelectorAll('.lk-card[data-eq="skin"]:not(.locked)')].pop(); c.click(); await new Promise(r => setTimeout(r, 300)); return JSON.parse(localStorage.getItem('hoptown.profile')).equip; });
console.log('equip', JSON.stringify(eq));
console.log('ERR', errs.slice(0, 6));
await b.close();
