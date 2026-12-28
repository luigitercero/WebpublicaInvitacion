// Versión para celular de la sección "Invitación".
// - Bloques "region": una parte del diseño (en coordenadas del lienzo de 1024 px) que en celular
//   se muestra sola y ampliada al ancho de la pantalla (los mismos elementos se mueven ahí con JS).
// - Bloques "native": tarjetas rediseñadas con texto real, para partes con mucho texto pequeño.

export const MOBILE = {
  // Inicio: sobre y textos en dos bloques, cada uno ampliado al ancho del celular
  PBn41dzNX4PccLFM: [
    { r: 'a', x: 70, y: 40, w: 760, h: 470 },    // sobre con rosas y "Click Aquí"
    { r: 'b', x: 230, y: 455, w: 580, h: 285 },  // NUESTRA BODA, nombres, fecha, "Érase una vez"
  ],
  // Pases: sobre, nube de "Detalles" y la tarjeta de pases por separado
  PBJQcyF8ckKw0hGC: [
    { r: 'a', x: 300, y: 0, w: 560, h: 685 },   // sobre (incluye el sello de la solapa abierta)
    { r: 'c', x: 650, y: 465, w: 310, h: 180 },
    { r: 'b', x: 15, y: 370, w: 450, h: 330 },
  ],
  PB0GJM2WTlslSxWs: [
    { r: 'a', x: 150, y: 20, w: 600, h: 640 },     // sobre con rosas (la tarjeta va nativa)
    { native: 'invitacion' },
    { r: 'b', x: 10, y: 630, w: 1000, h: 390 },    // "Detalles del evento"
    { r: 'c', x: 30, y: 990, w: 515, h: 640 },     // Ceremonia
    { r: 'd', x: 450, y: 1255, w: 555, h: 675 },   // Recepción
    { r: 'e', x: 45, y: 1610, w: 490, h: 500 },    // copas
    { r: 'f', x: 70, y: 2280, w: 930, h: 580 },    // cuenta regresiva
    { r: 'g', x: 50, y: 2950, w: 960, h: 690 },    // polaroids y sello
    { native: 'itinerario' },
    { r: 'h', x: 120, y: 3840, w: 870, h: 640 },   // sobre de vestimenta con sello
    { native: 'vestimenta' },
    { native: 'adultos' },
    { native: 'regalos' },
  ],
  PBF5bst389QZ7wn9: [
    { r: 'i', x: 20, y: 70, w: 985, h: 840 },      // "Confirma Asistencia"
    { r: 'j', x: 100, y: 990, w: 840, h: 1850 },   // formulario dentro del sobre
    { r: 'k', x: 0, y: 2880, w: 1024, h: 1014 },   // foto y firma
  ],
};

const near = (a, b, t) => Math.abs(a - b) <= t;
const NATIVE_CLAIMS = {
  PB0GJM2WTlslSxWs: [
    ['itinerario', it => it.cx >= 31 && it.cx <= 682 && it.cy >= 3402 && it.cy <= 3764],
    ['vestimenta', it => near(it.rot || 0, -15.5, 1.5) && it.cy > 3950],
    ['adultos', it => near(it.rot || 0, 10.2, 1.5) && it.cy > 3950 && it.cy < 4700],
    ['regalos', it => it.cx >= 597 && it.cx <= 960 && it.cy >= 4440 && it.cy <= 4900],
  ],
};

/** Devuelve el id de bloque donde va el elemento en celular ('n' = lo reemplaza una tarjeta nativa, 'x' = se oculta). */
export function assign(secId, it) {
  const blocks = MOBILE[secId];
  if (!blocks) return null;
  for (const [, test] of NATIVE_CLAIMS[secId] || []) if (test(it)) return 'n';
  const byArea = blocks.filter(b => b.r).sort((p, q) => p.w * p.h - q.w * q.h);
  for (const b of byArea) if (it.cx >= b.x && it.cx <= b.x + b.w && it.cy >= b.y && it.cy <= b.y + b.h) return b.r;
  return 'x';
}

/** Agrega data-r al primer elemento de un fragmento HTML. */
export function tagFirst(html, rid) {
  return html.replace(/^(\s*<(?:div|a|p|form)\b)/, `$1 data-r="${rid}"`);
}

/** Caja (centro) de un overlay escrito como HTML con left/top/width/height. */
export function overlayBox(html) {
  const g = k => +((new RegExp(`${k}:\\s*(-?[\\d.]+)px`).exec(html) || [])[1] || 0);
  return { cx: g('left') + g('width') / 2, cy: g('top') + g('height') / 2, rot: 0 };
}

export function layoutHtml(secId, secH, ctx) {
  const blocks = MOBILE[secId];
  if (!blocks) return '';
  const parts = blocks.map(b => b.r
    ? `<div class="m-region" data-region="${b.r}" data-x="${b.x}" data-y="${b.y}" data-w="${b.w}" data-h="${b.h}"></div>`
    : b.html || NATIVES[b.native](ctx));
  return `<div class="m-layout" data-for="${secId}" data-h="${secH}" hidden>${parts.join('\n')}</div>`;
}

