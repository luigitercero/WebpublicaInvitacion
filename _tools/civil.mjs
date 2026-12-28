// Boda civil: mismo diseño que la invitación principal, con otros datos.
// build.mjs usa adaptModel() sobre el modelo de Canva y finish() sobre el HTML → sitio/civil/
import { MOBILE } from './mobile.mjs';

const LUGAR = 'Casa Loma Linda';
const BUSCAR = encodeURIComponent('Eventos Loma Linda, Aldea Chixolis, San Lucas Sacatepéquez, Guatemala');   // dirección para el calendario
// Eventos Loma Linda en Google Maps. Waze abre el mismo lugar con el identificador de Google (place) y sus coordenadas
const GOOGLE_MAPS = 'https://www.google.com/maps/place/Eventos+Loma+Linda/@14.6335835,-90.6503102,17z/data=!3m1!4b1!4m6!3m5!1s0x85890b2b87fd6871:0xe7b0b906fca4a2eb!8m2!3d14.6335835!4d-90.6503102!16s%2Fg%2F11gl0xgjyp';
const WAZE = 'https://ul.waze.com/ul?place=ChIJcWj9hysLiYUR66Kk_Aa5sOc&ll=14.6335835%2C-90.6503102&navigate=yes';
const SITE = 'https://luigitercero.github.io/WebpublicaInvitacion/';

const INVITA = 'PB0GJM2WTlslSxWs';
// Ceremonia y recepción son en el mismo lugar: un solo cuadro azul, con la información en el arco
// y el medallón de las copas integrado (estilos en sitio/civil/civil.css)
const tarjeta = (cls) => `<article class="civil-card${cls}">
  <header class="cc-head">
    <h2>Ceremonia&nbsp;civil y&nbsp;recepción</h2>
    <p class="cc-date">Sábado 09 de enero 2027</p>
  </header>
  <div class="cc-arch"><div class="cc-paper">
    <img class="cc-rings" src="assets/img/civil-anillos.svg" alt="" width="120" height="104">
    <p class="cc-at">Te esperamos en</p>
    <h3>Casa <span>Loma&nbsp;Linda</span></h3>
    <a class="cc-map map-link" href="${GOOGLE_MAPS}" data-waze="${WAZE}" data-place="${LUGAR}" target="_blank" rel="noopener" aria-label="Ubicación: San Lucas Sacatepéquez">San Lucas Sacatepéquez</a>
  </div></div>
  <div class="cc-toast">
    <img class="cc-roses" src="assets/img/80183c705c2ed7d7b0a79c6098f3c7d2.webp" alt="" width="566" height="392">
    <img class="cc-cups" src="assets/img/abb62a0af3ee18b5.svg" alt="">
    <p>¡Esperamos celebrar juntos!</p>
  </div>
</article>`;

/** Escritorio: quita los enlaces de mapa de las dos tarjetas originales y pone la tarjeta única. */
export function adaptOverlays(overlays) {
  overlays[INVITA] = [
    `<div class="el civil-wrap" style="left:57px;top:1096px;width:910px;height:930px">${tarjeta('')}</div>`,
    ...overlays[INVITA].filter(o => !o.includes('map-link')),
  ];
}

/** Cambia el texto de un elemento conservando su tipografía. `wide` agranda la caja para textos más largos. */
function setText(it, html, { wide = 1, scale = 1, ...pos } = {}) {
  const leaf = (ns) => { for (const n of ns) { if (n.ff && !n.kids) return n; const r = n.kids && leaf(n.kids); if (r) return r; } };
  it.nodes = [{ ...leaf(it.nodes), html }];
  it.ow *= wide; it.scale = (it.scale || 1) * scale;
  Object.assign(it, pos);
}
const setImg = (it, file, pos = {}) => { Object.assign(it, { local: 'assets/' + file, clipDef: null }, pos); it.inner = { x: 0, y: 0, w: it.w, h: it.h }; };

