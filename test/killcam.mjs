// killcam: die to a bot, the replay plays from the killer's view, then respawn; final killcam at match end
import puppeteer from 'puppeteer-core';
const b = await puppeteer.launch({executablePath:'/usr/bin/google-chrome',headless:'new',protocolTimeout:600000,args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const p = await b.newPage(); await p.setViewport({width:1280,height:720});
const errs = []; p.on('pageerror', e => errs.push(e.message + ' ' + (e.stack || '').split('\n')[1]));
await p.goto('http://localhost:8123/index.html?test&nopreview', {waitUntil:'load'});
await p.evaluate(async () => {
  document.getElementById('bots').value = 3;
  document.querySelector('#mode-seg [data-m="ffa"]').click();
  await window.__start('offline');
  const g = window.__hoptown.game; g.forceInput = true; g.helpShown = false; g.helpUntil = Infinity;
  while (g.match.phase !== 'play') await new Promise(r => setTimeout(r, 50));
  window.__wait = async (s) => { const t0 = g.time; while (g.time - t0 < s) await new Promise(r => setTimeout(r, 16)); };
});
// let a bot shoot us: place a bot in front of the local player and let it fire
const r = await p.evaluate(async () => {
  const g = window.__hoptown.game, L = g.local, bot = g.bots[0];
  await window.__wait(2);
  const lp = L.ms.pos; bot.p.ms.pos = [lp[0], lp[1], lp[2] - 6]; bot.p.protectUntil = 0; L.protectUntil = 0;
  for (let i = 0; i < 40 && L.alive; i++) { bot.p.yaw = 0; bot.p.pitch = -0.05; bot.p.mag[bot.p.weapon] = 30; bot.p.nextShot = 0; g.fire(bot.p, Math.atan2(-(lp[0] - bot.p.ms.pos[0]), -(lp[2] - bot.p.ms.pos[2])), -0.05, 1, g.eyeOf(bot.p)); await window.__wait(0.1); }
  if (L.alive) g.kill(L, bot.p.id, 'rifle', true);
  const died = !L.alive;
  await window.__wait(1.6);
  return { died, active: !!g.killcam.active, driving: g.kcDriving, frames: g.killcam.frames.length, shots: g.killcam.shots.length, banner: document.getElementById('killcam').style.display };
});
await p.screenshot({ path: 'test/shots/killcam.png' });
const r2 = await p.evaluate(async () => {
  const g = window.__hoptown.game, L = g.local;
  await window.__wait(4.5);
  return { active: !!g.killcam.active, alive: L.alive };
});
// final killcam: force the end of the match right after a kill
const r3 = await p.evaluate(async () => {
  const g = window.__hoptown.game, bots = g.bots;
  g.kill(bots[1].p, bots[0].p.id, 'rifle', true);
  await window.__wait(0.2);
  g._endRound();
  await window.__wait(1.2);
  const st = { phase: g.match.phase, active: !!g.killcam.active, final: g.killcam.active && g.killcam.active.final, sb: document.getElementById('scoreboard').style.display };
  await window.__wait(4.5);
  st.after = { active: !!g.killcam.active, sb: document.getElementById('scoreboard').style.display };
  return st;
});
await p.screenshot({ path: 'test/shots/killcam_final_after.png' });
console.log(JSON.stringify(r), JSON.stringify(r2), JSON.stringify(r3));
console.log('ERR', errs.slice(0, 5));
await b.close();
