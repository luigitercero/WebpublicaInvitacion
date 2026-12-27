// Boda civil: mismo diseño que la invitación principal, con otros datos.
// build.mjs usa adaptModel() sobre el modelo de Canva y finish() sobre el HTML → sitio/civil/
const LUGAR = 'Casa Loma Linda';
const BUSCAR = encodeURIComponent('Casa Jardín Loma Linda, San Lucas Sacatepéquez, Guatemala');   // dirección para el calendario
const PUNTO = '14.63358%2C-90.65031';   // ← coordenadas para Google Maps y Waze (Casa Jardín Loma Linda, Aldea Chixolis)
const SITE = 'https://luigitercero.github.io/WebpublicaInvitacion/';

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
  // Ceremonia
  text(inv, [31], 'CIVIL');
  text(inv, [34], '09 de enero 2027');
  text(inv, [36], `${LUGAR}<br>3:00 a 4:00 pm`);
  setImg(at(inv, 27)[0], 'civil-anillos.svg');
  setImg(at(inv, 28)[0], 'civil-pin.svg');
  // Recepción
  text(inv, [47], 'Casa<br>Loma Linda');
  text(inv, [45], 'San Lucas Sacatepéquez');
  text(inv, [44], '5:00 pm en adelante', { wide: 2.2 });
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
  'SUMMARY:Boda civil de María José & Luis', 'LOCATION:Casa Jardín Loma Linda\\, Aldea Chixolis\\, San Lucas Sacatepéquez\\, Guatemala', `DESCRIPTION:${evento.replace(/,/g, '\\,')}`,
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
  rep(/( class="hit map-link" href=")[^"]*(" data-waze=")[^"]*(" data-place=")[^"]*/g, `$1https://www.google.com/maps/search/?api=1&query=${PUNTO}$2https://waze.com/ul?ll=${PUNTO}&navigate=yes$3${LUGAR}`);
  rep(/Cómo llegar a la iglesia/, 'Cómo llegar a la ceremonia');
  rep(/https:\/\/calendar\.google\.com[^"]*/, gcal);
  rep(/href="boda\.ics" download="[^"]*"/, 'href="boda-civil.ics" download="Boda-Civil-MariaJose-Luis.ics"');
  rep(/Con la bendición de Dios y de nuestros padres/, 'Con la bendición de nuestros padres');
  rep(/<li class="el-regalo" data-regalo="[123]">.*\n\s*/g, '');
  rep(/sugerencias en los enlaces\./, 'sugerencias en el enlace.');
  rep(/¿Podrás asistir a nuestra boda\?/, '¿Podrás asistir a nuestra boda civil?');
  rep(/<\/head>/, '<style>.m-timeline li { grid-template-columns: 68px 78px 1fr; } .m-timeline b { font-size: 22px; white-space: nowrap; }</style>\n</head>');
  // la página vive en sitio/civil/ y comparte imágenes, estilos y programa con la principal
  html = html.replace(/(["(])(assets\/|fonts\.css|styles\.css|app\.js)/g, '$1../$2');
  return html;
}