export function adaptModel(model) {
  const [ini, , inv, conf] = Object.values(model.pages).flatMap(p => p.sections);
  const at = (sec, ...zs) => sec.items.filter(i => zs.includes(i.z));
  const drop = (sec, ...zs) => { sec.items = sec.items.filter(i => !zs.includes(i.z)); };
  const text = (sec, zs, html, o) => at(sec, ...zs).forEach(i => setText(i, html, o));

  text(ini, [9], '09 enero 2027');
  text(ini, [10, 11], 'nuestra boda civil', { wide: 1.5, scale: .88 });

  text(inv, [14], 'Con la bendición de<br>nuestros padres');
  // "Detalles del evento" en corinto
  const corinto = (ns) => ns.forEach(n => { if (n.kids) corinto(n.kids); else if (n.col && !/^rgba\(.*, 0\)$/.test(n.col)) { n.col = n.fill = 'rgb(110, 26, 43)'; } });
  at(inv, 137, 138, 139).forEach(i => corinto(i.nodes));
  // Las tarjetas de Ceremonia y Recepción y el círculo de las copas pasan a un solo cuadro
  inv.items = inv.items.filter(i => !(i.z >= 23 && i.z <= 57));
  inv.bgs = inv.bgs.filter(b => !(b.cy > 1000 && b.cy < 1620 || (b.cx > 480 && b.cx < 980 && b.cy > 1200 && b.cy < 2000)));
  MOBILE[INVITA] = MOBILE[INVITA].filter(b => b.r !== 'd' && b.r !== 'e').map(b => b.r === 'c' ? { html: tarjeta(' m-card m-reveal m-rise') } : b);
  // Itinerario: tres momentos en lugar de cinco
  drop(inv, 90, 92, 95, 97, 100, 102, 105, 106);
  const label = at(inv, 96)[0];
  for (const [z, html] of [[94, 'LLEGADA DE<br>INVITADOS'], [98, 'RECEPCIÓN<br>Y COMIDA'], [96, 'CEREMONIA<br>CIVIL']]) {
    const it = at(inv, z)[0], cx = it.cx;
    if (it !== label) Object.assign(it, structuredClone(label), { z, cx });
    setText(it, html, { wide: 1.6, scale: 1.12 });
  }
  text(inv, [99], '2:30 pm', { wide: 1.8, scale: 1.2 });
  text(inv, [101], '3:00 pm', { wide: 1.8, scale: 1.2 });
  text(inv, [103], '5:00 pm', { wide: 1.8, scale: 1.2 });
  setImg(at(inv, 107)[0], 'civil-casa.svg', { w: 55, h: 49, cy: 3655 });
  { const mesa = at(inv, 104)[0]; mesa.w *= .84; mesa.h *= .84; setImg(mesa, 'c708cbeaeff3cc9a.png', { cx: 569, cy: 3655 }); }
  Object.assign(at(inv, 108)[0], { cy: 3687 });
  // Regalos: solo Cemaco
  drop(inv, 150, 151, 152, 153, 154, 155);
  at(inv, 147, 148).forEach(i => { i.cy = 4682; i.scale *= 1.2; });
  text(inv, [149], 'Estamos muy emocionados de celebrar este día con ustedes. Si desean hacernos un regalo, pueden encontrar nuestras sugerencias en el enlace');

  text(conf, [17], 'lo antes posible');
}

const evento = 'Llegada 2:30 pm. Ceremonia civil de 3:00 a 4:00 pm. Recepción y comida de 5:00 pm en adelante. Código de vestimenta: formal.';
const gcal = 'https://calendar.google.com/calendar/render?' + [
  'action=TEMPLATE', `text=${encodeURIComponent('Boda civil de María José & Luis')}`, 'dates=20270109T203000Z/20270110T020000Z',
  `details=${encodeURIComponent(evento)}`, `location=${BUSCAR}`, 'ctz=America/Guatemala'].join('&');

