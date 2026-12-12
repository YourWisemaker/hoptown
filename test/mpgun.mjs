// Online (LocalNet) Gun Game + Infection: host and client agree on ladder levels / infected team.
import puppeteer from 'puppeteer-core';
const b = await puppeteer.launch({executablePath:'/usr/bin/google-chrome',headless:'new',protocolTimeout:600000,args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const errs = [];
async function open(name, map, mode, room) {
  const p = await b.newPage(); await p.setViewport({width:800,height:500});
  p.on('pageerror', e => errs.push(name + ': ' + e.message));
  await p.goto('http://localhost:8123/index.html?test&local=1&nopreview', {waitUntil:'load'});
  await p.evaluate((n, map, mode, room) => { document.getElementById('name').value = n; document.getElementById('room').value = room; document.getElementById('bots').value = 4;
    document.querySelector(`#map-sel [data-map="${map}"]`).click(); document.querySelector(`#mode-seg [data-m="${mode}"]`).click(); }, name, map, mode, room);
  await p.evaluate(() => window.__start('online'));
  return p;
}
const info = (p) => p.evaluate(() => { const g = window.__hoptown.game; return { me: g.local.name, host: g.isHost, mode: g.mode, phase: g.match.phase, w: g.local.weapon, roster: [...g.players.values()].map(p => `${p.name}:${p.team || '-'}:${p.gg ?? ''}`).sort().join(' ') }; });
for (const mode of ['gun', 'infect']) {
  const A = await open('Alice', 'maple', mode, 'GG' + mode);
  await new Promise(r => setTimeout(r, 1500));
  const B = await open('Bob', 'maple', mode, 'GG' + mode);
  await new Promise(r => setTimeout(r, mode === 'infect' ? 26000 : 30000));
  const a = await info(A), bb = await info(B);
  console.log(mode, 'A', JSON.stringify(a)); console.log(mode, 'B', JSON.stringify(bb));
  console.log(mode, 'roster match:', a.roster === bb.roster);
  await A.close(); await B.close();
}
console.log('ERR', errs.slice(0, 6));
await b.close();
