// live bots on Hollow Pines: does each round type resolve, and do bots carry parts / reach the LZ?
import puppeteer from 'puppeteer-core';
const b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', protocolTimeout: 1800000, args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const p = await b.newPage(); await p.setViewport({ width: 640, height: 360 });
const errs = []; p.on('pageerror', e => errs.push(e.message + ' ' + (e.stack || '').split('\n')[1]));
await p.goto('http://localhost:8123/index.html?test&nopreview', { waitUntil: 'load' });
const out = await p.evaluate(async () => {
  document.getElementById('bots').value = 9;
  document.querySelector('#mode-seg [data-m="infect"]').click();
  await window.__start('offline');
  const g = window.__hoptown.game; g.helpShown = false; g.helpUntil = Infinity;
  g.local.afk = true; g.local.alive = false;                      // spectate: bots only
  window.__speed = 10;
  const I = g.modeCtl, log = [];
  const wait = async (fn, s) => { const t0 = g.time; while (!fn() && g.time - t0 < s) await new Promise(r => setTimeout(r, 15)); };
  let picks = 0, delivers = 0, lastEv = null;
  const orig = I._send.bind(I);
  I._send = (ev, by, to) => { if (ev === "pick") picks++; if (ev === "deliver") { delivers++; if (I.st.gen && I.st.gen.d >= 3) window.tParts = Math.round(g.time - window.tLive); } return orig(ev, by, to); };
  for (let r = 0; r < 5; r++) {
    await wait(() => I.st.r === r && I.st.ph === 'live', 60);
    picks = delivers = 0; window.tParts = null;
    const t0 = g.time; window.tLive = t0;
    await wait(() => I.st.ph === 'post' || g.match.phase === 'end', 300);
    const last = I.st.last || {};
    log.push({ r: r + 1, type: I.round.type, w: last.w, why: last.why, secs: Math.round(g.time - t0), picks, delivers, power: I.st.gen ? Math.round(I.st.gen.pr * 100) : null, extracted: last.why === 'extracted' ? last.win.length : null, tParts: window.tParts });
  }
  return log;
});
for (const l of out) console.log(JSON.stringify(l));
console.log('ERR', [...new Set(errs)].slice(0, 6));
await b.close();
