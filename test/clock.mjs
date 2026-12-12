// Top-centre clock in a few modes (screenshots)
import puppeteer from 'puppeteer-core';
const b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const errs = [];
for (const mode of ['infect', 'tdm']) {
  const p = await b.newPage(); await p.setViewport({ width: 1280, height: 720 }); p.on('pageerror', e => errs.push(e.message));
  await p.goto('http://localhost:8123/index.html?test&nopreview', { waitUntil: 'load' });
  await p.evaluate(async (mode) => {
    document.getElementById('bots').value = 5; document.querySelector(`#mode-seg [data-m="${mode}"]`).click();
    await window.__start('offline'); const g = window.__hoptown.game; g.forceInput = true; g.helpShown = false; g.helpUntil = Infinity; window.__speed = 4;
    while (g.match.phase !== 'play') await new Promise(r => setTimeout(r, 30));
    await new Promise(r => setTimeout(r, 1200)); g.match.t = 24.4;
    await new Promise(r => setTimeout(r, 300));
  }, mode);
  await p.screenshot({ path: `test/shots/clock-${mode}.png`, clip: { x: 340, y: 0, width: 600, height: 140 } });
  await p.close();
}
console.log('ERR', errs); await b.close();
