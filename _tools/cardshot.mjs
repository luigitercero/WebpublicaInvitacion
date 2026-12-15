// Captura la zona de la tarjeta de invitación (escritorio) con la animación ya terminada
import puppeteer from 'puppeteer-core';
const b = await puppeteer.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome' });
const p = await b.newPage();
await p.setViewport({ width: 1280, height: 800 });
await p.goto('http://localhost:8765/', { waitUntil: 'networkidle0' });
const g = await p.$('#invitacion .card-out');
await g.evaluate(e => e.scrollIntoView({ block: 'start' }));
await new Promise(r => setTimeout(r, 1000));
await p.evaluate((y) => scrollBy(0, y), +(process.env.DY || -10));
await new Promise(r => setTimeout(r, 4500));
await p.screenshot({ path: process.argv[2] });
await b.close();
