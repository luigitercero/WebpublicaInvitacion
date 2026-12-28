# Boda María José & Luis: sitio web nativo

Versión en HTML, CSS y JS propios del sitio de Canva (https://gazelle-hlgd3t.my.canva.site/).
Tiene el mismo diseño, pero ya no depende de Canva.

## Estructura

```
sitio/            ← lo que se publica (2.5 MB)
  index.html      una sola página con scroll: Inicio → Pases → Invitación
  styles.css      diseño y animaciones
  app.js          navegación, animaciones al hacer scroll, cuenta regresiva y formulario
  config.js       ← AJUSTES EDITABLES (fecha y envío del formulario)
  assets/         imágenes WebP optimizadas y og.jpg (vista previa al compartir)
_tools/           scripts que extraen el diseño de Canva y generan index.html
_extract/         datos extraídos, imágenes originales y capturas de comparación
_original/        HTML descargado de Canva (referencia)
REVISION.md       revisión del sitio original
```

## Ver el sitio en tu computadora

```bash
python3 -m http.server 8765 --directory sitio
```

Después abre http://localhost:8765

## Publicarlo

`sitio/` es una carpeta estática, así que sirve cualquier hosting gratuito:
- **Netlify Drop**: arrastra la carpeta `sitio` a https://app.netlify.com/drop
- **GitHub Pages**, **Vercel** o **Cloudflare Pages** también funcionan sin configuración.

Cuando ya tengas el dominio final, cambia `og:image` en `index.html` (o en `_tools/build.mjs`) por la URL completa,
por ejemplo `https://tudominio.com/assets/og.jpg`, para que WhatsApp muestre la foto al compartir el enlace.

## Confirmación de asistencia → Excel

Cada confirmación se guarda como una fila en una Hoja de cálculo de Google. Además, se actualiza solo el archivo
**`Confirmaciones Boda.xlsx`** en tu Google Drive, que se abre directo en Excel. Si instalas Google Drive para escritorio,
lo tendrás también en tu Mac.

Columnas: Fecha, Nombre, ¿Asistirá?, Personas, Nombres de asistentes, Pases en la invitación, Invitado (enlace) y Evento.

1. Crea una Hoja de cálculo de Google, por ejemplo "Confirmaciones Boda".
2. Ve a *Extensiones → Apps Script*, pega el contenido de [`rsvp/Code.gs`](rsvp/Code.gs) y guarda.
3. Ve a *Implementar → Nueva implementación → Aplicación web*. Elige *Ejecutar como: Yo* y *Acceso: Cualquier persona*, luego Implementar y Autorizar.
4. Copia la URL que termina en `/exec` y pégala en `sitio/config.js`, en `rsvp.endpoint`.
5. En Apps Script, ejecuta una vez la función `crearHojas`: deja listas las hojas **Boda civil** y **Boda religiosa** y crea el `.xlsx`.
6. Si cambias el código después: *Implementar → Administrar implementaciones → Editar → Nueva versión* (la URL se conserva).

## Mesas de regalos (editables)

En `sitio/config.js` puedes cambiar el texto de cada mesa y pegar el enlace de tu lista:

```js
regalos: [
  { texto: 'Bodas Cemaco', enlace: 'https://…' },
  { texto: 'Bodas Max',    enlace: '' },   // sin enlace: solo se muestra el texto
  …
]
```

Los que tienen enlace se vuelven clicables y se subrayan en dorado.

## Música de fondo

En `sitio/config.js`, dentro de `musica`:

- **`soundcloud`**: enlace de la canción en SoundCloud. Ahora es "Beauty and the Beast · La Bella y la Bestia",
  versión en violín, de 2:33, que se repite en bucle. Para cambiarla, pega otro enlace de SoundCloud.
- **`archivo`**: tu propio mp3 (`sitio/assets/musica.mp3`). Se usa solo si `soundcloud` está vacío.
- **`volumen`**: de 0 a 1 (0.35 por defecto).

Funcionamiento:
- Al dar **"Click Aquí"** en el sobre, la música intenta empezar con una entrada suave.
- Muchos navegadores, sobre todo en iPhone, exigen que el primer toque sea dentro del reproductor de SoundCloud.
  En ese caso aparece una tarjeta azul con dorado que dice "Toca ▶ para escuchar nuestra canción".
  Después de ese toque, la tarjeta se esconde sola.
- El botón dorado de la esquina pausa o reanuda la música, y el sitio recuerda si el invitado la apagó.
- Se pausa sola si el invitado cambia de pestaña.
- Junto al botón aparece el crédito "♪ Música en SoundCloud", que enlaza a la canción.

Con un mp3 propio la música empieza directo con el clic del sobre, sin la tarjeta intermedia.
Las canciones de Disney tienen derechos de autor: usa versiones publicadas en plataformas (como SoundCloud) o con licencia.

## Pases personalizados

Hay una versión de la invitación para cada número de pases. Comparte con cada familia el enlace que le corresponde:

| Pases | Enlace |
|---|---|
| 1 | `https://tudominio.com/pases-1.html` |
| 2 | `https://tudominio.com/pases-2.html` |
| 3 | `https://tudominio.com/pases-3.html` |
| 4 | `https://tudominio.com/pases-4.html` |
| 5 | `https://tudominio.com/pases-5.html` |
| 6 | `https://tudominio.com/pases-6.html` |

- La tarjeta dice "Hemos reservado para ti **N pases**" y cambia sola entre "pase" y "pases".
- Al compartir el enlace por WhatsApp, la vista previa ya dice "Hemos reservado N pases para ti".
- En el formulario, el número de personas no puede ser mayor que los pases. Además, el Excel registra cuántos pases tenía la invitación.
- Para poner el nombre de la familia, agrega `?para=...`, por ejemplo `pases-4.html?para=Familia%20López`.
- La página principal (`index.html`) muestra 1 pase. Ahí también funciona `?pases=8` si alguna vez necesitas más de 6.
- Para regenerar las versiones, corre `node _tools/build.mjs`, que crea `index.html` y `pases-1…6.html`.

## Boda civil

Invitación aparte con el mismo diseño, en `sitio/civil/` (se abre en `…/WebpublicaInvitacion/civil/`). La página principal
no la enlaza y los buscadores no la muestran, pero cualquiera que tenga el enlace puede abrirla.

- **Textos, horarios, lugar y mapa:** en `_tools/civil.mjs`. Después corre `node _tools/build.mjs --civil`.
- **Cuenta regresiva, regalos, música y confirmaciones:** en `sitio/civil/config.js`.
- **Música:** empieza al tocar el sobre de Inicio ("Click Aquí"). En iPhone, SoundCloud puede pedir otro toque en ▶; para evitarlo, pon un mp3 en `sitio/civil/assets/musica.mp3` y deja `soundcloud: ''`.
- **Pases:** `civil/pases-1.html` … `civil/pases-6.html`, y también `?para=Familia%20López`.
- Cada boda guarda sus confirmaciones en su propia hoja del mismo libro: **Boda civil** y **Boda religiosa**.

## Versión para celular

En pantallas de hasta 700 px el sitio se reacomoda solo:
- **Bloques ampliados:** la portada, el sobre de Pases, la tarjeta de pases, Ceremonia, Recepción, las copas, la cuenta regresiva,
  las fotos, el formulario y la foto final se muestran uno debajo de otro, cada uno ampliado al ancho de la pantalla.
- **Tarjetas nativas** con texto real para las partes con mucho texto: los padres, el itinerario, el código de vestimenta,
  solo adultos y regalos.
- Ningún texto queda por debajo de 10 px; antes, 30 textos medían entre 4 y 9 px.

Los bloques y las tarjetas se definen en `_tools/mobile.mjs`. En escritorio, Inicio y Pases caben completos en la pantalla.

## Rendimiento y detalles prácticos

- **Peso en celular:** unos 1.2 MB al entrar y unos 2.4 MB recorriendo toda la invitación.
- **SoundCloud** (≈1 MB) se descarga solo cuando el invitado abre el sobre o toca el botón de música.
- **Tipografías** alojadas en `sitio/assets/fonts` (licencia libre SIL OFL), sin depender de Google Fonts.
- **Agregar al calendario:** debajo de la cuenta regresiva hay un botón para Google Calendar y otro para Apple/Outlook,
  que usa el archivo `sitio/boda.ics` con la ceremonia y la recepción y un recordatorio un día antes.
- **Ubicaciones:** al tocar "Ubicación" o "Centro histórico de la Ciudad", el invitado elige entre Google Maps y Waze.
- **Accesibilidad y buscadores:** hay un título principal oculto, descripción de la página y texto alternativo en las fotos.

## Paleta y tipografías

Todo usa tres colores principales sobre un fondo marfil:

| Rol | Color |
|---|---|
| Azul marino | `#172A4A` (barra y sombras: `#0E1C33`) |
| Corinto | `#6E1A2B` (claro: `#8C2F3F`) |
| Dorado antiguo | `#B08D57` (claro: `#D9C28F`) |
| Marfil (fondo) | `#F7F2E8` |
| Texto | `#1E2A3F` |

- `_tools/build.mjs` lleva automáticamente cada color del diseño a esta paleta (función `pal`).
- `_tools/palette.py` cambia las rosas a corinto y las hojas a verde oliva.
- Las tipografías se redujeron a tres: **Great Vibes** (script), **Cormorant Garamond** (serif) y **Josefin Sans** (sans).

## Animaciones

- Es una sola página. En la portada, "Click Aquí" (o el sobre) hace saltar el sello y lleva a Pases. Desde ahí se baja con scroll hasta la Invitación. El menú lleva a cada sección y marca en cuál estás.
- Toques de La Bella y la Bestia: pétalos de rosa corinto que caen, destellos dorados (en la portada, la campana con la rosa y la cuenta regresiva) y la frase "Érase una vez… nuestra historia". Se desactivan con `magia: false` en `config.js`.
- La página cierra con la firma "Familia Azurdia Estrada" después de la foto.
- Los elementos aparecen escalonados al hacer scroll.
- Los títulos en letra script se "escriben" de izquierda a derecha.
- Las flechas con corazón se dibujan.
- Las rosas aparecen y se mecen suavemente.
- El sello de cera se estampa.
- Las fotos caen como polaroid.
- En **Pases**, la foto y la tarjeta salen del sobre.
- La cuenta regresiva es propia (antes era un widget externo) y cuenta hasta el 06/03/2027 a las 14:20.
- Si el dispositivo pide reducir el movimiento, se usan solo fundidos suaves.
- La tarjeta de la invitación sale del sobre.

Las animaciones de Canva vienen compiladas en su JavaScript y no se pueden copiar exactas, así que son recreaciones.

## Textura de los sobres

Los sobres azules llevan una textura de rosas en relieve, tomada de `assets-fuente/textura-sobre-rosas.webp`.
Se mantienen la forma, los pliegues y el forro de cada sobre. La intensidad del relieve se ajusta con `GAIN` y `TINT`
en `_tools/envelope_texture.py`.

## Tipografías

Las fuentes de Canva (varias son de Canva Pro) no se pueden usar fuera de Canva, así que se cambiaron por
equivalentes gratuitas de Google Fonts. La tabla está en `FONT_MAP`, dentro de `_tools/build.mjs`.

| Original en Canva | Sustituta |
|---|---|
| Euphoria Script, Belleza, Alice | las mismas (son gratuitas) |
| The Seasons (formulario) | Cormorant Garamond |
| Bakerie (menú, "Click Aquí") | Caveat |
| Buffalo, Fiona, MoonTime, Elowen y otras | Dancing Script, Josefin Sans, Allura, Great Vibes, Parisienne, Alex Brush, Playball, Bodoni Moda |

Si compras alguna de las originales, agrégala con `@font-face` y cámbiala en `FONT_MAP`.

## Regenerar desde Canva

Si editas el diseño en Canva y quieres volver a generar el sitio:

```bash
cd _tools && npm install
node extract.mjs                       # lee el sitio de Canva con Chrome → _extract/model.json
python3 fetch_images.py && python3 optimize.py   # descarga y optimiza imágenes
python3 envelope_texture.py                     # aplica la textura de rosas en relieve a los sobres
python3 palette.py                              # rosas a corinto y hojas a oliva
node build.mjs                         # genera sitio/index.html
```

Los textos de los widgets (formulario, cuenta regresiva) y los enlaces están en `OVERLAYS`, dentro de `_tools/build.mjs`.

## Animación del sobre (Pases)
Clic en el sobre de Inicio → la página baja a Pases y, al terminar de bajar, el mismo sobre cerrado de Inicio
se abre ahí: se rompe el sello, se levanta la solapa, el sobre queda abierto y vacío, y luego salen la tarjeta y la foto
(también ocurre si se llega a Pases haciendo scroll). `build.mjs` pone encima del sobre abierto una copia del sobre
cerrado (cuerpo, solapa y sello: clases `envc-*`) y separa el sobre abierto en cuerpo y solapa (`env-body`, `env-flap`);
`app.js` agrega `env-open` a `#pases`; los tiempos están en `styles.css` ("Sobre de Pases").
Prueba: `cd _tools && node envtest.mjs <carpeta>` guarda capturas de la secuencia.
