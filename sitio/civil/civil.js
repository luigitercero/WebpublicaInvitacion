(() => {
  const c = window.CIVIL || {};
  const $ = id => document.getElementById(id);
  const show = (id, text) => { const e = $(id); if (text) e.textContent = text; e.hidden = false; };
  const link = (id, href) => { $(id).href = href; $(id).hidden = false; };
  const TZ = 'America/Guatemala';

  /* Enlace por familia: ?para=Familia%20López&pases=3 */
  const q = new URLSearchParams(location.search);
  const para = (q.get('para') || '').trim().slice(0, 80);
  const pases = Math.min(Math.max(parseInt(q.get('pases'), 10) || 0, 0), 20);
  if (para) show('para', para);
  if (pases) show('pases', pases === 1 ? 'Reservamos 1 lugar para ti.' : `Reservamos ${pases} lugares para ustedes.`);

  /* Fecha y hora */
  let dia = '';
  if (c.fecha) {
    const d = new Date(`${c.fecha}T12:00:00-06:00`);
    const f = new Intl.DateTimeFormat('es-GT', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: TZ }).format(d).replace(',', '');
    dia = f[0].toUpperCase() + f.slice(1);
    show('fecha-acta', dia);
    show('dia', dia);
  }
  if (c.hora) {
    const [h, m] = c.hora.split(':').map(Number);
    show('hora', `${h % 12 || 12}:${String(m || 0).padStart(2, '0')} ${h < 12 ? 'a. m.' : 'p. m.'}`);
  }

  /* Lugar */
  if (c.lugar) show('lugar', c.lugar);
  if (c.direccion) show('direccion', c.direccion);
  if (c.vestimenta) { show('vestimenta', c.vestimenta); show('fila-vestimenta'); }
  if (c.despues) show('despues', c.despues);
  const busca = encodeURIComponent(c.direccion || c.lugar || '');
  if (c.mapa || busca) link('maps', c.mapa || `https://www.google.com/maps/search/?api=1&query=${busca}`);
  if (busca) link('waze', `https://waze.com/ul?q=${busca}&navigate=yes`);

  /* Calendario: solo con fecha y hora definidas */
  if (c.fecha && c.hora) {
    const ini = new Date(`${c.fecha}T${c.hora.padStart(5, '0')}:00-06:00`);
    const fin = new Date(+ini + (c.duracionHoras || 3) * 36e5);
    const z = d => d.toISOString().replace(/[-:]|\.\d{3}/g, '');
    const titulo = 'Boda civil de María José & Luis';
    const donde = [c.lugar, c.direccion].filter(Boolean).join(', ');
    link('gcal', 'https://calendar.google.com/calendar/render?' + new URLSearchParams({ action: 'TEMPLATE', text: titulo, dates: `${z(ini)}/${z(fin)}`, location: donde, ctz: TZ }));
    const esc = s => s.replace(/[\\;,]/g, '\\$&');
    const ics = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Boda civil Maria Jose y Luis//ES', 'BEGIN:VEVENT',
      `UID:civil-${c.fecha}@boda-mariajose-luis`, `DTSTAMP:${z(new Date())}`, `DTSTART:${z(ini)}`, `DTEND:${z(fin)}`,
      `SUMMARY:${titulo}`, `LOCATION:${esc(donde)}`, 'END:VEVENT', 'END:VCALENDAR', ''].join('\r\n');
    link('ics', URL.createObjectURL(new Blob([ics], { type: 'text/calendar;charset=utf-8' })));
  }

  /* Confirmación por WhatsApp */
  if (c.confirmarAntes) $('confirma-texto').textContent = `Por favor confirma antes del ${c.confirmarAntes}.`;
  if (c.whatsapp) {
    const quien = para ? ` Somos ${para}.` : '';
    const wa = t => `https://wa.me/${c.whatsapp.replace(/\D/g, '')}?text=${encodeURIComponent(t)}`;
    link('si', wa(`¡Hola!${quien} Confirmo asistencia a su boda civil.`));
    link('no', wa(`¡Hola!${quien} No podré asistir a su boda civil. ¡Les deseo lo mejor!`));
    $('rsvp').hidden = false;
  }
})();
