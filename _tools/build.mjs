// Genera sitio/index.html a partir de _extract/model.json
// Con --civil genera la invitación de la boda civil en sitio/civil/ (datos en _tools/civil.mjs)
import fs from 'node:fs/promises';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { MOBILE, assign, tagFirst, overlayBox, layoutHtml } from './mobile.mjs';
import { adaptModel, adaptOverlays, finish, ICS } from './civil.mjs';

const CIVIL = process.argv.includes('--civil');

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const model = JSON.parse(await fs.readFile(path.join(ROOT, '_extract/model.json'), 'utf8'));
if (CIVIL) adaptModel(model);
// sobres con textura de rosas en relieve (generados por _tools/envelope_texture.py)
const ENVELOPES = JSON.parse(await fs.readFile(path.join(ROOT, '_extract/envelope-overrides.json'), 'utf8').catch(() => '{}'));

// Fuentes de Canva -> equivalentes libres de Google Fonts (ver README)
// Paleta tipográfica elegante: 1 script (nombres y títulos), 1 serif (titulares y datos), 1 sans (textos)
const SCRIPT = "'Great Vibes', cursive";
const SERIF = "'Cormorant Garamond', serif";
const SANS = "'Josefin Sans', sans-serif";
const FONT_MAP = {
  'YACgETQVYsU_0': SCRIPT,   // Euphoria Script
  'YACgEap1YR0_0': SERIF,    // "click para ver los"
  'YADK3w_fTc4_0': SERIF,    // Belleza: RELIGIOSA, padres, datos
  'YADZ-S_mDUM_0': SCRIPT,   // Elowen: Recepción
  'YADZ-SyDzvE_0': SANS,     // Fiona: textos corridos
  'YADcrgBnGlo_0': SCRIPT,   // Buffalo: Sábado, regalos, horas
  'YADpK2K4GhA_0': SCRIPT,   // MoonTime: Detalles, Ceremonia
  'YAE4Ly4T_gY_0': SCRIPT,   // nombres en la tarjeta
  'YAEp0lIMl0I_0': SCRIPT,   // nombres en Inicio
  'YAFJsghBzc8_0': SERIF,    // NUESTRA BODA
  'YAFdJop5r5s_0': SERIF,    // Click Aquí, menú
  'YAGL3kvWvaU_0': SCRIPT,   // Museo La Merced, Adultos
  'YAHNdXMNou8_0': SCRIPT,   // Deseamos compartir, Confirma Asistencia
  'YALBszUSD-E_0': SERIF,    // Alice: COLORES RESERVADOS
};
const GOOGLE_FONTS = 'https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,400;0,500;0,600;1,400;1,500&family=Great+Vibes&family=Josefin+Sans:wght@300;400;600;700&display=swap';

// Animaciones por imagen (prefijo del nombre de archivo)
const ROLE = {
  rose: ['3baeb30f', '80183c70', '9b516896', 'a9d8b02b', 'ac98fda9', 'c2564ed8'],
  seal: ['abb760c8'],
  draw: ['70de89e0', 'cfc49bcc'],
  photo: ['10e9cf89', '4cecddea', '7e4781f8', 'd03a9dd5', 'f5d338db'],
};
const roleOf = (file) => Object.entries(ROLE).find(([, l]) => l.some(p => file.startsWith(p)))?.[0];

