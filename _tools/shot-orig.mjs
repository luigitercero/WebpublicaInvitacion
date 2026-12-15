import puppeteer from 'puppeteer-core';
const [,, hash, prefix, n='1', step='744'] = process.argv;
const b = await puppeteer.launch({executablePath:'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',headless:'new'});
const p = await b.newPage(); await p.setViewport({width:1024,height:800});
await p.goto('https://gazelle-hlgd3t.my.canva.site/#'+hash,{waitUntil:'networkidle0'}); await new Promise(r=>setTimeout(r,3000));
for (let i=0;i<+n;i++){
  await p.evaluate((y)=>{const sc=[...document.querySelectorAll('div')].filter(e=>/(auto|scroll)/.test(getComputedStyle(e).overflowY)&&e.scrollHeight>e.clientHeight).sort((a,b)=>b.scrollHeight-a.scrollHeight)[0]; if(sc) sc.scrollTop=y;}, i*(+step));
  await new Promise(r=>setTimeout(r,2500));
  await p.screenshot({path:`${prefix}-${i}.png`});
}
await b.close();
