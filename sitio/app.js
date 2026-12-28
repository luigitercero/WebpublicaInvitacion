(() => {
  const cfg = window.BODA || {};
  const root = document.documentElement;
  // Con "reducir movimiento" activado no se apagan las animaciones: se usan fundidos suaves sin desplazamiento
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  root.classList.add('anim');
  if (reduce) root.classList.add('soft');

  /* Escala del lienzo de 1024px al ancho de la pantalla */
  const fit = () => {
    const k = document.documentElement.clientWidth / 1024;
    root.style.setProperty('--k', k.toFixed(4));
    // Inicio y Pases: caben completos en la pantalla (ancho y alto)
    root.style.setProperty('--kf', Math.min(k, (innerHeight - 56) / 744).toFixed(4));
  };
  fit();
  addEventListener('resize', fit);

  /* Versión para celular de la Invitación:
     cada bloque del diseño se muestra solo y ampliado; las partes con mucho texto usan tarjetas nativas. */
  const MQ = matchMedia('(max-width: 700px)');
  const moved = [];
  const fitRegions = () => document.querySelectorAll('.m-region').forEach(r => {
    const st = r.firstElementChild; if (!st) return;
    const w = +r.dataset.w, h = +r.dataset.h;
    const rk = Math.min((r.parentElement.clientWidth || innerWidth) / w, 1.2);
    st.style.setProperty('--k', rk.toFixed(4));
    st.style.transform = `scale(${rk})`;
    r.style.height = (h * rk).toFixed(1) + 'px';
  });
  const mobileOn = () => {
    document.querySelectorAll('.m-layout').forEach(layout => {
      const wrap = document.querySelector(`.stage-wrap[data-sec="${layout.dataset.for}"]`);
      const stage = wrap.querySelector('.stage');
      layout.querySelectorAll('.m-region').forEach(r => {
        const st = document.createElement('div');
        st.className = 'stage m-stage';
        st.style.cssText = `width:${r.dataset.w}px;height:${r.dataset.h}px`;
        const shift = document.createElement('div');
        shift.className = 'm-shift';
        shift.style.cssText = `left:${-r.dataset.x}px;top:${-r.dataset.y}px;height:${layout.dataset.h}px`;
        st.appendChild(shift); r.appendChild(st);
        stage.querySelectorAll(`:scope > [data-r="${r.dataset.region}"]`).forEach(el => {
          moved.push([el, el.parentNode, el.nextSibling]);
          shift.appendChild(el);
        });
      });
      wrap.hidden = true;
      layout.hidden = false;
    });
    root.classList.add('m-mode');
    fitRegions();
  };
  const mobileOff = () => {
    while (moved.length) { const [el, parent, next] = moved.pop(); parent.insertBefore(el, next); }
    document.querySelectorAll('.m-layout').forEach(layout => {
      layout.hidden = true;
      layout.querySelectorAll('.m-region').forEach(r => { r.innerHTML = ''; r.style.height = ''; });
      document.querySelector(`.stage-wrap[data-sec="${layout.dataset.for}"]`).hidden = false;
    });
    root.classList.remove('m-mode');
  };
  if (MQ.matches) mobileOn();
  MQ.addEventListener('change', e => { e.matches ? mobileOn() : mobileOff(); });
  addEventListener('resize', fitRegions);

  /* Pases personalizados: ?pases=3&para=Familia%20López */
  const q = new URLSearchParams(location.search);
  // en la página de Claude solo pasa el #nombre del enlace: #pases-3 equivale a 3 pases
  const hashPases = (location.hash.match(/^#pases-(\d{1,2})$/) || [])[1];
  const pases = q.get('pases') || hashPases || (window.BODA_PASES ? String(window.BODA_PASES) : null);
  const para = q.get('para');
  if (pases) document.querySelectorAll('[data-pases] span').forEach((s, i) => { if (i === 0) s.textContent = pases; });
  if (pases && pases !== '1') document.querySelectorAll('#pases .el.txt span').forEach(s => { if (s.textContent.trim() === 'pase') s.textContent = 'pases'; });
  if (para) document.querySelectorAll('[data-para] span').forEach((s, i) => { if (i === 0) s.textContent = 'para ' + para; });

  /* Animaciones al hacer scroll */
  // Se usa la posición (no IntersectionObserver) porque varios elementos
  // empiezan totalmente recortados (clip-path) y el observador no los detecta.
  let pending = [];
  let queued = false;
  const check = () => {
    queued = false;
    const limit = innerHeight * 0.98;
    const shown = pending.filter(e => {
      const r = e.getBoundingClientRect();
      if (!(r.top < limit && r.bottom > 0)) return false;
      // esperar a que sus imágenes estén cargadas, para que la animación se vea completa
      const imgs = [...e.querySelectorAll('img')].filter(i => !(i.complete && i.naturalWidth));
      if (imgs.length) { imgs.forEach(i => { i.loading = 'eager'; i.addEventListener('load', queue, { once: true }); i.addEventListener('error', () => { i.remove(); queue(); }, { once: true }); }); return false; }
      return true;
    });
    if (!shown.length) return;
    shown.sort((a, b) => a.getBoundingClientRect().top - b.getBoundingClientRect().top)
      .forEach((e, i) => {
        e.style.setProperty('--d', Math.min(i * 0.09, 0.9).toFixed(2) + 's');
        e.classList.add('in');
      });
    pending = pending.filter(e => !shown.includes(e));
  };
  const queue = () => { if (!queued) { queued = true; requestAnimationFrame(check); } };
  addEventListener('scroll', queue, { passive: true });
  addEventListener('resize', queue);
  const arm = (view) => {
    const els = [...view.querySelectorAll('.el, .m-reveal')];
    els.forEach(e => { e.classList.remove('in'); e.style.removeProperty('--d'); });
    pending = els;
    // esperar las tipografías y pintar el estado inicial antes de animar
    (document.fonts?.ready || Promise.resolve()).then(() => requestAnimationFrame(() => requestAnimationFrame(queue)));
  };

  /* Una sola página: Inicio → Pases → Invitación se recorren con scroll.
     El menú lleva a cada sección y se marca la sección visible. */
  const views = [...document.querySelectorAll('.view')];
  const links = [...document.querySelectorAll('.topbar a')];
  arm(document);
  let spyQueued = false;
  const spy = () => {
    spyQueued = false;
    const y = innerHeight * 0.35;
    const cur = views.filter(v => v.getBoundingClientRect().top <= y).pop() || views[0];
    links.forEach(a => { if (a.dataset.view === cur.id) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
  };
  addEventListener('scroll', () => { if (!spyQueued) { spyQueued = true; requestAnimationFrame(spy); } }, { passive: true });
  spy();

  /* Cuenta regresiva */
  const cd = document.getElementById('countdown');
  if (cd) {
    const end = new Date(cfg.fecha || '2027-03-06T14:20:00-06:00').getTime();
    const cells = Object.fromEntries([...cd.querySelectorAll('b')].map(b => [b.dataset.u, b]));
    const set = (u, v) => { const c = cells[u]; if (c.textContent !== v) { c.textContent = v; c.classList.remove('tick'); void c.offsetWidth; c.classList.add('tick'); } };
    const tick = () => {
      let t = Math.max(0, end - Date.now()) / 1000;
      const d = Math.floor(t / 86400); t -= d * 86400;
      const h = Math.floor(t / 3600); t -= h * 3600;
      const m = Math.floor(t / 60); const s = Math.floor(t - m * 60);
      set('d', String(d).padStart(2, '0')); set('h', String(h).padStart(2, '0'));
      set('m', String(m).padStart(2, '0')); set('s', String(s).padStart(2, '0'));
    };
    tick(); setInterval(tick, 1000);
  }

  /* Mesas de regalos: texto y enlace editables en config.js */
  document.querySelectorAll('[data-regalo]').forEach(el => {
    const r = (cfg.regalos || [])[+el.dataset.regalo];
    if (!r) return;
    const span = [...el.querySelectorAll('span')].find(s => s.textContent.trim());
    if (r.texto && span) span.textContent = r.texto;
    if (!r.enlace) return;
    el.classList.add('link');
    el.setAttribute('role', 'link');
    el.setAttribute('aria-label', (r.texto || '') + ' (abre la lista de regalos)');
    el.tabIndex = 0;
    const go = () => open(r.enlace, '_blank', 'noopener');
    el.addEventListener('click', go);
    el.addEventListener('keydown', e => { if (e.key === 'Enter') go(); });
  });

  /* Inicio: al dar clic se "abre" el sobre (el sello salta) y lleva a Pases */
  document.querySelectorAll('.open-envelope').forEach(a => {
    a.addEventListener('click', (e) => {
      e.preventDefault();
      // el sobre se abre en Pases, al terminar de bajar
      document.getElementById('pases').scrollIntoView({ behavior: reduce ? 'auto' : 'smooth' });
    });
  });

  /* Pases: el sobre se abre cuando llega a la pantalla (después del clic o al hacer scroll) */
  const envSec = document.getElementById('pases');
  const envBody = envSec && envSec.querySelector('.env-body');
  if (envBody) {
    const openEnv = () => {
      if (envSec.classList.contains('env-open')) return;
      const im = envBody.querySelector('img');
      if (im && !(im.complete && im.naturalWidth)) { im.loading = 'eager'; im.addEventListener('load', openEnv, { once: true }); return; }
      const r = envBody.getBoundingClientRect();
      if (r.height && r.top < innerHeight * 0.55 && r.bottom > innerHeight * 0.45) envSec.classList.add('env-open');
    };
    // se espera a que el desplazamiento termine, para que se vea completo y en su lugar
    let still;
    const soon = () => { clearTimeout(still); still = setTimeout(openEnv, 220); };
    addEventListener('scroll', soon, { passive: true });
    addEventListener('resize', soon);
    setTimeout(openEnv, 500);
  }

  /* Confirmación de asistencia */
  const form = document.getElementById('rsvp');
  if (form) {
    const msg = form.querySelector('.msg');
    // con pases definidos, el número de personas no puede superar los pases
    if (+pases) {
      form.personas.max = pases;
      form.personas.placeholder = `Hasta ${pases} ${+pases === 1 ? 'persona' : 'personas'}`;
    }
    form.addEventListener('submit', async (ev) => {
      ev.preventDefault();
      let ok = true;
      form.querySelectorAll('[required]').forEach(f => {
        const bad = f.type === 'radio' ? !form.querySelector(`[name="${f.name}"]:checked`) : !f.value.trim();
        (f.type === 'radio' ? f.nextElementSibling : f).classList.toggle('invalid', bad);
        if (bad) ok = false;
      });
      if (!ok) { msg.textContent = 'Por favor completa los campos marcados con *'; return; }
      const maxP = +pases || 0;
      if (maxP && form.asistira.value === 'Sí' && +form.personas.value > maxP) {
        form.personas.classList.add('invalid');
        msg.textContent = `Tu invitación es para ${maxP} ${maxP === 1 ? 'persona' : 'personas'}.`;
        return;
      }
      const data = Object.fromEntries(new FormData(form));
      data.fecha_envio = new Date().toISOString();
      data.pases_invitacion = pases || '';
      data.invitado = q.get('para') || '';
      data.evento = cfg.evento || 'Boda religiosa';
      const btn = form.querySelector('button');
      btn.disabled = true; msg.textContent = 'Enviando…';
      try {
        const { endpoint, whatsapp } = cfg.rsvp || {};
        if (endpoint) {
          await fetch(endpoint, { method: 'POST', mode: 'no-cors', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(data) });
          msg.textContent = '¡Gracias! Recibimos tu confirmación 💌';
          form.reset();
        } else if (whatsapp) {
          const text = `Confirmación ${(cfg.evento || 'boda').toLowerCase()} María José & Luis\nNombre: ${data.nombre}\n¿Asistirá?: ${data.asistira}\nPersonas: ${data.personas}\nAsistentes: ${data.asistentes}`;
          open(`https://wa.me/${whatsapp}?text=${encodeURIComponent(text)}`, '_blank', 'noopener');
          msg.textContent = 'Se abrió WhatsApp para enviar tu confirmación.';
        } else {
          msg.textContent = 'Muy pronto podrás confirmar aquí. ¡Gracias por tu paciencia!';
        }
      } catch {
        msg.textContent = 'No se pudo enviar. Intenta de nuevo.';
      } finally {
        btn.disabled = false;
      }
    });
  }
})();

/* Ajuste automático: si una tipografía sustituta es más ancha que la original, se reduce para caber en su caja */
(() => {
  const fitText = () => document.querySelectorAll('.el.txt').forEach(d => {
    const p = d.firstElementChild;
    if (p.querySelector('span[style*="scaleX"]')) return;
    p.style.scale = '';
    const ratio = d.clientWidth / p.scrollWidth;
    if (ratio < 0.98) p.style.scale = Math.max(ratio, 0.5).toFixed(3);
  });
  (document.fonts?.ready || Promise.resolve()).then(fitText);
  window.addEventListener('resize', () => requestAnimationFrame(fitText));
})();

/* La Bella y la Bestia: destellos dorados y pétalos de rosa que caen */
(() => {
  const cfg = window.BODA || {};
  if (cfg.magia === false) return;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduce) return;
  const rnd = (a, b) => a + Math.random() * (b - a);
  document.querySelectorAll('.sparkles').forEach(box => {
    const n = +box.dataset.n || 10;
    for (let i = 0; i < n; i++) {
      const s = document.createElement('i');
      s.style.cssText = `left:${rnd(0, 96)}%;top:${rnd(0, 92)}%;--s:${rnd(10, 22).toFixed(0)}px;--dur:${rnd(2.6, 4.8).toFixed(1)}s;--dl:${rnd(0, 4).toFixed(1)}s`;
      box.appendChild(s);
    }
  });
  const layer = document.createElement('div');
  layer.className = 'petals';
  layer.setAttribute('aria-hidden', 'true');
  const count = innerWidth < 700 ? 6 : 10;
  for (let i = 0; i < count; i++) {
    const p = document.createElement('span');
    p.className = 'petal';
    p.style.cssText = `--x:${rnd(0, 100).toFixed(1)}vw;--w:${rnd(11, 19).toFixed(0)}px;--dur:${rnd(14, 24).toFixed(1)}s;--dl:${rnd(-24, 2).toFixed(1)}s;--dx:${rnd(-14, 14).toFixed(0)}vw;--r:${rnd(240, 720).toFixed(0)}deg`;
    layer.appendChild(p);
  }
  document.body.appendChild(layer);
})();

/* Música de fondo: SoundCloud o mp3 propio. Empieza al abrir el sobre y se controla con el botón dorado */
(() => {
  const m = (window.BODA || {}).musica;
  if (!m || (!m.soundcloud && !m.archivo)) return;
  const target = Math.min(1, Math.max(0, m.volumen ?? 0.35));

  const btn = document.createElement('button');
  btn.className = 'music-btn';
  btn.type = 'button';
  btn.hidden = true;
  btn.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 18.5a2.5 2.5 0 1 1-2-2.45V5.2l11-2.2v12.5a2.5 2.5 0 1 1-2-2.45V7.1l-7 1.4z"/></svg><span class="bars" aria-hidden="true"><i></i><i></i><i></i></span>';
  document.body.appendChild(btn);

  let playing = false;
  const setUi = () => {
    btn.classList.toggle('on', playing);
    btn.setAttribute('aria-pressed', playing);
    btn.setAttribute('aria-label', playing ? 'Pausar música' : 'Reproducir música');
    btn.title = (playing ? 'Pausar' : 'Reproducir') + (m.titulo ? ' · ' + m.titulo : '');
  };
  setUi();

  // Reproductor con la misma interfaz para SoundCloud y para mp3
  let player;
  if (m.soundcloud) {
    // Tarjeta con el reproductor: oculta fuera de la vista; aparece solo si el navegador
    // exige que el primer toque sea dentro del reproductor de SoundCloud.
    const card = document.createElement('div');
    card.className = 'sc-card';
    card.innerHTML = '<p class="sc-msg">Toca ▶ para escuchar nuestra canción</p><button type="button" class="sc-close" aria-label="Cerrar">×</button>';
    card.querySelector('.sc-close').addEventListener('click', () => card.classList.remove('ask'));
    document.body.appendChild(card);
    const credit = document.createElement('a');
    credit.className = 'sc-credit';
    credit.href = m.soundcloud; credit.target = '_blank'; credit.rel = 'noopener';
    credit.textContent = '♪ Música en SoundCloud';
    credit.hidden = true;
    document.body.appendChild(credit);
    btn.hidden = false;   // el botón se muestra desde el inicio; el reproductor se carga al usarlo

    // El reproductor de SoundCloud (≈1 MB) solo se descarga cuando el invitado abre el sobre o toca el botón
    // w solo se asigna cuando el reproductor avisa que está listo: antes de eso ignora play()
    let w = null, volT, loading = null, sounding = false;
    const load = () => loading || (loading = new Promise((resolve, reject) => {
      const iframe = document.createElement('iframe');
      iframe.className = 'sc-player';
      iframe.title = 'Reproductor de música (SoundCloud)';
      iframe.allow = 'autoplay; encrypted-media';
      iframe.src = 'https://w.soundcloud.com/player/?url=' + encodeURIComponent(m.soundcloud) + '&color=%236e1a2b&auto_play=false&buying=false&sharing=false&download=false&show_comments=false&show_playcount=false&show_user=true&visual=false&show_artwork=false';
      card.appendChild(iframe);
      const s = document.createElement('script');
      s.src = 'https://w.soundcloud.com/player/api.js';
      s.onerror = reject;
      s.onload = () => {
        const sc = window.SC.Widget(iframe);
        const E = window.SC.Widget.Events;
        sc.bind(E.READY, () => { w = sc; credit.hidden = false; w.setVolume(0); resolve(); });
        // solo el avance de la canción demuestra que suena: PLAY también llega cuando el navegador la bloquea
        sc.bind(E.PLAY_PROGRESS, e => { if (playing && e && e.currentPosition > 0) { sounding = true; card.classList.remove('ask'); } });
        sc.bind(E.PLAY, () => { playing = true; setUi(); sc.setVolume(target * 100); });
        sc.bind(E.PAUSE, () => { playing = false; sounding = false; setUi(); });
        sc.bind(E.FINISH, () => { sc.seekTo(0); sc.play(); });   // repetir
        sc.bind(E.ERROR, () => { btn.hidden = true; credit.hidden = true; card.classList.remove('ask'); });
      };
      document.head.appendChild(s);
    }).catch(() => { btn.hidden = true; }));
    const fade = (to, ms, done) => {
      clearInterval(volT);
      let v = 0; w.getVolume(cur => { v = cur; });
      const from = () => v, t0 = performance.now();
      volT = setInterval(() => {
        const k = Math.min(1, (performance.now() - t0) / ms);
        const val = from() + (to - from()) * k;
        w.setVolume(val);
        if (k >= 1) { clearInterval(volT); done && done(); }
      }, 60);
    };
    const start = () => {
      w.play(); w.setVolume(0); fade(target * 100, 1500);
      // si el navegador bloqueó el inicio, mostrar el reproductor para que el invitado toque ▶
      setTimeout(() => { if (!sounding) card.classList.add('ask'); }, 2500);
    };
    // precargar el reproductor en cuanto la página termina de cargar, para que el primer toque
    // inicie la música al instante (dentro del mismo toque, como exigen los navegadores)
    const preload = () => setTimeout(load, 300);
    if (document.readyState === 'complete') preload(); else addEventListener('load', preload, { once: true });
    player = {
      play: () => { if (w) start(); else load().then(() => w && start()); },
      pause: () => { if (!w) return; fade(0, 600, () => w.pause()); },
      sounding: () => sounding,
    };
  } else {
    const audio = new Audio(m.archivo);
    audio.loop = true; audio.preload = 'none'; audio.volume = 0;
    addEventListener('load', () => { audio.preload = 'auto'; audio.load(); }, { once: true });
    fetch(m.archivo, { method: 'HEAD' }).then(r => { if (r.ok) btn.hidden = false; }).catch(() => {});
    let fadeT;
    const fade = (to, ms, done) => {
      clearInterval(fadeT);
      const from = audio.volume, t0 = performance.now();
      fadeT = setInterval(() => {
        const k = Math.min(1, (performance.now() - t0) / ms);
        audio.volume = from + (to - from) * k;
        if (k >= 1) { clearInterval(fadeT); done && done(); }
      }, 40);
    };
    audio.addEventListener('play', () => { playing = true; setUi(); });
    audio.addEventListener('pause', () => { playing = false; setUi(); });
    player = {
      play: () => audio.play().then(() => fade(target, 1200)).catch(() => { started = false; listen(); }),
      pause: () => fade(0, 600, () => audio.pause()),
      sounding: () => !audio.paused,
    };
  }

  btn.addEventListener('click', () => {
    if (playing) player.pause(); else player.play();
    try { localStorage.setItem('boda-musica', playing ? 'off' : 'on'); } catch {}
  });

  // La música empieza con el primer toque del invitado (normalmente el "Click Aquí" del sobre).
  // Los navegadores no permiten sonido antes de que la persona toque la página.
  const TOUCH = ['click', 'keydown'];   // click cuenta como toque válido en todos los navegadores
  let started = false;
  const firstTouch = e => {
    if (started || (e.target.closest && e.target.closest('.music-btn, .sc-card' + (m.siempreAlAbrir ? ', #inicio' : '')))) return;
    started = true;
    TOUCH.forEach(t => removeEventListener(t, firstTouch, true));
    let pref = 'on';
    try { pref = localStorage.getItem('boda-musica') || 'on'; } catch {}
    if (pref !== 'off' && (!playing || !player.sounding())) player.play();
  };
  const listen = () => TOUCH.forEach(t => addEventListener(t, firstTouch, true));
  listen();
  let touched = false;   // el invitado ya usó el botón dorado en esta visita: manda su elección
  btn.addEventListener('click', () => { started = true; touched = true; });
  const inicio = document.getElementById('inicio');
  if (m.siempreAlAbrir && inicio) inicio.addEventListener('click', () => {
    if (!touched && !playing) player.play();
  });

  // pausar al cambiar de pestaña y reanudar al volver
  let wasPlaying = false;
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) { wasPlaying = playing; if (playing) player.pause(); }
    else if (wasPlaying) player.play();
  });
})();

