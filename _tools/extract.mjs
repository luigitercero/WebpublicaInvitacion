// Extrae el diseño renderizado del sitio de Canva a JSON + recursos locales.
import puppeteer from 'puppeteer-core';
import fs from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';

const BASE = 'https://gazelle-hlgd3t.my.canva.site/';
const ROUTES = {
  inicio: 'page-PBm7yXmDgDw8MYjf',
  pases: 'page-PB8cXCZFDPrYJNX7',
  invitacion: 'page-PBWFcZpllsRfm7vQ',
};
const OUT = path.resolve('../_extract');
const ASSETS = path.join(OUT, 'assets');
await fs.mkdir(ASSETS, { recursive: true });

const browser = await puppeteer.launch({
  executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  headless: 'new',
});
const page = await browser.newPage();
await page.setViewport({ width: 1024, height: 800 });

const saved = new Map();
async function saveDataUrl(dataUrl) {
  const m = /^data:([^;,]+)(;base64)?,(.*)$/s.exec(dataUrl);
  if (!m) return null;
  const buf = m[2] ? Buffer.from(m[3], 'base64') : Buffer.from(decodeURIComponent(m[3]));
  const ext = { 'image/png': 'png', 'image/jpeg': 'jpg', 'image/webp': 'webp', 'image/svg+xml': 'svg', 'image/gif': 'gif', 'video/mp4': 'mp4' }[m[1]] || 'bin';
  const h = crypto.createHash('md5').update(buf).digest('hex').slice(0, 16);
  const name = `${h}.${ext}`;
  if (!saved.has(name)) { await fs.writeFile(path.join(ASSETS, name), buf); saved.set(name, true); }
  return `assets/${name}`;
}

const result = { fonts: [], pages: {} };

