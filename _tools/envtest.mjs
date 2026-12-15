// Captura la apertura del sobre de Pases (escritorio y celular): clic en el sobre de Inicio,
// espera a que empiece la apertura y toma capturas en varios momentos.
import puppeteer from 'puppeteer-core';
const out = process.argv[2];
const b = await puppeteer.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome' });
for (const [name, vp] of [['desk', { width: 1280, height: 800 }], ['cel', { width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true }]]) {
  const p = await b.newPage();
  await p.setViewport(vp);
  const errs = [];
  p.on('pageerror', e => errs.push(e.message));
  await p.goto('http://localhost:8765/', { waitUntil: 'networkidle0' });
  await new Promise(r => setTimeout(r, 1500));
  await p.click('#inicio .open-envelope');
  const tClick = Date.now();
  await p.screenshot({ path: `${out}/${name}-pre.png` });
  await p.waitForFunction(() => document.getElementById('pases').classList.contains('env-open'), { timeout: 8000 });
  const wait = Date.now() - tClick;
  const t0 = Date.now();
  for (const ms of [0, 350, 800, 1300, 1900, 2700, 3500, 5200]) {
    await new Promise(r => setTimeout(r, Math.max(0, ms - (Date.now() - t0))));
    await p.screenshot({ path: `${out}/${name}-${ms}.png` });
  }
  console.log(name, JSON.stringify({ abreTrasClicMs: wait, errs }));
  await p.close();
}
await b.close();