/* Ubicaciones: elegir Google Maps o Waze */
(() => {
  const sheet = document.createElement('div');
  sheet.className = 'map-sheet';
  sheet.hidden = true;
  sheet.innerHTML = `<div class="map-box" role="dialog" aria-modal="true" aria-labelledby="map-title">
    <p id="map-title" class="map-title"></p>
    <a class="map-opt" data-k="g" target="_blank" rel="noopener">Abrir en Google Maps</a>
    <a class="map-opt" data-k="w" target="_blank" rel="noopener">Abrir en Waze</a>
    <button type="button" class="map-cancel">Cancelar</button></div>`;
  document.body.appendChild(sheet);
  const close = () => { sheet.classList.remove('open'); setTimeout(() => { sheet.hidden = true; }, 250); };
  sheet.addEventListener('click', e => { if (e.target === sheet || e.target.classList.contains('map-cancel') || e.target.classList.contains('map-opt')) close(); });
  addEventListener('keydown', e => { if (e.key === 'Escape' && !sheet.hidden) close(); });
  document.querySelectorAll('.map-link').forEach(a => a.addEventListener('click', e => {
    e.preventDefault();
    sheet.querySelector('.map-title').textContent = a.dataset.place || 'Ubicación';
    sheet.querySelector('[data-k="g"]').href = a.href;
    sheet.querySelector('[data-k="w"]').href = a.dataset.waze;
    sheet.hidden = false;
    requestAnimationFrame(() => sheet.classList.add('open'));
    sheet.querySelector('.map-opt').focus();
  }));
})();
