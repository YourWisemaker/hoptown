// progression in a match: kills give XP + achievements, the match end shows awards and the XP card
import puppeteer from 'puppeteer-core';
const b = await puppeteer.launch({executablePath:'/usr/bin/google-chrome',headless:'new',protocolTimeout:600000,args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const p = await b.newPage(); await p.setViewport({width:1366,height:768});
const errs = []; p.on('pageerror', e => errs.push(e.message + ' ' + (e.stack || '').split('\n')[1]));
await p.goto('http://localhost:8123/index.html?test&nopreview', {waitUntil:'load'});
await p.evaluate(() => localStorage.removeItem('hoptown.profile'));
await p.reload({ waitUntil: 'load' });
const r = await p.evaluate(async () => {
  document.getElementById('bots').value = 5;
  document.querySelector('#mode-seg [data-m="ffa"]').click();
  await window.__start('offline');
  const g = window.__hoptown.game; g.forceInput = true; g.helpShown = false; g.helpUntil = Infinity;
  while (g.match.phase !== 'play') await new Promise(r => setTimeout(r, 50));
  const wait = async (s) => { const t0 = g.time; while (g.time - t0 < s) await new Promise(r => setTimeout(r, 16)); };
  // local racks up some kills
  for (let i = 0; i < 6; i++) { const v = g.bots[i % g.bots.length].p; if (!v.alive) { await wait(3.2); continue; } g.kill(v, g.local.id, i % 2 ? 'rifle' : 'knife', i % 3 === 0); await wait(0.4); }
  await wait(1);
  const toasts = document.getElementById('toasts').innerText.replace(/\s+/g, ' ');
  g._endRound();
  await wait(6);
  return { toasts, phase: g.match.phase, awards: g.endAwards, xp: g.endSummary && { xp: g.endSummary.xp, lines: g.endSummary.lines, ach: g.endSummary.achievements.map(a => a.name) }, sb: document.getElementById('scoreboard').style.display, skins: g.bots.map(b => b.p.skin) };
});
await p.screenshot({ path: 'test/shots/endcard.png' });
console.log(JSON.stringify(r, null, 0));
console.log('ERR', errs.slice(0, 6));
await b.close();