// ajustes por tipografía para parecerse al original
const FONT_EXTRA = {
  'YAFJsghBzc8_0': 'text-transform:uppercase;letter-spacing:.14em;font-weight:500',
  'YAFdJop5r5s_0': 'font-style:italic',
  'YACgEap1YR0_0': 'font-style:italic',
  'YADK3w_fTc4_0': 'font-weight:500',
};
// Paleta de color: todo se lleva a azul marino, corinto, dorado, marfil y texto azul oscuro
const PAL = { navy: '#172A4A', deep: '#0E1C33', wine: '#6E1A2B', wine2: '#8C2F3F', gold: '#B08D57', gold2: '#D9C28F', ivory: '#F7F2E8', text: '#1E2A3F' };
function pal(c) {
  if (!c) return c;
  const m = /rgba?\(([\d.]+),\s*([\d.]+),\s*([\d.]+)(?:,\s*([\d.]+))?\)/.exec(c) || (/^#([0-9a-f]{6})$/i.exec(c) && [0, ...[1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16))]);
  if (!m) return c;
  const [r, g, b] = [+m[1], +m[2], +m[3]].map(x => x / 255);
  const alpha = m[4] !== undefined ? +m[4] : 1;
  if (alpha === 0) return c;
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn, s = mx ? d / mx : 0, v = mx;
  let h = 0;
  if (d) h = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
  h = (h * 60 + 360) % 360;
  let out = null;
  if (v < 0.18 && s < 0.5) out = PAL.text;                                   // negro -> azul tinta
  else if (s < 0.1) out = null;                                              // blancos y grises: se respetan
  else if (h >= 195 && h < 250) out = v < 0.35 ? (v < 0.2 ? PAL.deep : PAL.navy) : PAL.navy; // azules (incluye azul rey)
  else if ((h < 20 || h >= 330) && s > 0.3) out = v < 0.5 ? PAL.wine : PAL.wine2; // rojos -> corinto
  else if (h >= 20 && h < 60 && s > 0.15) out = v > 0.82 ? PAL.gold2 : PAL.gold; // ocres -> dorado
  if (!out) return c;
  if (alpha < 1) { const n = parseInt(out.slice(1), 16); return `rgba(${n >> 16}, ${(n >> 8) & 255}, ${n & 255}, ${alpha})`; }
  return out;
}
const palAll = (str) => str.replace(/rgba?\([^)]*\)|#[0-9a-fA-F]{6}\b/g, (c) => pal(c));
// navegación por scroll: los textos de "clic" invitan a deslizar
// correcciones de texto del diseño original
const TEXT_FIX = (h) => h.replace(/\bBodas Siman\b/, 'Bodas Simán');
const r1 = (n) => Math.round(n * 10) / 10;
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
const fileOf = (it) => { const f = path.basename(it.local || it.src); return /\.(png|jpe?g)$/i.test(f) ? f.replace(/\.(png|jpe?g)$/i, '.webp') : f; };
const mapFont = (ff) => FONT_MAP[ff.split(',')[0].trim().replace(/"/g, '')] || 'inherit';

let uid = 0;
function spanStyle(n) {
  const fam = n.ff.split(',')[0].trim().replace(/"/g, '');
  const st = [`font-family:${mapFont(n.ff)}`, `font-size:${r1(n.fs)}px`, `color:${pal(n.col)}`];
  if (n.fw !== '400') st.push(`font-weight:${n.fw}`);
  if (n.fst !== 'normal') st.push(`font-style:${n.fst}`);
  if (n.ls && n.ls !== 'normal') st.push(`letter-spacing:${n.ls}`);
  if (n.td && n.td !== 'none') st.push(`text-decoration:${n.td}`);
  if (n.tt && n.tt !== 'none') st.push(`text-transform:${n.tt}`);
  if (n.strokeW && n.strokeW !== '0px') st.push(`-webkit-text-stroke:${n.strokeW} ${pal(n.strokeC)}`);
  if (n.fill && n.fill !== n.col) st.push(`-webkit-text-fill-color:${pal(n.fill)}`);
  if (n.shadow && n.shadow !== 'none') st.push(`text-shadow:${n.shadow}`);
  if (FONT_EXTRA[fam]) st.push(FONT_EXTRA[fam]);
  return st.join(';');
}
function renderNodes(nodes) {
  return nodes.map(n => {
    if (n.br) return '<br>';
    if (n.kids) return renderNodes(n.kids);
    if (n.ff) return `<span style="${spanStyle(n)}">${TEXT_FIX(n.html)}</span>`;
    return esc(n.t || '');
  }).join('');
}

function boxStyle(it, extra = '') {
  const t = [];
  if (it.rot) t.push(`rotate:${it.rot}deg`);
  return `left:${r1(it.cx - it.w / 2)}px;top:${r1(it.cy - it.h / 2)}px;width:${r1(it.w)}px;height:${r1(it.h)}px;${t.join(';')}${t.length ? ';' : ''}${extra}`;
}

function clipFor(it) {
  if (!it.clipDef || !it.clipSize) return { defs: '', css: '' };
  const id = `c${++uid}`;
  const k = it.w / it.clipSize.w, ky = it.h / it.clipSize.h;
  const inner = it.clipDef.replace(/^<clipPath[^>]*>/, '').replace(/<\/clipPath>$/, '');
  const sc = `scale(${Math.round(k * 10000) / 10000} ${Math.round(ky * 10000) / 10000})`;
  const shapes = inner.replace(/<(path|rect|circle|ellipse|polygon|polyline)\b([^>]*?)(\stransform="([^"]*)")?/g, (_, tag, attrs, _t, tr) => `<${tag}${attrs} transform="${sc}${tr ? ' ' + tr : ''}"`);
  return { defs: `<clipPath id="${id}" clipPathUnits="userSpaceOnUse">${shapes}</clipPath>`, css: `clip-path:url(#${id});` };
}
function renderShape(b) {
  const c = clipFor(b);
  const radius = !c.css && b.radius !== '0px' ? `border-radius:${b.radius};` : '';
  return { defs: c.defs, html: `<div class="el shape" style="${boxStyle(b, b.shadow ? `filter:${b.shadow};` : '')}"><div class="fill" style="${c.css}${radius}background:${b.ringGold ? PAL.gold : pal(b.bg)}"></div></div>` };
}
function renderImg(it) {
  const srcFile = path.basename(it.src || '');
  const env = ENVELOPES[`${it.secId}|${it.z}`];
  if (env) it = { ...it, local: 'assets/' + env, inner: { x: 0, y: 0, w: it.w, h: it.h } };
  const file = fileOf(it);
  const inEnv = it.pageKey === 'pases' && (it.card || file.startsWith('abb760c8'));
  const role = inEnv ? null : roleOf(file);
  const c = clipFor(it);
  const clip = c.css || (it.radius && it.radius !== '0px' ? `border-radius:${it.radius};` : '');
  const defs = c.defs;
  const bg = it.clipBg && it.clipBg !== "rgba(0, 0, 0, 0)" ? `background:${pal(it.clipBg)};` : "";
  let img;
  const altText = (role === 'photo' || /^4cecddea/.test(file)) ? 'María José y Luis' : (it.alt || '');
  // Marcos azules (copas, itinerario): el sprite de Canva tiene huecos; se usa una textura azul continua
  if (it.clipDef && file.startsWith('e69db53c')) {
    return { defs, html: `<div class="el img" style="${boxStyle(it, (it.shadow ? `filter:${it.shadow};` : '') + (it.op < 1 ? `opacity:${it.op};` : ''))}"><div class="fill navy" style="${clip}"></div></div>` };
  }
  if (it.inner) {
    img = `<img src="assets/img/${file}" alt="${esc(altText)}" loading="lazy" decoding="async" style="left:${r1(it.inner.x)}px;top:${r1(it.inner.y)}px;width:${r1(it.inner.w)}px;height:${r1(it.inner.h)}px${it.inner.rot ? `;rotate:${it.inner.rot}deg` : ''}${it.inner.flip ? ';scale:-1 1' : ''}">`;
  } else {
    img = `<img src="assets/img/${file}" alt="${esc(altText)}" loading="lazy" decoding="async" style="inset:0;width:100%;height:100%">`;
  }
  const pasesEnv = it.pageKey === 'pases' && /^(fa507e31|3ccc0735)/.test(srcFile);
  let card = it.card ? ' from-env' : pasesEnv ? ' env' : '';
  let extraStyle = it.card ? envVars(it) : '';
  // sello de Pases: va en la punta de la solapa abierta y gira con ella
  if (it.pageKey === 'pases' && file.startsWith('abb760c8') && it.hinge) { card = ' env-flap'; extraStyle = `--hy:${r1(it.hinge - (it.cy - it.h / 2))}px;`; }
  const el = (cls, st = '') => `<div class="el img${role ? ' r-' + role : ''}${cls}" style="${boxStyle(it, (it.shadow ? `filter:${it.shadow};` : '') + (it.op < 1 ? `opacity:${it.op};` : '') + extraStyle + st)}"><div class="fill" style="${clip}${bg}">${img}</div></div>`;
  // Sobre abierto de Pases: el cuerpo y la solapa se separan para animar la apertura
  if (pasesEnv && srcFile.startsWith('fa507e31') && it.hinge) {
    const hy = r1(it.hinge - (it.cy - it.h / 2));
    return { defs, html: el(' env env-body', `--hy:${hy}px;`) + '\n' + el(' env env-flap', `--hy:${hy}px;`).replace('<div class="el', '<div data-r="@" class="el') + '<!--ENV-IN-->' };
  }
  // sobre la bolsa delantera va la solapa cerrada, que se abre al llegar a esta sección
  // Encima va el MISMO sobre cerrado de Inicio (cuerpo + solapa + sello), que se abre al llegar aquí
  if (pasesEnv && srcFile.startsWith('3ccc0735') && it.hinge) {
    // área del sobre dentro de la imagen cerrada (764×551): x 18–750, y 12–537
    const bx = 331, bw = 498, by = it.hinge, bh = it.cy + it.h / 2 - 2 - it.hinge;
    const W = bw * 764 / 732, H = bh * 551 / 525, L = bx - 18 * W / 764, T = by - 12 * H / 551;
    const box = `left:${r1(L)}px;top:${r1(T)}px;width:${r1(W)}px;height:${r1(H)}px`;
    const pic = `<img src="assets/img/${CLOSED_ENV}" alt="" decoding="async" style="inset:0;width:100%;height:100%">`;
    const sw = 121 * W / 436 * (436 / 764) * (764 / 436), sh = sw * 129 / 121;
    const sx = L + W * 0.504, sy = T + H * 0.465;
    const closed = [
      `<div data-r="@" class="el envc envc-body" aria-hidden="true" style="${box}"><div class="fill">${pic}</div></div>`,
      `<div data-r="@" class="el envc envc-flap" aria-hidden="true" style="${box}"><div class="fill">${pic}</div></div>`,
      `<div data-r="@" class="el envc envc-seal" aria-hidden="true" style="left:${r1(sx - sw / 2)}px;top:${r1(sy - sh / 2)}px;width:${r1(sw)}px;height:${r1(sh)}px"><div class="fill"><img src="assets/img/abb760c8fd53fc8782e27293a68f586e.webp" alt="" decoding="async" style="inset:0;width:100%;height:100%"></div></div>`,
    ];
    return { defs, html: [el(card), ...closed].join('\n') };
  }
  return { defs, html: el(card) };
}

// Lo que sale del sobre: --b = cuánto sobresale su borde inferior por debajo del sobre (se recorta),
// --o = retraso propio (la foto sale después de la tarjeta)
// dirección pública del sitio (GitHub Pages); la usa la vista previa al compartir el enlace (WhatsApp, etc.)
const SITE_URL = 'https://luigitercero.github.io/WebpublicaInvitacion/';
const ENV_BOTTOM = 600;
// borde superior del frente del sobre (bolsa) medido de la imagen, en px del lienzo; lo de abajo queda oculto
const ENV_EDGE = [[832, 272], [819, 280], [799, 295], [779, 309], [758, 326], [738, 341], [718, 357], [698, 373], [677, 389], [657, 406], [640, 438], [555, 438], [535, 422], [515, 401], [495, 386], [474, 370], [454, 356], [434, 337], [413, 322], [393, 306], [373, 291], [353, 276], [330, 265]];
const ENV_POCKET_CLIP = `polygon(-500px -500px, 1600px -500px, 1600px 2000px, 832px 2000px, ${ENV_EDGE.map(([x, y]) => `${x}px ${y + 2}px`).join(', ')}, 330px 2000px, -500px 2000px)`;
const CLOSED_ENV = 'sobre-inicio-cLFM-2.webp';   // sobre cerrado de Inicio (con textura)
function envVars(it) {
  // cada pieza sale en la dirección de su inclinación (la tarjeta con todo lo impreso en ella, y la foto)
  const r = (it.envRot || 0) * Math.PI / 180;
  const photo = it.type === 'img' && /^10e9cf89/.test(fileOf(it));
  return `--dx:${(-Math.sin(r)).toFixed(3)};--dy:${Math.cos(r).toFixed(3)};--o:${photo ? '.45s' : '0s'};`;
}

function renderText(it, shadow) {
  const s = it.scale || 1;
  const w = it.ow, h = it.oh;
  const style = `left:${r1(it.cx - w / 2)}px;top:${r1(it.cy - h / 2)}px;width:${w}px;height:${h}px;transform:rotate(${it.rot}deg) scale(${s});text-align:${it.align};line-height:${it.lh};white-space:${it.ws || 'pre-wrap'};font-family:${mapFont(it.ff)};font-size:${r1(it.fs)}px;color:${pal(it.col)}${shadow ? `;text-shadow:${shadow}` : ''}`;
  const firstFont = (function f(ns) { for (const n of ns) { if (n.ff) return n.ff; if (n.kids) { const r = f(n.kids); if (r) return r; } } })(it.nodes) || it.ff;
  const script = /cursive/.test(mapFont(firstFont)) ? ' script' : '';
  const plain = (function f(ns) { return ns.map(n => n.kids ? f(n.kids) : (n.html || n.t || '')).join(''); })(it.nodes).trim();
  const regaloIdx = /^Bodas /.test(plain) ? ['Cemaco', 'Max', 'Sears', 'Siman'].findIndex(k => plain.includes(k)) : -1;
  const data = regaloIdx >= 0 ? ` data-regalo="${regaloIdx}"` : it.pageKey === 'pases' && plain === '1' ? ' data-pases' : it.pageKey === 'pases' && plain === 'para ti' ? ' data-para' : '';
  const card = it.card ? ' from-env' : '';
  const envSt = it.card ? envVars(it) : '';
  const extra = (it.troquel ? ' troquel' : '') + (/^Bodas /.test(plain) ? ' regalo' : '') + (/^(CÓDIGO DE|VESTIMENTA)$/.test(plain) ? ' dress-title' : '');
  const pst = it.align === 'center' ? ' style="width:max-content;min-width:100%;margin-left:50%;translate:-50% 0"' : it.align === 'right' ? ' style="width:max-content;min-width:100%;margin-left:auto"' : '';
  return `<div class="el txt${script}${card}${extra}"${data} style="${style}${envSt ? ';' + envSt : ''}"><p${pst}>${renderNodes(it.nodes)}</p></div>`;
}

function renderSvg(it) {
  if (!it.w || !it.h) return '';
  const html = it.html.replace(/<svg([^>]*?)style="([^"]*)"/, (_, a, st) => `<svg${a} style="${st.replace(/(^|;)\s*(width|height|overflow)\s*:[^;]*/g, '')}"`);
  return `<div class="el svg" style="${boxStyle(it)}">${palAll(html)}</div>`;
}

// enlaces y widgets nativos por sección
const OVERLAYS = {
  PBn41dzNX4PccLFM: [
    `<a class="hit open-envelope" href="#pases" aria-label="Abrir la invitación" style="left:90px;top:70px;width:720px;height:480px"></a>`,
    `<div class="el sparkles" data-n="16" style="left:230px;top:40px;width:560px;height:470px"></div>`,
    `<p class="el erase" style="left:262px;top:690px;width:500px;height:40px">Érase una vez… nuestra historia</p>`,
  ],
  PBJQcyF8ckKw0hGC: [
    `<div class="el sparkles" data-n="12" style="left:430px;top:40px;width:340px;height:300px"></div>`,
    `<a class="hit" href="#invitacion" aria-label="Ver detalles de la invitación" style="left:20px;top:380px;width:430px;height:240px"></a>`,
  ],
  PB0GJM2WTlslSxWs: [
    `<a class="hit map-link" href="https://www.google.com/maps/search/?api=1&query=Iglesia%20Santo%20Domingo%2C%20Bas%C3%ADlica%20de%20Nuestra%20Se%C3%B1ora%20del%20Rosario%2C%20Ciudad%20de%20Guatemala" data-waze="https://ul.waze.com/ul?venue_id=176619666.1766131128.408380&overview=yes" data-place="Iglesia Santo Domingo" target="_blank" rel="noopener" aria-label="Cómo llegar a la iglesia" style="left:220px;top:1512px;width:160px;height:44px"></a>`,
    `<a class="hit map-link" href="https://www.google.com/maps/search/?api=1&query=14.64308%2C-90.5077864" data-waze="https://ul.waze.com/ul?place=ChIJh7Kh0a6jiYURcYkmDhzaUik&ll=14.64308000%2C-90.50778640&navigate=yes" data-place="Museo La Merced" target="_blank" rel="noopener" aria-label="Cómo llegar a la recepción" style="left:540px;top:1760px;width:376px;height:48px"></a>`,
    `<div class="el sparkles" data-n="12" style="left:150px;top:2420px;width:720px;height:320px"></div>`,
    `<div class="el cal-btns" style="left:237px;top:2758px;width:550px;height:52px"><a class="cal" href="https://calendar.google.com/calendar/render?action=TEMPLATE&text=Boda%20Mar%C3%ADa%20Jos%C3%A9%20%26%20Luis&dates=20270306T202000Z/20270307T070000Z&details=Ceremonia%20religiosa%202%3A20%20pm%20en%20la%20Iglesia%20Santo%20Domingo%2C%20Bas%C3%ADlica%20de%20Nuestra%20Se%C3%B1ora%20del%20Rosario.%20Recepci%C3%B3n%206%3A00%20pm%20en%20el%20Museo%20La%20Merced%2C%20Centro%20hist%C3%B3rico.%20C%C3%B3digo%20de%20vestimenta%3A%20formal.&location=Iglesia%20Santo%20Domingo%20y%20Museo%20La%20Merced%2C%20Ciudad%20de%20Guatemala&ctz=America/Guatemala" target="_blank" rel="noopener">Agregar a Google Calendar</a><a class="cal" href="boda.ics" download="Boda-MariaJose-Luis.ics">Apple · Outlook</a></div>`,
    `<div class="el countdown" id="countdown" style="left:236px;top:2548px;width:538px;height:161px">
      <div class="cd"><b data-u="d">000</b><span>Días</span></div><i>:</i>
      <div class="cd"><b data-u="h">00</b><span>Horas</span></div><i>:</i>
      <div class="cd"><b data-u="m">00</b><span><em class="lg">Minutos</em><em class="sm">Min</em></span></div><i>:</i>
      <div class="cd"><b data-u="s" class="sec">00</b><span><em class="lg">Segundos</em><em class="sm">Seg</em></span></div>
    </div>`,
  ],
  PBF5bst389QZ7wn9: [
    `<div class="el firma" style="left:42px;top:3690px;width:940px;height:200px">
      <span class="firma-pre">Con todo nuestro amor,</span>
      <span class="firma-nombre">Familia Azurdia Estrada</span>
      <span class="firma-orn" aria-hidden="true"></span>
    </div>`,
    `<form class="el rsvp" id="rsvp" style="left:233px;top:1063px;width:573px;height:1291px" novalidate>
      <h3>Confirmación de asistencia</h3>
      <label>Tu nombre*<input name="nombre" required autocomplete="name"></label>
      <fieldset><legend>¿Podrás asistir a nuestra boda?*</legend>
        <label class="opt"><input type="radio" name="asistira" value="Sí" required><span>Sí, definitivamente</span></label>
        <label class="opt"><input type="radio" name="asistira" value="No"><span>No podré, lo siento</span></label>
      </fieldset>
      <label>¿Cuántas personas asistirán?*<input name="personas" type="number" min="0" max="20" inputmode="numeric" required></label>
      <label>Nombre de los asistentes*<textarea name="asistentes" rows="3" required></textarea></label>
      <button type="submit">Enviar</button>
      <p class="msg" role="status"></p>
    </form>`,
  ],
};

if (CIVIL) adaptOverlays(OVERLAYS);

const PAGES = [
  { key: 'inicio', label: 'Inicio' },
  { key: 'pases', label: 'Pases' },
  { key: 'invitacion', label: 'Invitación' },
];

let defs = '';
let views = '';
for (const pg of PAGES) {
  const page = model.pages[pg.key];
  let secs = '';
  for (const sec of page.sections) {
    let items = sec.items.map(i => ({ ...i, pageKey: pg.key, secId: sec.id }));
    if (sec.id === 'PBF5bst389QZ7wn9') {
      // el nombre sobre el último sobre se quita; la firma va después de la foto
      items = items.filter(i => !(i.type === 'text' && JSON.stringify(i.nodes).includes('María José &amp; Luis')));
    }
    // Regalos: subir los textos por encima de las rosas y correr las rosas hacia la esquina
    if (sec.id === 'PB0GJM2WTlslSxWs') {
      // "Nuestra historia": centrar el título dentro de su marco dorado, fuera de las rosas
      items = items.map(i => (i.type === 'text' && JSON.stringify(i.nodes).includes('Nuestra historia')) ? { ...i, cx: i.cx + 92 } : i);
      items = items.map(i => (i.type === 'img' && fileOf(i).startsWith('a9d8b02b') && i.cy > 4700) ? { ...i, cx: i.cx + 48, cy: i.cy + 34, w: i.w * .85, h: i.h * .85, inner: i.inner && { ...i.inner, x: i.inner.x * .85, y: i.inner.y * .85, w: i.inner.w * .85, h: i.inner.h * .85 } } : i);
    }
    if (pg.key === 'pases') {
      const iBack = items.findIndex(i => i.type === 'img' && fileOf(i).startsWith('fa507e31'));
      const iFront = items.findIndex(i => i.type === 'img' && fileOf(i).startsWith('3ccc0735'));
      items.slice(iBack + 1, iFront).forEach(i => { i.card = true; });
      const back = items[iBack];
      const hinge = back.cy - back.h / 2 + back.h * 0.338;   // donde la solapa se une al cuerpo del sobre
      items.forEach(i => { if (i.type === 'img' && /^(fa507e31|3ccc0735|abb760c8)/.test(fileOf(i))) i.hinge = hinge; });
      const cardTexts = items.filter(i => i.type === 'text' && Math.abs(i.rot) >= 13 && Math.abs(i.rot) <= 16);
      cardTexts.forEach(i => { i.card = true; });
      const cardRot = items.find(i => i.type === 'img' && fileOf(i).startsWith('d6904cd9'))?.rot || 0;
      const photoRot = items.find(i => i.type === 'img' && fileOf(i).startsWith('10e9cf89'))?.rot || 0;
      items.forEach(i => { if (i.card) i.envRot = i.type === 'img' && fileOf(i).startsWith('10e9cf89') ? photoRot : cardRot; });
      items = items.filter(i => !cardTexts.includes(i));
      items.splice(items.findIndex(i => i.type === 'img' && fileOf(i).startsWith('3ccc0735')), 0, ...cardTexts);
    }
    // fondo de papel: primer elemento a tamaño completo
    let bgImg = '';
    if (items[0]?.type === 'img' && items[0].w >= sec.w - 2 && items[0].h >= sec.h - 2) bgImg = fileOf(items.shift());
    const shapes = sec.bgs.filter(b => !(b.w >= sec.w - 2 && b.h >= sec.h - 2)).map(b => ({ ...b, type: 'shape', z: b.order + 0.5 }));
    // "Confirma Asistencia": el anillo azul interior pasa a ser un filete dorado
    if (sec.id === 'PBF5bst389QZ7wn9') {
      const rings = shapes.filter(b => b.cy < 1000 && /10, 83, 156/.test(b.bg)).sort((a, b) => b.w - a.w);
      if (rings[1]) rings[1].ringGold = true;
    }
    // conservar el orden de apilado original (los textos de la tarjeta del sobre ya fueron reubicados)
    const seq = [];
    items.forEach((it, i) => seq.push({ ...it, _o: i }));
    for (const sh of shapes) {
      let idx = 0;
      seq.forEach((x, i) => { if (x.z < sh.z) idx = i + 1; });
      seq.splice(idx, 0, sh);
    }
    let html = '';
    // Invitación: la tarjeta y sus textos forman un grupo que sale del sobre
    let group = null;
    if (sec.id === 'PB0GJM2WTlslSxWs') {
      const card = seq.find(i => i.type === 'img' && fileOf(i).startsWith('3c705780') && i.cy < 1000);
      if (card) group = { card, test: i => i === card || (i.cy > card.cy - card.h / 2 && i.cy < card.cy + card.h / 2 && i.cx > card.cx - card.w / 2 && i.cx < card.cx + card.w / 2 && i.z > card.z && !(i.type === 'img' && /^(c2564ed8|3ccc0735|fa507e31)/.test(fileOf(i)))), html: '' };
    }
    const seen = new Set();
    const pendingShadow = {};
    const isTransparent = (ns) => { let any = false, all = true; (function f(a) { for (const n of a) { if (n.kids) f(n.kids); else if (n.ff && (n.html || '').trim()) { any = true; if (!/rgba\(0, 0, 0, 0\)|transparent/.test(n.fill || n.col)) all = false; } } })(ns); return any && all; };
    for (const it of seq) {
      if (it.op < 0.05) continue;
      const inGroup = group && group.test(it);
      const before = html;
      if (it.type === 'shape') { const r = renderShape(it); defs += r.defs; html += r.html; }
      else if (it.type === 'img') { const r = renderImg(it); defs += r.defs; html += r.html; }
      else if (it.type === 'text') {
        const pos = `${Math.round(it.cx)},${Math.round(it.cy)}`;
        if (isTransparent(it.nodes)) { const sh = (function f(a) { for (const n of a) { if (n.kids) { const r = f(n.kids); if (r) return r; } else if (n.shadow && n.shadow !== 'none') return n.shadow; } })(it.nodes); if (sh) pendingShadow[pos] = sh; continue; }
        const sig = JSON.stringify([pos, it.nodes]);
        if (seen.has(sig)) continue;
        seen.add(sig);
        html += renderText(it, pendingShadow[pos]);
      } else if (it.type === 'svg') {
        html += renderSvg(it);
      }
      if (MOBILE[sec.id] && !inGroup && html.length > before.length) { const rid = assign(sec.id, it); html = before + tagFirst(html.slice(before.length), rid).replaceAll('data-r="@"', `data-r="${rid}"`); }
      if (inGroup) {
        const piece = html.slice(before.length);
        html = before;
        if (!group.placed) { group.placed = true; html += '<!--GROUP-->'; }
        group.html += piece;
      }
    }
    if (group?.placed) {
      html = html.replace('<!--GROUP-->', `<div class="el group card-out"${MOBILE[sec.id] ? ' data-r="n"' : ''} style="left:0;top:0;width:${sec.w}px;height:${r1(sec.h)}px;--ox:${r1(group.card.cx)}px;--oy:${r1(group.card.cy)}px">${group.html}</div>`);
    }
    // Pases: la tarjeta y la foto van en un contenedor recortado con la forma del frente del sobre,
    // así nunca se dibujan delante de él (Safari a veces altera el orden de las capas al animar)
    html = html.replace(/<!--ENV-IN-->([\s\S]*?)(?=<div data-r="([^"]*)" class="el img env")/, (m, inner, rid) =>
      `<div class="env-content" data-r="${rid}" style="clip-path:${ENV_POCKET_CLIP}">${inner.replace(/ data-r="[^"]*"/g, '')}</div>`);
    html += (OVERLAYS[sec.id] || []).map(o => MOBILE[sec.id] ? tagFirst(o, assign(sec.id, overlayBox(o))) : o).join('\n');
    const fit = sec.h < 800 ? ' fit' : '';
    const imgDir = path.join(ROOT, 'sitio/assets/img');
    const allImgs = await fs.readdir(imgDir);
    const file = (k) => typeof k === 'string' ? (allImgs.find(f => f.startsWith(k) && f.endsWith('.webp')) || allImgs.find(f => f.startsWith(k))) : fileOf(k);
    const mobileHtml = MOBILE[sec.id] ? layoutHtml(sec.id, r1(sec.h), { items: sec.items, file }) : '';
    secs += `<section class="stage-wrap${fit}${MOBILE[sec.id] ? ' has-m' : ''}" data-sec="${sec.id}" style="--h:${r1(sec.h)}"><div class="stage" style="height:${r1(sec.h)}px${bgImg ? `;background-image:url(assets/img/${bgImg})` : ''}">${html}</div></section>\n${mobileHtml}\n`;
  }
  views += `<main class="view" id="${pg.key}" data-title="${pg.label}">${secs}</main>\n`;
}

const nav = PAGES.map(p => `<a href="#${p.key}" data-view="${p.key}">${p.label}</a>`).join('');
let out = `<!doctype html>
<html lang="es">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>María José & Luis · 06 marzo 2027</title>
<meta name="description" content="Invitación a la boda de María José & Luis Estuardo: sábado 6 de marzo de 2027. Ceremonia en la Iglesia Santo Domingo y recepción en el Museo La Merced, Ciudad de Guatemala.">
<meta property="og:type" content="website">
<meta name="twitter:card" content="summary_large_image">
<meta property="og:title" content="María José & Luis · Nuestra boda">
<meta property="og:description" content="06 de marzo de 2027 · Ciudad de Guatemala">
<meta property="og:image" content="${SITE_URL}assets/og.jpg">
<meta property="og:url" content="${SITE_URL}">
<meta name="theme-color" content="#0E1C33">
<link rel="preload" href="assets/fonts/GreatVibes-normal-400-latin.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="assets/fonts/CormorantGaramond-normal-500-latin.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="fonts.css">
<link rel="stylesheet" href="styles.css">
</head>
<body>
<header class="topbar"><nav aria-label="Secciones">${nav}</nav></header>
<h1 class="sr-only">María José &amp; Luis Estuardo · Nuestra boda · 6 de marzo de 2027, Ciudad de Guatemala</h1>
<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>${defs}</defs></svg>
${views}
<script src="config.js"></script>
<script src="app.js"></script>
</body>
</html>
`;
// fecha límite para confirmar (el diseño de Canva decía 10 de febrero)
out = out.replace('antes del 10 de febrero', 'antes del 5 de febrero');
const DIR = path.join(ROOT, CIVIL ? 'sitio/civil' : 'sitio');
const FECHA = CIVIL ? 'Boda civil · 09 de enero de 2027' : '06 de marzo de 2027';
if (CIVIL) {
  out = finish(out);
  for (const [, ref] of out.matchAll(/(?:src|href)="([^"?]+\.(?:js|css))[^"]*"/g)) {
    const v = createHash('sha1').update(await fs.readFile(path.join(DIR, ref))).digest('hex').slice(0, 8);
    out = out.replace(new RegExp(`"${ref.replaceAll('.', '\\.')}(\\?[^"]*)?"`), `"${ref}?v=${v}"`);
  }
  await fs.writeFile(path.join(DIR, 'boda-civil.ics'), ICS);
}
await fs.writeFile(path.join(DIR, 'index.html'), out);
console.log('index.html', (out.length / 1024).toFixed(0) + 'KB');

// Versiones por número de pases: pases-1.html … pases-6.html (mismo sitio, con el número ya puesto)
for (let n = 1; n <= 6; n++) {
  const txt = n === 1 ? '1 pase' : `${n} pases`;
  const v = out
    .replace(/<script src="config\.js/, `<script>window.BODA_PASES = ${n};</script>\n$&`)
    .replace(/<title>[^<]*<\/title>/, `<title>María José & Luis · Hemos reservado ${txt} para ti</title>`)
    .replace(/<meta property="og:description" content="[^"]*">/, `<meta property="og:description" content="${FECHA} · Hemos reservado ${txt} para ti">`);
  await fs.writeFile(path.join(DIR, `pases-${n}.html`), v);
}
console.log('versiones pases-1 … pases-6');
