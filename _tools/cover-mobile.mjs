import puppeteer from 'puppeteer-core';
const b = await puppeteer.launch({executablePath:'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',headless:'new'});
for (const [w,h,name] of [[390,844,'iphone'],[556,1326,'panel']]) {
  const p = await b.newPage();
  await p.emulate({viewport:{width:w,height:h,deviceScaleFactor:2,isMobile:true,hasTouch:true},userAgent:'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1'});
  await p.emulateMediaFeatures([{name:'prefers-reduced-motion',value:'reduce'}]);
  await p.goto('http://localhost:8765/',{waitUntil:'domcontentloaded'}); await new Promise(r=>setTimeout(r,3000));
  const g = await p.evaluate(()=>({pasesTop:Math.round(document.getElementById('pases').getBoundingClientRect().top), coverH: Math.round(document.querySelector('#inicio .m-layout').getBoundingClientRect().height)}));
  await p.screenshot({path:`_extract/cover-${name}.png`});
  console.log(name, JSON.stringify(g));
  await p.close();
}
await b.close();
