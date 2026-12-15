import puppeteer from 'puppeteer-core';
const b = await puppeteer.launch({executablePath:'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',headless:'new'});
const ctx = await b.createBrowserContext();
const p = await ctx.newPage();
await p.emulate({viewport:{width:390,height:844,deviceScaleFactor:3,isMobile:true,hasTouch:true},userAgent:'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1'});
const cdp = await p.createCDPSession(); await cdp.send('Network.enable'); await cdp.send('Network.setCacheDisabled',{cacheDisabled:true});
const urls={}, sizes={}; cdp.on('Network.responseReceived',e=>urls[e.requestId]=e.response.url); cdp.on('Network.loadingFinished',e=>sizes[e.requestId]=e.encodedDataLength);
const sum = () => { const by={}; let t=0; for (const id in sizes){ const u=urls[id]||''; const k=u.includes('soundcloud')||u.includes('sndcdn')?'soundcloud':u.includes('/assets/img/')?'imagenes':u.includes('/fonts/')?'tipografias':'html/css/js'; by[k]=(by[k]||0)+sizes[id]; t+=sizes[id]; } return {total_kb:Math.round(t/1024), ...Object.fromEntries(Object.entries(by).map(([k,v])=>[k,Math.round(v/1024)]))}; };
await p.goto('http://localhost:8765/',{waitUntil:'domcontentloaded'}); await new Promise(r=>setTimeout(r,4000));
const alEntrar = sum();
await p.evaluate(async()=>{for(let y=0;y<document.body.scrollHeight;y+=300){scrollTo({top:y,behavior:'instant'});await new Promise(r=>setTimeout(r,120));}});
await new Promise(r=>setTimeout(r,3000));
const todo = sum();
// imágenes: tamaño descargado vs. mostrado
const ratio = await p.evaluate(()=>[...document.images].filter(i=>i.complete&&i.naturalWidth&&i.getBoundingClientRect().width>4).map(i=>({f:i.src.split('/').pop().slice(0,12),nat:i.naturalWidth,shown:Math.round(i.getBoundingClientRect().width*devicePixelRatio)})).map(o=>({...o,x:+(o.nat/o.shown).toFixed(1)})).sort((a,b)=>b.x-a.x).slice(0,8));
console.log(JSON.stringify({alEntrar, recorridoCompleto:todo, imagenesMasSobredimensionadas:ratio},null,1));
await b.close();
