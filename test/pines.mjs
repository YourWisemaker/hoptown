// Hollow Pines: build, screenshots from several viewpoints, nav sanity, spawns not inside geometry.
import puppeteer from 'puppeteer-core';
const b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', protocolTimeout: 600000, args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const p = await b.newPage(); await p.setViewport({ width: 1280, height: 720 });
const errs = []; p.on('pageerror', e => errs.push(e.message + ' ' + (e.stack || '').split('\n')[1])); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
await p.goto('http://localhost:8123/index.html?test&nopreview', { waitUntil: 'load' });
const info = await p.evaluate(async () => {
  document.getElementById('bots').value = 0;
  document.querySelector('#mode-seg [data-m="infect"]').click();
  await window.__start('offline');
  const g = window.__hoptown.game; g.forceInput = true; g.helpShown = false; g.helpUntil = Infinity;
  const W = g.world, R = 0.38;
  const inside = (pt) => W.overlaps([pt[0] - R, pt[1] + 0.05, pt[2] - R], [pt[0] + R, pt[1] + 1.75, pt[2] + R]);
  const nav = g.map.nav;
  const bad = nav.nodes.filter(n => inside(n.p)).map(n => n.id);
  const lonely = nav.nodes.filter(n => n.links.length === 0).map(n => n.id);
  // connectivity from courtyard
  const seen = new Set([nav.index.c_n]); const q = [nav.index.c_n];
  while (q.length) { const i = q.shift(); for (const j of nav.nodes[i].links) if (!seen.has(j)) { seen.add(j); q.push(j); } }
  const unreached = nav.nodes.filter((n, i) => !seen.has(i)).map(n => n.id);
  const inf = g.map.infection;
  const spawnBad = [...inf.survivors, ...Object.values(inf.zones).flat()].filter(inside);
  return { map: g.mapId, nodes: nav.nodes.length, bad, lonely, unreached, spawnBad, boxes: W.boxes.length, brk: g.brk.list.length };
});
console.log(JSON.stringify(info));
const shots = [['courtyard', [0, 1.7, 9], Math.PI, -0.05], ['north-yard', [0, 3, -24], 0, -0.1], ['chapel', [-31, 2, 6], 1.9, -0.05], ['depot', [31, 2, -6], -1.6, -0.05],
  ['radio', [13, 6, 8], -2.4, -0.15], ['lobby', [-14, 1.7, 17], -1.5, -0.05], ['tower', [10, 4, -28], 0.6, 0.05], ['gate', [0, 2, 40], 0, 0.05], ['overview', [-60, 45, 60], -0.75, -0.55]];
for (const [name, pos, yaw, pitch] of shots) {
  await p.evaluate((pos, yaw, pitch) => { const g = window.__hoptown.game, L = g.local; L.ms.pos = [pos[0], pos[1] - 1.62, pos[2]]; L.ms.vel = [0, 0, 0]; L.prevPos = [...L.ms.pos]; g.view.yaw = yaw; g.view.pitch = pitch; g._freeze = true; }, pos, yaw, pitch);
  await new Promise(r => setTimeout(r, 700));
  await p.evaluate((pos, yaw, pitch) => { const g = window.__hoptown.game, L = g.local; L.ms.pos = [pos[0], pos[1] - 1.62, pos[2]]; L.ms.vel = [0, 0, 0]; L.prevPos = [...L.ms.pos]; g.view.yaw = yaw; g.view.pitch = pitch; }, pos, yaw, pitch);
  await new Promise(r => setTimeout(r, 250));
  await p.screenshot({ path: `test/shots/pines-${name}.png` });
}
console.log('ERR', [...new Set(errs)].slice(0, 8));
await b.close();
