import puppeteer from 'puppeteer-core';
const b = await puppeteer.launch({executablePath:'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',headless:'new'});
const p = await b.newPage(); await p.setViewport({width:1024,height:800});
await p.emulateMediaFeatures([{name:'prefers-reduced-motion',value:'reduce'}]);
const out=[];
for (let n=1;n<=6;n++){
  await p.goto(`http://localhost:8765/pases-${n}.html#pases`,{waitUntil:'networkidle2'}); await new Promise(r=>setTimeout(r,1800));
  const r = await p.evaluate(()=>{const box=[...document.querySelectorAll('#pases .el.txt')].filter(e=>/^(\d+|pases?)$/.test(e.textContent.trim())).map(e=>e.textContent.trim()).join(' ');return {box, title:document.title}});
  out.push(n+': '+r.box+' | '+r.title);
  if (n===1||n===6){ const el=await p.$('[data-pases]'); await el.scrollIntoView(); await new Promise(r=>setTimeout(r,300)); const bb=await el.boundingBox(); const sy=await p.evaluate(()=>scrollY); await p.screenshot({path:`_extract/pase-${n}.png`, clip:{x:bb.x-110,y:bb.y+sy-90,width:240,height:150}}); }
}
console.log(out.join('\n'));
await b.close();
