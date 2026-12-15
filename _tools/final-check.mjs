import puppeteer from 'puppeteer-core';
const b = await puppeteer.launch({executablePath:'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',headless:'new',args:['--autoplay-policy=user-gesture-required']});
const errs=[];
// celular: calendario + hoja de mapas
const p = await b.newPage(); p.on('pageerror',e=>errs.push(e.message));
await p.emulate({viewport:{width:390,height:844,deviceScaleFactor:2,isMobile:true,hasTouch:true},userAgent:'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1'});
await p.emulateMediaFeatures([{name:'prefers-reduced-motion',value:'reduce'}]);
await p.goto('http://localhost:8765/',{waitUntil:'domcontentloaded'}); await new Promise(r=>setTimeout(r,2500));
await p.evaluate(()=>document.querySelector('.cal-btns').scrollIntoView({block:'center',behavior:'instant'})); await new Promise(r=>setTimeout(r,1500));
await p.screenshot({path:'_extract/fc-cal.png'});
await p.evaluate(()=>document.querySelector('.map-link').scrollIntoView({block:'center',behavior:'instant'})); await new Promise(r=>setTimeout(r,800));
const ml = await p.$('.map-link'); const bb = await ml.boundingBox(); await p.touchscreen.tap(bb.x+bb.width/2, bb.y+bb.height/2); await new Promise(r=>setTimeout(r,700));
await p.screenshot({path:'_extract/fc-map.png'});
const sheet = await p.evaluate(()=>({open:document.querySelector('.map-sheet').classList.contains('open'), g:document.querySelector('[data-k=g]').href.slice(0,60), w:document.querySelector('[data-k=w]').href.slice(0,40)}));
// escritorio: música bajo demanda
const d = await b.newPage(); d.on('pageerror',e=>errs.push(e.message)); await d.setViewport({width:1280,height:800});
const sc=[]; d.on('request',r=>{ if(/soundcloud|sndcdn/.test(r.url())) sc.push(r.url()); });
await d.goto('http://localhost:8765/',{waitUntil:'domcontentloaded'}); await new Promise(r=>setTimeout(r,3000));
const antes = sc.length;
await d.mouse.click(640,300);
await d.waitForFunction(()=>document.querySelector('.sc-card').classList.contains('ask'),{timeout:25000}).catch(()=>{});
const despues = sc.length;
const ask = await d.evaluate(()=>document.querySelector('.sc-card').classList.contains('ask'));
const fr = d.frames().find(f=>f.url().includes('w.soundcloud.com/player'));
if (fr) { const pb = await fr.waitForSelector('.playButton',{visible:true,timeout:15000}).catch(()=>null); await new Promise(r=>setTimeout(r,800)); if (pb) await pb.click().catch(e=>errs.push('click: '+e.message)); await new Promise(r=>setTimeout(r,3000)); }
const sonando = await d.evaluate(()=>document.querySelector('.music-btn').classList.contains('on'));
await d.evaluate(()=>document.querySelector('.cal-btns').scrollIntoView({block:'center',behavior:'instant'})); await new Promise(r=>setTimeout(r,1500));
await d.screenshot({path:'_extract/fc-cal-desk.png'});
console.log(JSON.stringify({sheet, soundcloud:{peticiones_al_entrar:antes, tras_abrir_sobre:despues, tarjeta_play:ask, sonando}, errs}));
await b.close();
