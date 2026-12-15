import puppeteer from 'puppeteer-core';
const [,, url, prefix, times, reduce] = process.argv;
const b = await puppeteer.launch({executablePath:'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',headless:'new'});
const p = await b.newPage(); await p.setViewport({width:1024,height:800});
if (reduce) await p.emulateMediaFeatures([{name:'prefers-reduced-motion',value:'reduce'}]);
await p.goto(url,{waitUntil:'domcontentloaded'});
const t0=Date.now();
for (const t of times.split(',').map(Number)) { const w=t*1000-(Date.now()-t0); if(w>0) await new Promise(r=>setTimeout(r,w)); await p.screenshot({path:`${prefix}-${t}.png`}); }
await b.close();
