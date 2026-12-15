import puppeteer from 'puppeteer-core';
const [,, url, js] = process.argv;
const b = await puppeteer.launch({executablePath:'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',headless:'new',args:['--allow-file-access-from-files']});
const p = await b.newPage(); await p.setViewport({width:1024,height:800});
await p.emulateMediaFeatures([{name:'prefers-reduced-motion',value:'reduce'}]);
await p.goto(url,{waitUntil:'networkidle0'}); await new Promise(r=>setTimeout(r,1500));
console.log(JSON.stringify(await p.evaluate(js),null,1));
await b.close();
