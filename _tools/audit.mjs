import puppeteer from 'puppeteer-core';
const b = await puppeteer.launch({executablePath:'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',headless:'new'});
async function run(mobile){
  const p = await b.newPage();
  if (mobile) await p.emulate({viewport:{width:390,height:844,deviceScaleFactor:3,isMobile:true,hasTouch:true},userAgent:'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1'});
  else await p.setViewport({width:1280,height:800});
  const cdp = await p.createCDPSession(); await cdp.send('Network.enable');
  if (mobile) await cdp.send('Network.emulateNetworkConditions',{offline:false,latency:150,downloadThroughput:1.6e6/8*1.0*5,uploadThroughput:750e3/8});
  const reqs=[]; cdp.on('Network.loadingFinished',e=>reqs.push(e)); const urls={}; cdp.on('Network.responseReceived',e=>urls[e.requestId]=e.response.url);
  await p.evaluateOnNewDocument(()=>{window.__lcp=0;new PerformanceObserver(l=>{for(const e of l.getEntries())window.__lcp=e.startTime}).observe({type:'largest-contentful-paint',buffered:true});});
  const t0=Date.now();
  await p.goto('http://localhost:8765/',{waitUntil:'load',timeout:90000});
  const load=Date.now()-t0;
  await new Promise(r=>setTimeout(r,4000));
  const m = await p.evaluate(()=>{
    const k=parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--k'));
    const sizes=[...document.querySelectorAll('.el.txt span')].filter(s=>s.textContent.trim()).map(s=>{const r=s.getBoundingClientRect();return {t:s.textContent.trim().slice(0,30),px:+(parseFloat(getComputedStyle(s).fontSize)*k*(parseFloat(s.closest('.el').style.transform.match(/scale\(([\d.]+)\)/)?.[1]||1))).toFixed(1)}});
    sizes.sort((a,b)=>a.px-b.px);
    return {k, lcp:Math.round(window.__lcp), small:sizes.filter(s=>s.px<10).length, total:sizes.length, smallest:sizes.slice(0,8), domNodes:document.querySelectorAll('*').length};
  });
  let bytes=0, byHost={};
  for(const e of reqs){bytes+=e.encodedDataLength; const u=urls[e.requestId]||''; const h=u.startsWith('http://localhost')?'sitio':(u.match(/https?:\/\/([^/]+)/)||[])[1]||'otro'; byHost[h]=(byHost[h]||0)+e.encodedDataLength;}
  console.log(mobile?'CELULAR (red 4G simulada)':'ESCRITORIO', JSON.stringify({load_ms:load, lcp_ms:m.lcp, kb_total:Math.round(bytes/1024), requests:reqs.length, por_origen_kb:Object.fromEntries(Object.entries(byHost).map(([h,v])=>[h,Math.round(v/1024)])), escala:m.k, textos_menores_10px:`${m.small}/${m.total}`, mas_pequenos:m.smallest, nodos:m.domNodes},null,1));
  await p.close();
}
await run(false); await run(true);
await b.close();