const img = (src, cls = '', alt = '') => `<img src="assets/img/${src}" class="${cls}" alt="${alt}" loading="lazy" decoding="async">`;

const NATIVES = {
  invitacion: ({ file }) => `
<article class="m-card m-invite m-reveal m-rise" style="--paper:url(assets/img/${file('bf3fcfb9')})">
  <p class="m-intro">Deseamos compartir con ustedes la alegría de nuestro matrimonio</p>
  <h2 class="m-names"><span>María José</span><span class="m-amp">&amp;</span><span>Luis Estuardo</span></h2>
  <p class="m-intro">Con la bendición de Dios y de nuestros padres</p>
  <div class="m-parents">
    <p>Ana Lucrecia Bonilla Rojas<br>Julio José Estrada Aldana</p>
    <p>Dora Patricia Cárcamo Sánchez<br>${img(file('e11fcbbe'), 'm-cross', 'En memoria')} Carlos Estuardo Azurdia Argueta</p>
  </div>
</article>`,

  itinerario: ({ items, file }) => {
    const inBanner = it => it.cx >= 31 && it.cx <= 682 && it.cy >= 3402 && it.cy <= 3764;
    const plain = it => (function f(ns) { return ns.map(n => n.kids ? f(n.kids) : (n.br ? ' ' : (n.html || n.t || ''))).join(''); })(it.nodes).replace(/<br>/g, ' ').replace(/\s+/g, ' ').trim();
    const texts = items.filter(it => it.type === 'text' && inBanner(it));
    const times = texts.filter(t => /^\d{1,2}:\d{2}( [ap]m)?$/.test(plain(t))).sort((a, b) => a.cx - b.cx);
    const labels = texts.filter(t => /^[A-ZÁÉÍÓÚÑ ]+$/.test(plain(t)) && !/Itinerario/i.test(plain(t))).sort((a, b) => a.cx - b.cx);
    const icons = items.filter(it => it.type === 'img' && inBanner(it) && it.w < 120 && it.cy > 3620).sort((a, b) => a.cx - b.cx);
    const rows = times.map((t, i) => `
    <li><span class="m-ico">${icons[i] ? img(file(icons[i]), '', '') : ''}</span><b>${plain(t)}</b><span class="m-what">${labels[i] ? plain(labels[i]).replace('INGRESO NOVIOS', 'Ingreso de los novios').toLowerCase().replace(/^./, c => c.toUpperCase()) : ''}</span></li>`).join('');
    return `
<article class="m-card m-itin m-reveal m-rise">
  <h2 class="m-script">Itinerario</h2>
  <ol class="m-timeline">${rows}
  </ol>
</article>`;
  },

  vestimenta: ({ file }) => `
<article class="m-card m-dress m-reveal m-rise" style="--paper:url(assets/img/${file('bf3fcfb9')})">
  <h2 class="m-caps">Código de vestimenta</h2>
  ${img(file('a2c5cb1f'), 'm-dress-img', 'Ilustración de traje formal')}
  <p class="m-formal">Formal</p>
  <p class="m-small-caps">Colores reservados para los novios</p>
  <ul class="m-swatches">
    <li>${img(file('fca4a19b'))}<span>Corinto</span></li>
    <li>${img(file('f233563b'))}<span>Rojo</span></li>
    <li>${img(file('8588decf'))}<span>Azul marino</span></li>
    <li>${img(file('418df068'))}<span>Beige</span></li>
    <li>${img(file('05cbcfe5'))}<span>Blancos</span></li>
  </ul>
</article>`,

  adultos: ({ file }) => `
<article class="m-card m-adults m-reveal m-rise" style="--paper:url(assets/img/${file('bf3fcfb9')})">
  ${img(file('a5c240b5'), 'm-baby', '')}
  <p class="m-lead">Evento solo para</p>
  <h2 class="m-script m-wine">Adultos</h2>
  <p>Amamos a sus pequeños, pero esta ocasión está pensada solo para adultos.</p>
</article>`,

  regalos: ({ file }) => `
<article class="m-card m-gifts m-reveal m-rise">
  ${img(file('a9d8b02b'), 'm-gift-rose', '')}
  <h2 class="m-script">Regalos</h2>
  <p>Estamos muy emocionados de celebrar este día con ustedes. Si desean hacernos un regalo, pueden encontrar nuestras sugerencias en los enlaces.</p>
  <ul class="m-gift-list">
    <li class="el-regalo" data-regalo="0"><span>Bodas Cemaco</span></li>
    <li class="el-regalo" data-regalo="1"><span>Bodas Max</span></li>
    <li class="el-regalo" data-regalo="2"><span>Bodas Sears</span></li>
    <li class="el-regalo" data-regalo="3"><span>Bodas Simán</span></li>
  </ul>
</article>`,
};
