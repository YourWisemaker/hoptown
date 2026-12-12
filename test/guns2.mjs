// New guns: fire / burst / reload / switch / inspect, ADS sight alignment shots, attachments.
import puppeteer from 'puppeteer-core';
const b = await puppeteer.launch({executablePath:'/usr/bin/google-chrome',headless:'new',protocolTimeout:600000,args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const p = await b.newPage(); await p.setViewport({width:960,height:540});
const errs=[]; p.on('pageerror', e => errs.push(e.message + ' ' + (e.stack||'').split('\n')[1])); p.on('console', m => { if (m.type()==='error') errs.push(m.text()); });
await p.goto('http://localhost:8123/index.html?test&nopreview', {waitUntil:'load'});
// unlock everything + attachments on two guns
await p.evaluate(() => { const d = JSON.parse(localStorage.getItem('hoptown.profile') || '{}'); d.xp = 60000; d.gunKills = { burst: 200, lmg: 200, mpistol: 200 }; d.equip = Object.assign(d.equip || {}, { att: { burst: { muzzle: 'supp', mag: 'ext', grip: 'laser' }, lmg: { muzzle: 'comp', barrel: 'long' } } }); localStorage.setItem('hoptown.profile', JSON.stringify(d)); });
await p.reload({ waitUntil: 'load' });
await p.evaluate(async () => {
  document.getElementById('bots').value = 0;
  await window.__start('offline');
  const g = window.__hoptown.game; g.forceInput = true; g.helpShown = false; g.helpUntil = Infinity; g.local.protectUntil = 1e9;
  while (g.match.phase !== 'play') await new Promise(r=>setTimeout(r,50));
});
const res = [];
for (const [pri, sec] of [['burst', 'mpistol'], ['dmr', 'mpistol'], ['lmg', 'mpistol'], ['autosg', 'pistol'], ['brute', 'hcannon']]) {
  const r = await p.evaluate(async (pri, sec) => {
    const g = window.__hoptown.game, L = g.local;
    const wait = async (s) => { const t0 = g.time; while (g.time - t0 < s) await new Promise(r=>setTimeout(r,16)); };
    g.setLoadout(L, { primary: pri, secondary: sec });
    g.spawn(L); L.ms.pos = [0, 0.15, -5.4]; g.view.yaw = Math.PI / 2; g.view.pitch = 0; L.protectUntil = 1e9;
    await wait(0.5);
    const W = g.W(L);
    const out = { pri, w0: L.weapon, mag: L.mag[pri], baseMag: window.__hoptown.WEAPONS ? 0 : undefined, att: W.att || null };
    const m0 = L.mag[pri];
    g.input.clickL = true; g.input.mouseL = true; await wait(pri === 'burst' ? 0.05 : 0.3); g.input.mouseL = false; g.input.clickL = false;
    await wait(0.4);
    out.fired = m0 - L.mag[pri];
    g.input.pressed.add('KeyR'); await wait(0.3); out.reloading = g.time < L.reloadUntil; out.vmAction = g.vm.action;
    await wait(3.6); out.magAfter = L.mag[pri];
    g.input.mouseR = true; await wait(0.6);
    return out;
  }, pri, sec);
  await p.screenshot({ path: `test/shots/ads-${pri}.png` });
  const r2 = await p.evaluate(async (sec) => {
    const g = window.__hoptown.game, L = g.local;
    const wait = async (s) => { const t0 = g.time; while (g.time - t0 < s) await new Promise(r=>setTimeout(r,16)); };
    g.input.mouseR = false; await wait(0.3);
    const out = {};
    out.hipShot = true;
    return out;
  }, sec);
  await p.screenshot({ path: `test/shots/hip-${pri}.png` });
  res.push(r);
}
// sidearm fire + reload
const s = await p.evaluate(async () => {
  const g = window.__hoptown.game, L = g.local;
  const wait = async (s) => { const t0 = g.time; while (g.time - t0 < s) await new Promise(r=>setTimeout(r,16)); };
  g.input.pressed.add('Digit2'); await wait(0.5);
  const m0 = L.mag.mpistol; g.input.clickL = true; g.input.mouseL = true; await wait(0.4); g.input.mouseL = false; g.input.clickL = false;
  const fired = m0 - L.mag.mpistol;
  g.input.pressed.add('KeyR'); await wait(0.5); const act = g.vm.action;
  return { w: L.weapon, fired, act };
});
await p.screenshot({ path: `test/shots/hip-mpistol.png` });
console.log(JSON.stringify(res)); console.log(JSON.stringify(s));
console.log('ERR', [...new Set(errs)].slice(0, 8));
await b.close();
