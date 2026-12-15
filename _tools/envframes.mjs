// Fotogramas de la salida de la tarjeta y la foto (escritorio), cada 250 ms, para revisar el recorrido
import puppeteer from 'puppeteer-core';
const out = process.argv[2];
const b = await puppeteer.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome' });
const p = await b.newPage();
await p.setViewport({ width: 1280, height: 800 });
await p.goto('http://localhost:8765/', { waitUntil: 'networkidle0' });
await new Promise(r => setTimeout(r, 1200));
await p.click('#inicio .open-envelope');
await p.waitForFunction(() => document.getElementById('pases').classList.contains('env-open'));
const t0 = Date.now();
let i = 0;
for (let ms = 2300; ms <= 4900; ms += 325) {
  await new Promise(r => setTimeout(r, Math.max(0, ms - (Date.now() - t0))));
  await p.screenshot({ path: `${out}/f${i++}.png` });
}
await b.close();
