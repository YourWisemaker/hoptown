// On every map: find tall wall faces and confirm a player can wall-run along them; screenshot the tilt.
import puppeteer from 'puppeteer-core';
const b = await puppeteer.launch({executablePath:'/usr/bin/google-chrome',headless:'new',protocolTimeout:600000,args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const p = await b.newPage(); await p.setViewport({width:1100,height:640});
const errs = []; p.on('pageerror', e => errs.push(e.message));
await p.goto('http://localhost:8123/index.html?test&nopreview', {waitUntil:'load'});
for (const map of ['maple', 'sunstone', 'drill', 'saltworks']) {
  const r = await p.evaluate(async (map) => {
    document.querySelector(`.mapbtn[data-map="${map}"]`).click();
    document.getElementById('bots').value = 0;
    await window.__start('offline');
    const g = window.__hoptown.game; g.setBotCount(0);
    const { stepMovement, makeMoveState, emptyInput } = window.__mods;
    const W = g.world, DT = 1 / 120;
    let tried = 0, ran = 0, best = 0;
    // candidate faces: solid boxes 3m+ tall standing near the floor, 7m+ long
    const cands = [];
    for (const bx of W.boxes) {
      if (bx.max[1] - bx.min[1] < 3 || bx.min[1] > 0.5) continue;
      const lx = bx.max[0] - bx.min[0], lz = bx.max[2] - bx.min[2];
      if (lx >= 7) for (const side of [-1, 1]) cands.push({ axis: 0, len: lx, bx, side });
      if (lz >= 7) for (const side of [-1, 1]) cands.push({ axis: 2, len: lz, bx, side });
    }
    for (const c of cands.slice(0, 160)) {
      const { bx, side, axis } = c; const r = 0.38;
      // start 1.1m off the face, a quarter of the way along, run toward the far end
      const along = axis, across = axis === 0 ? 2 : 0;
      const face = side > 0 ? bx.max[across] : bx.min[across];
      const pos = [0, bx.min[1], 0];
      pos[along] = bx.min[along] + 0.8; pos[across] = face + side * (r + 0.6);
      const s = makeMoveState(pos);
      if (W.overlaps([pos[0] - r, pos[1] + 0.05, pos[2] - r], [pos[0] + r, pos[1] + 1.8, pos[2] + r])) continue;
      tried++;
      // yaw so forward points +along, tilted slightly toward the wall
      const dir = along === 0 ? [1, 0] : [0, 1];
      const tilt = 0.3, tx = dir[0] * Math.cos(tilt) + (along === 0 ? 0 : -side) * Math.sin(tilt), tz = dir[1] * Math.cos(tilt) + (along === 2 ? 0 : -side) * Math.sin(tilt);
      const yaw = Math.atan2(-tx, -tz);
      let t = 0, wr = 0, started = false;
      for (let i = 0; i < 240; i++) { const inp = emptyInput(); inp.fwd = 1; inp.yaw = yaw; inp.jump = i === 60; stepMovement(s, inp, DT, W); if (s.wallRun) { wr += DT; started = true; } if (s.onGround && started) break; }
      if (started) ran++;
      best = Math.max(best, wr);
      if (started && !g._wrShot) { g._wrShot = { pos: [...s.pos], yaw }; }
    }
    return { map, cands: cands.length, tried, ran, best: +best.toFixed(2) };
  }, map);
  console.log(JSON.stringify(r));
}
// tilt screenshot: put the local player into a wall-run
const shot = await p.evaluate(async () => {
  const g = window.__hoptown.game; const L = g.local; const w = g._wrShot; if (!w) return null;
  g.forceInput = true;
  L.ms.pos = [...w.pos]; L.ms.vel = [0, 0, 0];
  return w;
});
console.log('ERR', errs.slice(0, 5));
await b.close();