export const ICS = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Boda Maria Jose y Luis//ES', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH',
  'BEGIN:VEVENT', 'UID:civil-20270109@boda-mariajose-luis', 'DTSTAMP:20261227T000000Z', 'DTSTART:20270109T203000Z', 'DTEND:20270110T020000Z',
  'SUMMARY:Boda civil de María José & Luis', 'LOCATION:Eventos Loma Linda\\, Aldea Chixolis\\, San Lucas Sacatepéquez\\, Guatemala', `DESCRIPTION:${evento.replace(/,/g, '\\,')}`,
  'BEGIN:VALARM', 'TRIGGER:-P1D', 'ACTION:DISPLAY', 'DESCRIPTION:Mañana es la boda civil de María José & Luis', 'END:VALARM',
  'END:VEVENT', 'END:VCALENDAR', ''].join('\r\n');

/** Ajusta enlaces, encabezado y rutas del HTML ya generado. Falla si algo del diseño base cambió de nombre. */
export function finish(html) {
  const rep = (re, to) => { if (!html.match(re)) throw new Error('civil: no se encontró ' + re); html = html.replace(re, to); };
  rep(/<title>[^<]*/, '<title>María José & Luis · Boda civil · 09 enero 2027');
  rep(/(<meta name="description" content=")[^"]*">/, `$1Invitación a la boda civil de María José & Luis Estuardo: sábado 9 de enero de 2027, 2:30 pm, en ${LUGAR}.">\n<meta name="robots" content="noindex">`);
  rep(/(og:title" content=")[^"]*/, '$1María José & Luis · Nuestra boda civil');
  rep(/(og:description" content=")[^"]*/, (_, a) => `${a}09 de enero de 2027 · ${LUGAR}`);
  rep(/(og:url" content=")[^"]*/, `$1${SITE}civil/`);
  rep(/Nuestra boda · 6 de marzo de 2027, Ciudad de Guatemala/, `Nuestra boda civil · 9 de enero de 2027, ${LUGAR}`);
  rep(/https:\/\/calendar\.google\.com[^"]*/, gcal);
  rep(/href="boda\.ics" download="[^"]*"/, 'href="boda-civil.ics" download="Boda-Civil-MariaJose-Luis.ics"');
  rep(/Con la bendición de Dios y de nuestros padres/, 'Con la bendición de nuestros padres');
  rep(/<li class="el-regalo" data-regalo="[123]">.*\n\s*/g, '');
  rep(/sugerencias en los enlaces\./, 'sugerencias en el enlace.');
  rep(/¿Podrás asistir a nuestra boda\?/, '¿Podrás asistir a nuestra boda civil?');
  rep(/<\/head>/, '<link rel="stylesheet" href="civil.css?v=5"></head>');
  // pantalla de entrada: el toque para abrir también inicia la música (sitio/civil/entrada.js)
  rep(/<body>/, `<body>
<noscript><style>.entrada { display: none; }</style></noscript>
<button class="entrada" id="entrada" type="button" aria-label="Abrir la invitación a la boda civil de María José y Luis">
  <span class="en-solapa"></span>
  <img class="en-sello" src="assets/img/abb760c8fd53fc8782e27293a68f586e.webp" alt="" width="800" height="800">
  <span class="en-texto"><span class="en-nombres">María José &amp; Luis</span><span class="en-boda">Nuestra boda civil</span><span class="en-para" hidden></span><span class="en-toca">Toca para abrir la invitación</span></span>
</button>`);
  rep(/<script src="app\.js">/, '<script src="entrada.js"></script>\n<script src="app.js">');
  // la página vive en sitio/civil/ y comparte imágenes, estilos y programa con la principal
  html = html.replace(/(["(])(assets\/|fonts\.css|styles\.css|app\.js)/g, '$1../$2');
  return html;
}
