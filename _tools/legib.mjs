import puppeteer from 'puppeteer-core';
const b = await puppeteer.launch({executablePath:'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',headless:'new'});
const p = await b.newPage();
await p.emulate({viewport:{width:390,height:844,deviceScaleFactor:2,isMobile:true,hasTouch:true},userAgent:'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1'});
await p.emulateMediaFeatures([{name:'prefers-reduced-motion',value:'reduce'}]);
await p.goto('http://localhost:8765/',{waitUntil:'domcontentloaded'}); await new Promise(r=>setTimeout(r,3000));
const r = await p.evaluate(()=>{
  const out=[];
  const walker=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT);
  while(walker.nextNode()){
    const t=walker.currentNode; const s=t.parentElement; const txt=t.textContent.trim();
    if(!txt||!s||s.closest('script,style,svg,[hidden],.sc-card,.music-btn,.topbar')) continue;
    if(s.offsetParent===null && getComputedStyle(s).position!=='fixed') continue;
    const rect=s.getBoundingClientRect(); if(!rect.height) continue;
    const scale = s.offsetHeight ? rect.height / s.offsetHeight : 1;
    // usar ancho para elementos girados
    const sc = s.offsetWidth ? Math.min(scale, rect.width / s.offsetWidth || scale) : scale;
    const px = parseFloat(getComputedStyle(s).fontSize) * (Math.abs(scale-1)<0.02 ? 1 : (s.closest('.m-stage')? parseFloat(getComputedStyle(s.closest('.m-stage')).getPropertyValue('--k'))*(parseFloat(s.closest('.el')?.style.transform?.match(/scale\(([\d.]+)\)/)?.[1]||1)) : scale));
    out.push({t:txt.slice(0,28),px:+px.toFixed(1)});
  }
  out.sort((a,b)=>a.px-b.px);
  return {total:out.length, under10:out.filter(o=>o.px<10).length, under12:out.filter(o=>o.px<12).length, smallest:out.slice(0,12)};
});
console.log(JSON.stringify(r,null,1));
await b.close();
