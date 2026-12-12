// Gun Game + Infection with bots: progression, conversions, round end, no errors
import puppeteer from 'puppeteer-core';
const b = await puppeteer.launch({executablePath:'/usr/bin/google-chrome',headless:'new',protocolTimeout:900000,args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const errs = [];
const which = process.argv[2] || 'gun,infect';
for (const mode of which.split(',')) {
  const p = await b.newPage(); await p.setViewport({width:1000,height:600});
  p.on('pageerror', e => errs.push(mode + ': ' + e.message + ' ' + (e.stack || '').split('\n')[1]));
  await p.goto('http://localhost:8123/index.html?test&nopreview', {waitUntil:'load'});
  const r = await p.evaluate(async (mode) => {
    document.getElementById('bots').value = 7;
    document.querySelector(`#mode-seg [data-m="${mode}"]`).click();
    document.querySelector('#diff-seg [data-d="2"]').click();
    await window.__start('offline');
    const g = window.__hoptown.game; g.forceInput = true; window.__speed = 8;
    g.local.protectUntil = 1e9;    // the local player idles; keep it out of the fight
    g.local.afk = true;
    const log = [];
    const t0 = performance.now();
    let sawEnd = false, maxLvl = 0, zombies = 0;
    while (performance.now() - t0 < 150000) {
      await new Promise(r => setTimeout(r, 1000));
      if (mode === 'gun') maxLvl = Math.max(maxLvl, ...[...g.players.values()].map(p => p.gg || 0));
      if (mode === 'infect') zombies = Math.max(zombies, [...g.players.values()].filter(p => p.team === 'B').length);
      if (g.match.phase === 'end') { sawEnd = true; break; }
    }
    const ranked = g.ranking().map(p => `${p.name}:${mode === 'gun' ? 'L' + ((p.gg || 0) + 1) : p.team}:${p.kills}k`);
    return { phase: g.match.phase, sawEnd, winner: g.match.winner && g.players.get(g.match.winner)?.name, winnerTeam: g.match.winnerTeam, maxLvl, zombies, ladder: g.modeCtl.ladder, ranked: ranked.slice(0, 8), t: g.time.toFixed(0) };
  }, mode);
  console.log(mode, JSON.stringify(r));
  await p.screenshot({ path: `test/shots/mode_${mode}.png` });
  await p.close({ runBeforeUnload: false });
}
console.log('ERR', [...new Set(errs)].slice(0, 8));
await b.close();
