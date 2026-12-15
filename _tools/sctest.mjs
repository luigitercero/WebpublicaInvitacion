import puppeteer from 'puppeteer-core';
const b = await puppeteer.launch({executablePath:'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',headless:'new'});
const p = await b.newPage();
await p.setContent(`<iframe id="sc" allow="autoplay" width="300" height="166" src="https://w.soundcloud.com/player/?url=${encodeURIComponent('https://soundcloud.com/m-b-43/beauty-and-the-beast-la-bella')}&auto_play=false"></iframe><script src="https://w.soundcloud.com/player/api.js"></script>`, {waitUntil:'networkidle2', timeout:60000});
const r = await p.evaluate(()=>new Promise(res=>{const w=SC.Widget(document.getElementById('sc'));const t=setTimeout(()=>res({ready:false}),20000);w.bind(SC.Widget.Events.READY,()=>{w.getCurrentSound(s=>{clearTimeout(t);res({ready:true,title:s&&s.title,user:s&&s.user&&s.user.username,duration:s&&s.duration,embeddable:s&&s.embeddable_by,streamable:s&&s.streamable,policy:s&&s.policy})})})}));
console.log(JSON.stringify(r));
await b.close();
