// Capturas de la boda civil y vista previa para WhatsApp (sitio/assets/og-civil.jpg).
// Uso: node _tools/civil-shots.mjs <carpeta de salida>   (con el sitio servido en el puerto 8765)
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');
const out = process.argv[2] || '.';
const URL_ = 'http://localhost:8765/civil/';
const ejemplo = `window.CIVIL={fecha:'2027-02-20',hora:'16:00',lugar:'Lugar de ejemplo',direccion:'Dirección de ejemplo, zona 10, Ciudad de Guatemala',despues:'Al terminar, brindamos juntos.',vestimenta:'Semiformal',confirmarAntes:'10 de febrero',whatsapp:'50200000000'}`;
const b = await chromium.launch();
await Promise.all([['m', 390, 844], ['s', 320, 640], ['d', 1280, 800]].flatMap(([n, width, height]) => [false, true].map(async lleno => {
  const p = await b.newPage({ viewport: { width, height }, reducedMotion: 'reduce' });
  p.on('pageerror', e => console.log('ERROR', e.message));
  p.on('requestfailed', r => console.log('FALLÓ', r.url()));
  if (lleno) await p.route('**/civil/config.js', r => r.fulfill({ contentType: 'text/javascript', body: ejemplo }));
  await p.goto(URL_ + (lleno ? '?para=Familia%20López&pases=3' : ''));
  await p.evaluate(() => { document.querySelectorAll('img').forEach(i => { i.loading = 'eager'; }); return Promise.all([...document.images].map(i => i.decode())); });
  console.log(n, lleno, 'desborde:', await p.evaluate(() => document.documentElement.scrollWidth - innerWidth));
  if (lleno) console.log(await p.evaluate(async () => [...document.querySelectorAll('.acciones a')].map(a => a.href).join('\n') + '\n' + await (await fetch(document.getElementById('ics').href)).text()));
  await p.screenshot({ path: `${out}/${n}-${lleno ? 'ejemplo' : 'real'}.png`, fullPage: true });
})));
// Animación
const a = await b.newPage({ viewport: { width: 390, height: 844 } });
await a.goto(URL_); await a.waitForTimeout(1300); await a.screenshot({ path: `${out}/anim.png` });
// Vista previa 1200×630, sin fecha para que siga sirviendo si cambia
const o = await b.newPage({ viewport: { width: 1200, height: 630 }, reducedMotion: 'reduce' });
await o.goto(URL_);
await o.addStyleTag({ content: `.mesa{min-height:0;height:630px;padding:0}.acta{width:940px;padding:56px 60px 0;height:510px}h1{font-size:92px;max-width:none}.intro{font-size:30px;max-width:none}.firmas{max-width:none;gap:48px}.nombre{font-size:68px;padding:0}.firmas{grid-template-columns:repeat(2,minmax(0,1fr))}.fecha{display:none}.rol{font-size:20px}.sello{width:128px}` });
await o.screenshot({ path: 'sitio/assets/og-civil.jpg', type: 'jpeg', quality: 86 });
await b.close();