for (const [key, hash] of Object.entries(ROUTES)) {
  await page.goto(BASE + '#' + hash, { waitUntil: 'networkidle0', timeout: 90000 });
  await new Promise(r => setTimeout(r, 2500));
  const data = await page.evaluate(async () => {
    const sleep = ms => new Promise(r => setTimeout(r, ms));
    const sc = [...document.querySelectorAll('div')].filter(e => /(auto|scroll)/.test(getComputedStyle(e).overflowY) && e.scrollHeight > e.clientHeight).sort((a, b) => b.scrollHeight - a.scrollHeight)[0];
    for (let y = 0; y <= sc.scrollHeight; y += 300) { sc.scrollTop = y; await sleep(120); }
    sc.scrollTop = sc.scrollHeight; await sleep(1500); sc.scrollTop = 0; await sleep(1500);

    const toDataUrl = async (url) => {
      try {
        const b = await (await fetch(url)).blob();
        return await new Promise(r => { const fr = new FileReader(); fr.onload = () => r(fr.result); fr.readAsDataURL(b); });
      } catch { return null; }
    };
    const matrixOf = (el, stop) => {
      let m = new DOMMatrix();
      for (let e = el; e && e !== stop; e = e.parentElement) {
        const t = getComputedStyle(e).transform;
        if (t && t !== 'none') m = new DOMMatrix(t).multiply(m);
      }
      return m;
    };
    const opacityOf = (el, stop) => { let o = 1; for (let e = el; e && e !== stop; e = e.parentElement) o *= +getComputedStyle(e).opacity; return o; };
    const linkOf = el => el.closest('a')?.getAttribute('href') || null;

    const sections = [];
    for (const s of sc.querySelectorAll('section')) {
      const sr = s.getBoundingClientRect();
      const box = (el, m) => {
        const r = el.getBoundingClientRect();
        const sx = Math.hypot(m.a, m.b) || 1, sy = Math.hypot(m.c, m.d) || 1;
        const ow = el.offsetWidth ?? (el.width?.baseVal?.value || r.width), oh = el.offsetHeight ?? (el.height?.baseVal?.value || r.height);
        const w = ow * sx, h = oh * sy;
        return { cx: r.left + r.width / 2 - sr.left, cy: r.top + r.height / 2 - sr.top, w, h, rot: Math.round(Math.atan2(m.b, m.a) * 1800 / Math.PI) / 10, flipX: m.a < 0 && Math.abs(m.b) < 1e-6 };
      };
      const items = [];
      let z = 0;
      const all = [...s.querySelectorAll('img, svg, p, video, input, textarea, button')];
      for (const el of all) {
        z++;
        if (el.closest('svg') && el.tagName.toLowerCase() !== 'svg') continue;
        if (el.tagName === 'svg' && el.parentElement.closest('svg')) continue;
        const cs = getComputedStyle(el);
        if (cs.visibility === 'hidden' || cs.display === 'none') continue;
        const r = el.getBoundingClientRect();
        if (r.width < 1 || r.height < 1) continue;
        const op = opacityOf(el, s);
        const tag = el.tagName.toLowerCase();
        if (tag === 'img') {
          // contenedor de recorte
          let clip = null;
          for (let e = el.parentElement; e && e !== s; e = e.parentElement) {
            const c = getComputedStyle(e);
            if (c.overflow === 'hidden' || c.clipPath !== 'none') { clip = e; break; }
          }
          const target = clip || el;
          const m = matrixOf(target, s);
          const b = box(target, m);
          const cr = target.getBoundingClientRect();
          const sx = Math.hypot(m.a, m.b) || 1;
          let inner = null;
          if (clip) {
            // Posición de la imagen dentro del recorte, en coordenadas locales del recorte.
            // Se usa el centro real (la rotación lo conserva) y se des-rota con el ángulo del recorte.
            const mi = matrixOf(el, s);
            const si = Math.hypot(mi.a, mi.b) || 1;
            const iw = el.offsetWidth * si, ih = el.offsetHeight * si;
            const dx = (r.left + r.width / 2) - (cr.left + cr.width / 2);
            const dy = (r.top + r.height / 2) - (cr.top + cr.height / 2);
            const a = -b.rot * Math.PI / 180;
            const lx = dx * Math.cos(a) - dy * Math.sin(a), ly = dx * Math.sin(a) + dy * Math.cos(a);
            const irot = Math.round((Math.atan2(mi.b, mi.a) * 180 / Math.PI - b.rot) * 10) / 10;
            inner = { x: b.w / 2 + lx - iw / 2, y: b.h / 2 + ly - ih / 2, w: iw, h: ih, rot: Math.abs(irot) > 0.2 ? irot : 0, flip: mi.a * m.a < 0 && Math.abs(mi.b) < 1e-6 };
          }
          const src = el.currentSrc || el.src;
          items.push({ type: 'img', z, ...b, op, src, data: src.startsWith('blob:') ? await toDataUrl(src) : null, inner,
            clipPath: clip ? getComputedStyle(clip).clipPath : 'none', clipDef: (() => { const cp = clip && getComputedStyle(clip).clipPath; const m = cp && /url\("?#([^")]+)/.exec(cp); const d = m && document.getElementById(m[1]); return d ? d.outerHTML : null; })(), clipSize: clip ? { w: clip.offsetWidth, h: clip.offsetHeight } : null, clipBg: clip ? getComputedStyle(clip).backgroundColor : null, radius: clip ? getComputedStyle(clip).borderRadius : '0px',
            filter: cs.filter, link: linkOf(el), alt: el.alt || '' });
        } else if (tag === 'svg') {
          const m = matrixOf(el, s);
          const b = box(el, m);
          let html = el.outerHTML;
          for (const im of el.querySelectorAll('image')) {
            const h = im.getAttribute('href') || im.getAttribute('xlink:href');
            if (h && h.startsWith('blob:')) { const d = await toDataUrl(h); if (d) html = html.split(h).join(d); }
          }
          if (html.length > 20) items.push({ type: 'svg', z, ...b, op, html, link: linkOf(el) });
        } else if (tag === 'p') {
          const m = matrixOf(el, s);
          const b = box(el, m);
          const spans = [...el.querySelectorAll('span')].filter(sp => !sp.querySelector('span')).map(sp => {
            const c = getComputedStyle(sp);
            return { t: sp.textContent, ff: c.fontFamily, fs: parseFloat(c.fontSize), fw: c.fontWeight, fst: c.fontStyle, col: c.color, ls: c.letterSpacing, td: c.textDecorationLine, tt: c.textTransform, stroke: c.webkitTextStroke, shadow: c.textShadow, bg: c.backgroundImage !== 'none' ? c.backgroundImage : null, clipText: c.webkitBackgroundClip };
          });
          if (!el.textContent.trim()) continue;
          const ser = (n) => [...n.childNodes].map(c => {
            if (c.nodeType === 3) return { t: c.textContent };
            if (c.tagName === 'BR') return { br: 1 };
            if ((c.tagName === 'SPAN' || c.tagName === 'A') && !c.querySelector('span,a')) { const cc = getComputedStyle(c); return { html: c.innerHTML.replace(/<(?!br\b)[^>]*>/gi, ''), ff: cc.fontFamily, fs: parseFloat(cc.fontSize), fw: cc.fontWeight, fst: cc.fontStyle, col: cc.color, ls: cc.letterSpacing, td: cc.textDecorationLine, tt: cc.textTransform, stroke: cc.webkitTextStroke, strokeW: cc.webkitTextStrokeWidth, strokeC: cc.webkitTextStrokeColor, fill: cc.webkitTextFillColor, shadow: cc.textShadow, bgi: cc.backgroundImage !== 'none' ? cc.backgroundImage : null, clipText: cc.webkitBackgroundClip, ws: cc.whiteSpace }; }
            return { kids: ser(c), tag: c.tagName };
          });
          const pw = el.offsetWidth * Math.hypot(m.a, m.b);
          items.push({ type: 'text', z, ...b, op, align: cs.textAlign, lh: cs.lineHeight, ff: cs.fontFamily, fs: parseFloat(cs.fontSize), col: cs.color, spans, nodes: ser(el), ws: cs.whiteSpace, scale: Math.hypot(m.a, m.b), ow: el.offsetWidth, oh: el.offsetHeight, link: linkOf(el), list: cs.display === 'list-item' ? cs.listStyleType : null });
        } else {
          const m = matrixOf(el, s);
          items.push({ type: 'form-' + tag, z, ...box(el, m), op, name: el.name, ph: el.placeholder, text: el.innerText, inputType: el.type });
        }
      }
      // rellenos de fondo de bloques (divs con color)
      const shadowOf = (el) => { for (let e = el, i = 0; e && e !== s && i < 8; e = e.parentElement, i++) { const f = getComputedStyle(e).filter; if (f && f !== 'none' && /drop-shadow/.test(f)) return f; } return null; };
      const clipDefOf = (el) => { const cp = getComputedStyle(el).clipPath; const m = cp && /url\("?#([^")]+)/.exec(cp); const d = m && document.getElementById(m[1]); return d ? d.outerHTML : null; };
      const bgs = [...s.querySelectorAll('div')].filter(d => { const c = getComputedStyle(d); return c.backgroundColor !== 'rgba(0, 0, 0, 0)' && d.getBoundingClientRect().width > 4 && !d.querySelector('img,svg,p'); }).map(d => {
        const m = matrixOf(d, s); return { ...box(d, m), bg: getComputedStyle(d).backgroundColor, radius: getComputedStyle(d).borderRadius, op: opacityOf(d, s), clipDef: clipDefOf(d), clipSize: { w: d.offsetWidth, h: d.offsetHeight }, shadow: shadowOf(d), order: all.findIndex(x => d.compareDocumentPosition(x) & Node.DOCUMENT_POSITION_FOLLOWING) };
      });
      for (const it of items) { if (!it.shadow) { const el = all[it.z - 1]; it.shadow = el ? shadowOf(el) : null; } }
      sections.push({ id: s.id, w: sr.width, h: sr.height, bg: getComputedStyle(s).backgroundColor, items, bgs, text: s.innerText });
    }
    // fuentes
    const fonts = [];
    for (const ss of document.styleSheets) {
      let rules; try { rules = ss.cssRules; } catch { continue; }
      for (const r of rules) if (r instanceof CSSFontFaceRule) fonts.push({ family: r.style.getPropertyValue('font-family'), src: r.style.getPropertyValue('src'), weight: r.style.getPropertyValue('font-weight'), style: r.style.getPropertyValue('font-style'), base: ss.href || location.href });
    }
    const nav = [...document.querySelectorAll('header a, nav a')].map(a => ({ t: a.innerText, href: a.getAttribute('href') }));
    return { sections, fonts, title: document.title, nav };
  });

  for (const sec of data.sections) for (const it of sec.items) {
    if (it.data) { it.local = await saveDataUrl(it.data); delete it.data; }
    if (it.type === 'svg') {
      const re = /data:image\/[a-z+]+;base64,[A-Za-z0-9+/=]+/g;
      for (const d of it.html.match(re) || []) it.html = it.html.split(d).join(await saveDataUrl(d));
    }
  }
  result.pages[key] = { title: data.title, sections: data.sections, nav: data.nav };
  result.fonts.push(...data.fonts);
  console.log(key, data.sections.map(s => `${s.id}:${Math.round(s.h)}px/${s.items.length} items`).join(', '));
}

// fuentes únicas
const seen = new Set();
result.fonts = result.fonts.filter(f => { const k = f.family + f.src; if (seen.has(k)) return false; seen.add(k); return true; });
await fs.writeFile(path.join(OUT, 'model.json'), JSON.stringify(result, null, 1));
await browser.close();
console.log('fonts', result.fonts.length, 'assets', saved.size);
