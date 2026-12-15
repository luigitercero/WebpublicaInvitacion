// Captura el bloque del formulario de asistencia en celular
import puppeteer from 'puppeteer-core';
const b = await puppeteer.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome' });
const p = await b.newPage();
await p.setViewport({ width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
await p.goto('http://localhost:8765/', { waitUntil: 'networkidle0' });
const r = await p.$('.m-region[data-region="j"]');
await r.evaluate(e => e.scrollIntoView());
for (let i = 0; i < 6; i++) { await p.evaluate(() => scrollBy(0, 300)); await new Promise(r => setTimeout(r, 300)); }
await r.evaluate(e => e.scrollIntoView());
await new Promise(r => setTimeout(r, 2500));
console.log(JSON.stringify(await p.evaluate(() => {
  const reg = document.querySelector('.m-region[data-region="j"]').getBoundingClientRect();
  const f = document.querySelector('#rsvp').getBoundingClientRect();
  return { region: [reg.top, reg.height], form: [f.top, f.height] };
})));
await r.screenshot({ path: process.argv[2] });
await b.close();
