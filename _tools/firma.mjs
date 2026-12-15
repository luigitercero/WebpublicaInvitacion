// Captura la firma final en escritorio y celular, y mide si el nombre cabe en el ancho del celular
import puppeteer from 'puppeteer-core';
const out = process.argv[2];
const b = await puppeteer.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome' });
for (const [name, vp] of [['desk', { width: 1280, height: 800 }], ['cel', { width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true }]]) {
  const p = await b.newPage();
  await p.setViewport(vp);
  await p.goto('http://localhost:8765/', { waitUntil: 'networkidle0' });
  await p.evaluate(async () => { for (let y = 0; y < document.body.scrollHeight; y += 500) { scrollTo(0, y); await new Promise(r => setTimeout(r, 60)); } scrollTo(0, document.body.scrollHeight); });
  await new Promise(r => setTimeout(r, 2500));
  console.log(name, JSON.stringify(await p.evaluate(() => { const n = [...document.querySelectorAll('.firma-nombre')].find(e => e.getBoundingClientRect().width); const r = n.getBoundingClientRect(); return { left: Math.round(r.left), right: Math.round(r.right), vw: innerWidth }; })));
  await p.screenshot({ path: `${out}/firma-${name}.png` });
  await p.close();
}
await b.close();
